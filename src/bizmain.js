// Main-process side of the business layer: IPC handlers, the issue-pack scan, document drafting, approvals that do real work, and the routine scheduler.
'use strict';
const fs = require('fs');
const path = require('path');
const { Packer } = require('docx');
const biz = require('./business');
const { buildAtomaxDoc } = require('./docgen/atomax-doc-builder');
const LOGO = path.join(__dirname, 'docgen', 'atomax-logo.png');

const projects = require('./projects');
const dxffix = require('./dxffix');

function register({ ipcMain, dialog, shell, Notification, getWin, userDir, claudeFull, checker, getSettings }) {
  projects.init(userDir(), getSettings);
  const store = biz.makeStore(path.join(userDir(), 'business.json'));
  const data = () => { const d = store.load(); return d; };
  const send = (ch, p) => { try { const w = getWin(); w && w.webContents.send(ch, p); } catch {} };
  const progress = (p) => send('biz:progress', p);
  const safe = (s) => String(s || '').replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, ' ').trim();
  const bizDir = (...p) => { const d = path.join(userDir(), 'business', ...p); fs.mkdirSync(d, { recursive: true }); return d; };

  // other parts of the app (Cal, Dex) write to the audit trail through this
  const log = (e) => { try { const d = data(); biz.audit(d, e); biz.noteActivity(d, e); store.save(); } catch (err) { console.error('audit failed', err); } };

  const view = () => {
    const d = data();
    return {
      jobs: d.jobs.map(j => ({ ...j, summary: biz.jobSummary(d, j) })),
      hours: d.hours.slice(0, 400), approvals: d.approvals.slice(0, 200), audit: d.audit.slice(0, 400), briefs: d.briefs.slice(0, 40), docs: d.docs.slice(0, 200),
      routines: d.routines, lastRuns: d.lastRuns, people: d.people, tasks: d.tasks, currentJobId: d.currentJobId
    };
  };
  const wrap = (fn) => async (_e, args) => { try { return await fn(args || {}); } catch (e) { throw new Error(require('./runs').plain(e)); } };

  ipcMain.handle('biz:get', wrap(() => view()));
  ipcMain.handle('biz:jobs', wrap(() => data().jobs.map(j => ({ id: j.id, number: j.number, name: j.name, status: j.status }))));
  ipcMain.handle('biz:jobSave', wrap(({ job }) => { biz.saveJob(data(), job); store.save(); return view(); }));
  ipcMain.handle('biz:jobDelete', wrap(({ id }) => { biz.deleteJob(data(), id); store.save(); return view(); }));
  ipcMain.handle('biz:taskSave', wrap(({ task }) => { biz.saveTask(data(), task); store.save(); return view(); }));
  ipcMain.handle('biz:taskDelete', wrap(({ id }) => { biz.deleteTask(data(), id); store.save(); return view(); }));
  ipcMain.handle('biz:setCurrent', wrap(({ id }) => { const d = data(); d.currentJobId = d.jobs.some(j => j.id === id) ? id : ''; store.save(); return d.currentJobId; }));
  ipcMain.handle('biz:current', wrap(() => data().currentJobId || ''));
  ipcMain.handle('biz:parseDrawings', wrap(({ text }) => biz.parseDrawingLines(text)));
  ipcMain.handle('biz:hoursAdd', wrap((h) => { biz.addHours(data(), h); store.save(); return view(); }));
  ipcMain.handle('biz:hoursRemove', wrap(({ id }) => { biz.removeHours(data(), id); store.save(); return view(); }));
  ipcMain.handle('biz:people', wrap(({ people }) => { data().people = [...new Set((people || []).map(s => String(s).trim()).filter(Boolean))]; store.save(); return view(); }));

  // ---- approvals: approving runs the thing that was waiting ----
  ipcMain.handle('biz:decide', wrap(async ({ id, decision, note }) => {
    const d = data(); const a = d.approvals.find(x => x.id === id); if (!a) throw new Error('That item is no longer in the queue.');
    let result = null;
    if (decision === 'approved') {
      if (a.kind === 'document') result = finishDocument(d, a);
      else if (a.kind === 'issue-pack') result = await finishIssuePack(d, a);
    } else if (decision === 'rejected' && a.kind === 'document' && a.payload.draftPath) { try { fs.unlinkSync(a.payload.draftPath); } catch {} }
    biz.decideApproval(d, id, decision, 'Tom', note || '');
    if (result) a.result = result;
    store.save();
    return { view: view(), result };
  }));

  function finishDocument(d, a) {
    const p = a.payload; const job = d.jobs.find(j => j.id === a.jobId);
    const dir = (job && job.folder && projects.outputDir(job.folder, 'documents')) || bizDir('documents', safe(job ? job.number : 'general'));   // the job's own folder when linked
    const out = path.join(dir, path.basename(p.draftPath));
    fs.copyFileSync(p.draftPath, out); try { fs.unlinkSync(p.draftPath); } catch {}
    d.docs.unshift({ id: biz.audit(d, { action: 'Document made', jobId: a.jobId, who: 'Doc', detail: `${p.docNumber} ${p.revision} ${p.kindLabel}` }).id, jobId: a.jobId, docNumber: p.docNumber, revision: p.revision, kind: p.kind, kindLabel: p.kindLabel, description: p.description, date: new Date().toLocaleDateString('en-GB'), prepared: p.prepared, checked: p.checked, approved: p.approved, path: out });
    return { path: out };
  }

  async function finishIssuePack(d, a) {
    const p = a.payload; const job = d.jobs.find(j => j.id === a.jobId) || { number: 'JOB', name: '', client: '', drawings: [] };
    // re-check the folder at the moment of approval: it may have changed since the scan
    const names = fs.readdirSync(p.srcDir).filter(n => p.files.includes(n));
    const missing = p.files.filter(n => !names.includes(n)); if (missing.length) throw new Error('These files have gone from the folder since the check: ' + missing.join(', '));
    // the issue goes in the job's transmittals folder as the next ISSUE n (Issue 12 on file -> ISSUE 13), the house way; a job without a
    // folder keeps a dated folder beside the files
    let out; if (job.folder && fs.existsSync(job.folder)) { let open = null; try { open = require('./jobdesk').load(job.id).openIssue; } catch {} if (open && open.path && fs.existsSync(open.path)) out = open.path; else { const nx = projects.nextIssueDir(job.folder); out = nx.path; let i = 2; while (fs.existsSync(out)) out = path.join(path.dirname(nx.path), `ISSUE ${nx.n} (${i++})`); } }   // the issue folder the rev ups have been going into, else the next one
    else { const stamp = new Date().toISOString().slice(0, 10); out = path.join(p.srcDir, 'ISSUE_' + stamp); let i = 2; while (fs.existsSync(out)) out = path.join(p.srcDir, `ISSUE_${stamp}_${i++}`); }
    fs.mkdirSync(out, { recursive: true });
    for (const n of names) { const dst = path.join(out, n); if (path.resolve(path.join(p.srcDir, n)) !== path.resolve(dst)) fs.copyFileSync(path.join(p.srcDir, n), dst); }   // copies only: the originals stay where they are (a file already in the issue folder is left as it is)
    try { const dk = require('./jobdesk'), dd = dk.load(job.id); if (dd.openIssue) { dd.issued = [...(dd.issued || []), { ...dd.openIssue, issuedAt: new Date().toISOString() }]; delete dd.openIssue; dk.saveRaw(job.id, dd); } } catch {}   // the issue is out: the next rev up opens the next folder
    const rows = p.rows.map(r => ({ ...r }));
    const docNumber = p.docNumber || biz.nextDocNumber(d, job, 'transmittal');   // QS 006 04 (correspondence / transmittal), never a report number
    const cfg = biz.transmittalConfig({ job, rows, revision: p.revision || 'P01', docNumber, to: p.to, purpose: p.purpose, prepared: p.prepared });
    cfg.logoPath = LOGO;
    const tpath = path.join(out, safe(`${docNumber}_Transmittal_${cfg.revision}.docx`));
    fs.writeFileSync(tpath, await Packer.toBuffer(buildAtomaxDoc(cfg)));
    d.docs.unshift({ id: 'd' + Date.now().toString(36), jobId: a.jobId, docNumber, revision: cfg.revision, kind: 'transmittal', kindLabel: 'Transmittal', description: p.purpose, date: new Date().toLocaleDateString('en-GB'), path: tpath });
    biz.audit(d, { who: 'Iris', action: 'Issued', jobId: a.jobId, detail: `${names.length} files copied to ${path.basename(out)} with transmittal ${docNumber}` });
    return { path: tpath, dir: out, count: names.length };
  }

  // ---- issue pack scan ----
  const TITLE_SYSTEM = `You read ONE engineering drawing PDF and report only what is printed on it. Look at the title block and revision table.
Return ONLY JSON: {"no":"drawing number exactly as printed","title":"drawing title as printed","rev":"the LATEST revision letter or code in the revision table / title block","dead":true|false,"deadWhy":"short, e.g. SUPERSEDED stamp, CANCELLED, hatched out, VOID"}
dead is true only if the sheet itself carries a cancelled / superseded / void / not-for-issue stamp or is hatched or struck through. If you cannot read a value use "". Never guess.`;
  const TRANSMITTAL_SYSTEM = `You read a drawing transmittal / drawing register. List every drawing line exactly as written. Return ONLY JSON: {"rows":[{"no":"drawing number","rev":"revision","title":"title"}]}. Ignore header and footer text. Never invent rows.`;

  ipcMain.handle('biz:pickFolder', wrap(async () => { if (process.env.AMO_PICK_DIR) return process.env.AMO_PICK_DIR; const r = await dialog.showOpenDialog(getWin(), { properties: ['openDirectory'] }); return r.canceled ? null : r.filePaths[0]; }));
  ipcMain.handle('biz:pickFile', wrap(async ({ filters }) => { if (process.env.AMO_PICK_FILE) return process.env.AMO_PICK_FILE; const r = await dialog.showOpenDialog(getWin(), { properties: ['openFile'], filters: filters || [{ name: 'Transmittal', extensions: ['xlsx', 'xlsm', 'csv', 'pdf'] }] }); return r.canceled ? null : r.filePaths[0]; }));

  let scanning = false;
  ipcMain.handle('biz:issueScan', wrap(async ({ jobId, folder, transmittalPath, useClaude = true }) => {
    if (scanning) throw new Error('A scan is already running.');
    scanning = true;
    try {
      const d = data(); const job = d.jobs.find(j => j.id === jobId) || null;
      if (!folder || !fs.existsSync(folder)) throw new Error('Choose the folder that is going to be issued.');
      const ents = fs.readdirSync(folder, { withFileTypes: true }).filter(e => e.isFile());
      const files = ents.map(e => ({ name: e.name, size: fs.statSync(path.join(folder, e.name)).size }));
      progress({ message: `Found ${files.length} files`, pct: 5 });
      const pdfs = files.filter(f => /\.pdf$/i.test(f.name) && !/^~\$/.test(f.name));
      const reads = {};
      // colour scan: local, no Claude needed
      for (const f of pdfs) { try { reads[f.name] = { colour: biz.pdfColourScan(fs.readFileSync(path.join(folder, f.name))) }; } catch { reads[f.name] = { colour: null }; } }
      progress({ message: 'Colour scan done', pct: 20 });
      const notes = [];
      if (useClaude && pdfs.length) {
        let n = 0;
        const readOne = async (f) => {
          const buf = fs.readFileSync(path.join(folder, f.name));
          const why = checker.kindOf(f.name) === 'pdf' && buf.length > 24 * 1024 * 1024 ? 'over 24 MB' : '';
          if (why) { notes.push(f.name + ': not read (' + why + ')'); return; }
          try {
            const r = await claudeFull({ system: TITLE_SYSTEM, maxTokens: 800, messages: [{ role: 'user', content: [checker.contentBlock('pdf', f.name, buf), { type: 'text', text: 'Read the title block of this drawing (file: ' + f.name + ').' }] }] });
            const j = checker.parseJson(r.text).value || {};
            reads[f.name] = { ...(reads[f.name] || {}), read: true, no: String(j.no || ''), title: String(j.title || ''), rev: String(j.rev || ''), dead: !!j.dead, deadWhy: String(j.deadWhy || '') };
          } catch (e) { notes.push(f.name + ': could not be read (' + String(e.message || e).slice(0, 100) + ')'); }
          progress({ message: `Read ${++n} of ${pdfs.length} drawings`, pct: 20 + Math.round(n / pdfs.length * 60) });
        };
        let i = 0; await Promise.all(Array.from({ length: Math.min(3, pdfs.length) }, async () => { while (i < pdfs.length) await readOne(pdfs[i++]); }));
      }
      let transmittal = null;
      if (transmittalPath) {
        progress({ message: 'Reading the transmittal', pct: 85 });
        const kind = checker.kindOf(transmittalPath); const buf = fs.readFileSync(transmittalPath);
        try {
          let content;
          if (kind === 'pdf') content = [checker.contentBlock('pdf', transmittalPath, buf), { type: 'text', text: 'List every drawing line on this transmittal.' }];
          else if (kind === 'xlsx') content = [{ type: 'text', text: 'Transmittal spreadsheet:\n' + checker.sheetsAsText(checker.readXlsx(buf)) }];
          else if (kind === 'csv') content = [{ type: 'text', text: 'Transmittal:\n' + checker.sheetsAsText(checker.readCsv(buf.toString('utf8'))) }];
          else throw new Error('use PDF, .xlsx or .csv');
          const r = await claudeFull({ system: TRANSMITTAL_SYSTEM, maxTokens: 8000, messages: [{ role: 'user', content }] });
          transmittal = (checker.parseJson(r.text).value.rows || []).filter(x => x && x.no);
          if (!transmittal.length) notes.push('The transmittal had no drawing lines Dex could read.');
        } catch (e) { notes.push('Transmittal not checked: ' + String(e.message || e).slice(0, 120)); }
      }
      const report = biz.issueCheck({ job, files, transmittal, reads });
      // client rules: natives or not (client profile), and every DXF has its PDF and every PDF its DXF
      try {
        const desk = require('./jobdesk'), prof = job ? desk.clientProfile(job) : null, add = (level, check, text, file = '') => { report.findings.push({ id: report.findings.length + 1, level, check, text, file }); report[level === 'fail' ? 'fails' : 'warns']++; };
        if (prof && /no natives|natives (are )?not|(dxf and pdf|pdf and dxf) only|only (dxf|pdf)/i.test(prof.text)) {
          files.filter(f => /\.(dwg|xlsx|xls|docx|doc)$/i.test(f.name)).forEach(f => add('fail', 'Client rules', `${prof.name} takes DXF and PDF only (client profile): remove the native file.`, f.name));
          report.coverage.push(`Client issue format from the ${prof.name} profile (DXF and PDF only)`);
        } else report.coverage.push(prof ? `Client profile ${prof.name} read (no issue format rule in it)` : 'No client profile, so the client\'s issue format was NOT checked');
        const parsed = files.map(f => ({ ...f, ...biz.parseName(f.name), ext: path.extname(f.name).toLowerCase() })).filter(f => f.no);
        const has = (no, rev, ext) => parsed.some(f => f.no === no && f.ext === ext && (!rev || !f.rev || f.rev === rev));
        if (parsed.some(f => f.ext === '.dxf')) {
          parsed.filter(f => f.ext === '.dxf' && !has(f.no, f.rev, '.pdf')).forEach(f => add('warn', 'Pairs', 'DXF with no matching PDF.', f.name));
          parsed.filter(f => f.ext === '.pdf' && !has(f.no, f.rev, '.dxf')).forEach(f => add('warn', 'Pairs', 'PDF with no matching DXF.', f.name));
          report.coverage.push('Every DXF has its PDF and every PDF its DXF');
        }
        report.ok = report.fails === 0;
      } catch {}
      // Eli's cover email for the issue (Tom sends it)
      try {
        const live = report.drawingFiles.filter(f => /\.pdf$/i.test(f.name) || !report.drawingFiles.some(g => g.no === f.no && /\.pdf$/i.test(g.name)));
        report.coverEmail = `Subject: ${job ? job.number + ' ' + job.name + ' - ' : ''}Document issue\n\nHi,\n\nPlease find the following documents issued${transmittalPath ? ' under transmittal ' + path.basename(transmittalPath).replace(/\.[^.]+$/, '') : ''}:\n\n${live.map(f => `- ${f.no || f.name}${f.rev ? ' rev ' + f.rev : ''}`).join('\n')}\n\nPlease let me know if you have any questions.\n\nKind regards`;
      } catch {}
      report.notes = notes; report.folder = folder; report.jobId = jobId; report.transmittalName = transmittalPath ? path.basename(transmittalPath) : '';
      report.reads = reads;
      biz.audit(d, { who: 'Iris', action: 'Issue check', jobId, detail: `${report.fails} to fix, ${report.warns} to look at in ${path.basename(folder)}` }); store.save();
      progress({ message: 'Done', pct: 100 });
      return report;
    } finally { scanning = false; }
  }));

  ipcMain.handle('biz:issueQueue', wrap(({ report, jobId, to, purpose, prepared, revision }) => {
    const d = data(); const job = d.jobs.find(j => j.id === jobId);
    if (!report || !report.drawingFiles) throw new Error('Run the check first.');
    if (report.fails > 0) throw new Error(`There ${report.fails === 1 ? 'is 1 thing' : 'are ' + report.fails + ' things'} to fix first. Fix them in the folder and scan again.`);
    const files = report.drawingFiles.map(f => f.name);
    const reg = job ? job.drawings : [];
    const rows = report.drawingFiles.map(f => { const rd = (report.reads || {})[f.name] || {}; const rg = reg.find(x => x.no.toUpperCase() === f.no) || {}; return { no: f.no || rd.no || '', title: rg.title || rd.title || '', rev: f.rev || rd.rev || rg.rev || '', name: f.name }; });
    const a = biz.queueApproval(d, { agent: 'Iris', jobId, kind: 'issue-pack', title: `Issue ${files.length} file${files.length === 1 ? '' : 's'} from ${path.basename(report.folder)}${job ? ' (' + job.number + ')' : ''}`, detail: `Copies the files into an ISSUE_ folder beside them and writes the transmittal. ${report.warns} warning${report.warns === 1 ? '' : 's'} left.`, payload: { srcDir: report.folder, files, rows, to: to || '', purpose: purpose || 'Issued for review', prepared: prepared || '', revision: revision || 'P01', docNumber: '' } });
    store.save(); return view();
  }));

  // ---- documents ----
  ipcMain.handle('biz:docDraft', wrap(async ({ kind, jobId, details, prepared, checked, approved, revision, description, docNumber }) => {
    if (!biz.DOC_KINDS[kind]) throw new Error('Pick a document type.');
    if (!String(details || '').trim()) throw new Error('Give Doc something to write from: the scope, the facts, the dates.');
    const d = data(); const job = d.jobs.find(j => j.id === jobId) || null;
    if (!job) throw new Error('Pick the job this document is for.');
    const num = String(docNumber || '').trim() || biz.nextDocNumber(d, job, (biz.DOC_KINDS[kind] || {}).title || kind);
    const history = d.docs.filter(x => x.docNumber === num).sort((a, b) => String(a.revision).localeCompare(String(b.revision))).map(x => ({ rev: x.revision, description: x.description, date: x.date, preparedBy: x.prepared, checkedBy: x.checked, approvedBy: x.approved }));
    let rev = String(revision || '').trim();
    if (!rev) { const last = history[history.length - 1]; const m = last && last.rev.match(/^([A-Z]*)(\d+)$/i); rev = m ? m[1].toUpperCase() + String(+m[2] + 1).padStart(m[2].length, '0') : 'P01'; }
    progress({ message: 'Doc is writing the ' + biz.DOC_KINDS[kind].label, pct: 30 });
    const ctx = `Job: ${job.number} ${job.name}\nClient: ${job.client}\nDrawings on this job:\n${job.drawings.map(x => `${x.no} ${x.title} rev ${x.rev}`).join('\n') || '(none listed)'}\n\nEngineer's details:\n${String(details).slice(0, 12000)}`;
    const r = await claudeFull({ system: biz.DOC_SYSTEM(kind), docKind: kind, maxTokens: 12000, messages: [{ role: 'user', content: ctx }] });
    const drafted = checker.parseJson(r.text).value;
    if (!drafted || !Array.isArray(drafted.sections)) throw new Error('Claude did not return a document. Try again with a little more detail.');
    const cfg = biz.docConfig({ kind, job, docNumber: num, revision: rev, drafted, prepared, checked, approved, description: description || (history.length ? 'Revised' : 'Issued for review'), history });
    cfg.logoPath = LOGO;
    const buf = await Packer.toBuffer(buildAtomaxDoc(cfg));
    const draftPath = path.join(bizDir('drafts'), safe(`${num}_${biz.DOC_KINDS[kind].label}_${rev}.docx`));
    fs.writeFileSync(draftPath, buf);
    const a = biz.queueApproval(d, { agent: 'Doc', jobId, kind: 'document', title: `${biz.DOC_KINDS[kind].label} ${num} ${rev} for ${job.number}`, detail: 'Draft Atomax-format Word document. Read it, then approve to file it under the job.', payload: { draftPath, docNumber: num, revision: rev, kind, kindLabel: biz.DOC_KINDS[kind].label, description: description || 'Issued for review', prepared: prepared || '', checked: checked || '', approved: approved || '' } });
    store.save(); progress({ message: 'Done', pct: 100 });
    return { view: view(), approvalId: a.id, draftPath };
  }));
  ipcMain.handle('biz:docKinds', wrap(() => Object.entries(biz.DOC_KINDS).map(([k, v]) => ({ kind: k, label: v.label, title: v.title }))));

  // ---- briefs and routines ----
  const runRoutine = (kind, quiet) => {
    const d = data(); const b = biz.buildBrief(d, kind); d.briefs.unshift(b); if (d.briefs.length > 60) d.briefs.length = 60;
    d.lastRuns[kind] = biz.today(); biz.audit(d, { who: 'Office', action: kind === 'weekly' ? 'Weekly summary' : 'Morning brief', detail: `${b.flags.pending} waiting, ${b.flags.overdue} overdue, ${b.flags.overBudget} over budget` }); store.save();
    send('biz:brief', b);
    if (!quiet) try { new Notification({ title: b.title, body: biz.briefText(b).split('\n').slice(1, 6).join('\n') || 'Nothing on.' }).show(); } catch {}
    return b;
  };
  ipcMain.handle('biz:briefRun', wrap(({ kind }) => { runRoutine(kind === 'weekly' ? 'weekly' : 'morning', true); return view(); }));
  ipcMain.handle('biz:routinesSet', wrap(({ routines }) => { const d = data(); const m = routines.morning || {}, w = routines.weekly || {}; d.routines = { morning: { on: !!m.on, time: /^\d\d:\d\d$/.test(m.time) ? m.time : '08:00' }, weekly: { on: !!w.on, day: Math.min(6, Math.max(0, +w.day || 5)), time: /^\d\d:\d\d$/.test(w.time) ? w.time : '16:00' } }; store.save(); return view(); }));
  const tick = () => { try { for (const k of biz.routinesDue(data())) runRoutine(k, false); } catch (e) { console.error('routine failed', e); } };
  setInterval(tick, 60 * 1000); setTimeout(tick, 15 * 1000);

  // the context block for the job in hand (the one picked on the whiteboard or in the agent's panel); '' when no job is set
  // job context = the job card plus what is in its project folder (when one is linked and has been read)
  const contextFor = (jobId, who) => { try { const d = data(), id = jobId === undefined ? d.currentJobId : jobId; const c = biz.jobContext(d, id, who); if (!c) return ''; const p = projects.contextBlock(id); let k = ''; try { k = require('./jobdesk').context(id, who); } catch {} return [c, k, p].filter(Boolean).join('\n\n'); } catch { return ''; } };

  // ---- project folders ----
  const jobOf = (id) => { const j = data().jobs.find(x => x.id === id); if (!j) throw new Error('No such job'); return j; };
  const folderInfo = (j) => { const p = projects.load(j.id); return { folder: j.folder || '', read: p && p.folder === j.folder ? { at: p.at, files: p.files.length, extracts: p.extracts.length, counts: p.counts } : null }; };
  ipcMain.handle('proj:info', wrap(({ jobId }) => folderInfo(jobOf(jobId))));
  ipcMain.handle('proj:suggest', wrap(({ jobId, text }) => { const j = jobId ? jobOf(jobId) : {}; return projects.suggest({ number: j.number, name: j.name, client: j.client, text }); }));
  ipcMain.handle('proj:pick', wrap(async () => { if (process.env.AMO_PICK_DIR) return process.env.AMO_PICK_DIR; const r = await dialog.showOpenDialog(getWin(), { properties: ['openDirectory'], title: 'Pick the project folder' }); return r.canceled ? null : r.filePaths[0]; }));
  ipcMain.handle('proj:setFolder', wrap(({ jobId, folder }) => {
    const d = data(), j = d.jobs.find(x => x.id === jobId); if (!j) throw new Error('No such job');
    if (!fs.existsSync(folder)) throw new Error('That folder does not exist on this computer');
    j.folder = folder; biz.audit(d, { who: 'Tom', action: 'Project folder linked', jobId, detail: folder }); store.save();
    projects.gather(jobId, folder, { checker, dxffix });
    return folderInfo(j);
  }));
  ipcMain.handle('proj:gather', wrap(({ jobId }) => { const j = jobOf(jobId); if (!j.folder) throw new Error('Link a project folder first'); projects.gather(jobId, j.folder, { checker, dxffix }); return folderInfo(j); }));
  ipcMain.handle('proj:open', wrap(({ jobId }) => { const j = jobOf(jobId); if (j.folder) shell.openPath(j.folder); return true; }));
  // ---------- the Jobs screen IS the live Projects folder ----------
  // Read-only: listing never writes, renames, moves or deletes anything in it, and never opens a file to read it (names, sizes and
  // dates only). Everything is fenced to the Projects folders set in Settings. An app record for a folder (drawing numbers,
  // revisions, comments) is only made when Tom sets that folder up for drawings, and lives in the app's own data, not the folder.
  const norm = (p) => { const r = path.resolve(String(p || '')); return process.platform === 'win32' ? r.toLowerCase() : r; };
  const roots = () => projects.projectsRoots();
  const fenced = (p) => { const n = norm(p); return roots().some(r => { const rn = norm(r); return n === rn || n.startsWith(rn + path.sep); }); };
  const recordFor = (d, p) => { const r = d.jobs.find(j => j.folder && norm(j.folder) === norm(p)) || null; if (r && !(r.drawings || []).length) { try { if (projects.folderOfJobs(p)) return null; } catch {} } return r; };   // a record on a folder of jobs (BGEN\\National Grid set up by a tab click) with nothing on it is not a job
  ipcMain.handle('proj:roots', wrap(() => ({ roots: roots().map(r => ({ path: r, name: path.basename(r) || r })) })));
  // async so a slow OneDrive folder never freezes the app; whether a subfolder is a job is remembered for a few minutes
  const jobLook = new Map();
  const looksJob = async (full) => { const c = jobLook.get(full); if (c && Date.now() - c.t < 5 * 60e3) return c.v; let v = false; try { v = projects.looksLikeJob(full); } catch {} jobLook.set(full, { v, t: Date.now() }); return v; };   // one rule for the whole app (projects.looksLikeJob): a folder of jobs is not a job   // top-level sections only: "7.3 Block Diagrams" inside a job is not a job
  ipcMain.handle('proj:listAt', wrap(async ({ path: p }) => {
    if (!p || !fenced(p)) throw new Error('That folder is outside your Projects folders');
    const d = data();
    let ents = []; try { ents = await fs.promises.readdir(p, { withFileTypes: true }); } catch (e) { throw new Error('Cannot open ' + path.basename(p) + ': ' + e.code); }
    const out = await Promise.all(ents.filter(e => !/^(~\$|\.|desktop\.ini$|thumbs\.db$)/i.test(e.name)).map(async (e) => {   // what Explorer hides
      // OneDrive online-only folders and files are reparse points: stat can fail or call them links, but they are listed
      // all the same (as Explorer does), falling back to what the folder entry says
      const full = path.join(p, e.name); let st = null; try { st = await fs.promises.stat(full); } catch { try { st = await fs.promises.lstat(full); } catch { st = null; } }
      const dir = st && !st.isSymbolicLink() ? (st.isDirectory() || (!st.isFile() && e.isDirectory())) : (e.isDirectory() || !path.extname(e.name)), rec = dir ? recordFor(d, full) : null;
      const isJob = dir && !/template/i.test(e.name) && (!!projects.jobNoIn(e.name) || await looksJob(full));
      return { name: e.name, path: full, dir, size: dir || !st ? 0 : st.size, mtime: st ? st.mtimeMs : 0, isJob, cloud: !st || st.isSymbolicLink(), job: rec ? { id: rec.id, number: rec.number } : null };   // cloud: OneDrive online-only (not on this PC yet)
    }));
    out.sort((a, b) => (b.dir - a.dir) || a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));   // Explorer's name order
    return { path: p, name: path.basename(p), entries: out };
  }));
  // find a job by number, name, client or folder name across every Projects folder (job folders remembered for a minute)
  let jobCache = { t: 0, list: [] };
  ipcMain.handle('proj:search', wrap(({ q }) => {
    const words = String(q || '').toLowerCase().split(/\s+/).filter(Boolean); if (!words.length) return [];
    if (Date.now() - jobCache.t > 60e3) jobCache = { t: Date.now(), list: projects.allJobFolders() };
    const d = data(), out = [];
    for (const f of jobCache.list) { const rec = recordFor(d, f.folder), hay = [f.number, f.name, path.basename(f.folder), rec && rec.client, rec && rec.name].filter(Boolean).join(' ').toLowerCase(); if (words.every(w => hay.includes(w))) out.push({ number: f.number, name: rec && rec.name || f.name, client: rec && rec.client || '', path: f.folder, job: rec ? { id: rec.id, number: rec.number } : null }); }
    // drawings by number or title (the jobs' drawing lists), and cables by number (the schedules in the job folders, read once and kept 10 min)
    const qn = String(q || '').trim().toUpperCase();
    for (const j of d.jobs) for (const dr of j.drawings || []) { const hay = `${dr.no} ${dr.title || ''}`.toLowerCase(); if (words.every(w => hay.includes(w)) && !out.some(x => x.kind === 'drawing' && x.no === dr.no)) out.push({ kind: 'drawing', number: j.number, name: `${dr.no} · ${dr.title || ''}`.trim(), client: j.client || '', path: j.folder || '', job: { id: j.id, number: j.number }, no: dr.no }); }
    if (/^[A-Z]{1,3}-?\d{2,}[A-Z]?$/.test(qn)) { for (const hit of cableIndex().filter(c => c.no === qn || c.no.replace(/-/g, '') === qn.replace(/-/g, ''))) out.push({ kind: 'cable', number: hit.job.number, name: `${hit.no} · ${hit.from} → ${hit.to}`, client: hit.sheet, path: hit.folder, job: hit.job, no: hit.no }); }
    return out.slice(0, 60);
  }));
  // every cable number on every job's cable schedule (From / To with it): for the search box
  let cableIdx = { t: 0, list: [] };
  function cableIndex() {
    if (Date.now() - cableIdx.t < 10 * 60e3) return cableIdx.list;
    const list = [];
    for (const j of data().jobs) { if (!j.folder || !fs.existsSync(j.folder)) continue;
      let files = []; const walk = (dir, depth) => { if (depth > 4) return; let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; } for (const e of ents) { const full = path.join(dir, e.name); if (e.isDirectory()) { if (!/^(\.|~\$|archive|issued)/i.test(e.name)) walk(full, depth + 1); } else if (/cable.?schedule/i.test(e.name) && /\.(xlsx|xlsm|csv)$/i.test(e.name) && !/^~\$/.test(e.name)) files.push(full); } }; walk(j.folder, 0);
      for (const f of files.slice(0, 3)) { try { const buf = fs.readFileSync(f), sheets = /\.csv$/i.test(f) ? checker.readCsv(buf.toString('utf8')) : checker.readXlsx(buf);
        for (const sh of sheets) { const rows = sh.rows || []; let col = null; for (let i = 0; i < Math.min(rows.length, 15) && !col; i++) { const h = (rows[i].c || []).map(x => String(x || '').trim().toLowerCase()); const id = h.findIndex(x => /^cable\s*(no|number|ref|tag)\b|^cable$/.test(x)); if (id >= 0) col = { i, id, from: h.findIndex(x => /^from(\s*tag)?$/.test(x)), to: h.findIndex(x => /^to(\s*tag)?$/.test(x)) }; }
          if (!col) continue; for (const r of rows.slice(col.i + 1)) { const c = r.c || [], no = String(c[col.id] || '').trim().toUpperCase(); if (no) list.push({ no, from: col.from >= 0 ? String(c[col.from] || '') : '', to: col.to >= 0 ? String(c[col.to] || '') : '', sheet: path.basename(f), folder: j.folder, job: { id: j.id, number: j.number } }); } } } catch {} } }
    cableIdx = { t: Date.now(), list }; return list;
  }
  // OneDrive: is it running, and are the Projects folders on it (sync itself is OneDrive's job; the app only shows whether it is there to do it)
  let cloudAt = 0, cloudLast = null;
  ipcMain.handle('cloud:status', wrap(async () => {
    if (cloudLast && Date.now() - cloudAt < 25e3) return cloudLast;
    const rs = roots(), onCloud = rs.filter(r => /onedrive|sharepoint/i.test(r)), out = { roots: rs.length, onCloud: onCloud.length, running: null, state: 'none', text: 'No Projects folder set' };
    if (process.platform === 'win32') { try { const { execFile } = require('child_process'); out.running = await new Promise(res => execFile('tasklist', ['/FI', 'IMAGENAME eq OneDrive.exe', '/NH'], { windowsHide: true, timeout: 4000 }, (e, so) => res(!e && /OneDrive\.exe/i.test(String(so))))); } catch { out.running = null; } }
    if (rs.length) {
      if (!onCloud.length) { out.state = 'local'; out.text = 'Projects folder is not on OneDrive'; }
      else if (out.running === false) { out.state = 'off'; out.text = 'OneDrive is not running: changes will not sync until it is'; }
      else { out.state = 'ok'; out.text = onCloud.length === rs.length ? 'Projects on OneDrive, OneDrive running' : `${onCloud.length} of ${rs.length} Projects folders on OneDrive, OneDrive running`; }
    }
    cloudAt = Date.now(); cloudLast = out; return out;
  }));
  ipcMain.handle('proj:openAt', wrap(({ path: p, show = false }) => { if (!p || !fenced(p)) throw new Error('That is outside your Projects folders'); if (show) shell.showItemInFolder(p); else shell.openPath(p); return true; }));
  // the job a folder belongs to: the folder itself or any folder above it (up to the Projects root) that is a job's folder, or that
  // carries a job number the app knows; else the nearest folder that looks like a job (for "set this up as a job")
  ipcMain.handle('proj:jobFor', wrap(async ({ path: p }) => {
    if (!p || !fenced(p)) return null;
    const d = data(); let cur = path.resolve(p), candidate = null;
    while (cur && fenced(cur)) {
      if (projects.folderOfJobs(cur)) break;   // a folder of jobs (BGEN\\National Grid): neither it nor anything above it is the job
      const rec = recordFor(d, cur); if (rec) return { id: rec.id, number: rec.number, folder: rec.folder };
      // a job the app knows whose number starts the folder name (longest number first: X051126-02 is not X051126)
      const bn = path.basename(cur).toUpperCase(), byName = d.jobs.filter(j => j.number && bn.startsWith(String(j.number).toUpperCase()) && /^[\s_\-.]|^$/.test(bn.slice(String(j.number).length))).sort((a, b) => String(b.number).length - String(a.number).length)[0];
      if (byName) return { id: byName.id, number: byName.number, folder: cur, recordedFolder: byName.folder || '' };
      const no = projects.jobNoIn(path.basename(cur)); if (no) { const byNo = d.jobs.find(j => String(j.number).toUpperCase() === no.toUpperCase()); if (byNo) return { id: byNo.id, number: byNo.number, folder: cur, recordedFolder: byNo.folder || '' }; if (!candidate) candidate = { folder: cur, number: no, name: path.basename(cur) }; }
      else if (!candidate && !/template/i.test(path.basename(cur)) && await looksJob(cur)) candidate = { folder: cur, number: '', name: path.basename(cur) };
      const up = path.dirname(cur); if (up === cur) break; cur = up;
    }
    return candidate;
  }));
  ipcMain.handle('proj:recordAt', wrap(({ path: p }) => { const r = p && fenced(p) ? recordFor(data(), p) : null; return r ? { id: r.id, number: r.number } : null; }));
  // set a folder up for drawings: an app record linked to it (nothing is written into the folder)
  function adoptFolder(p, who = 'Tom') {
    if (!p || !fenced(p) || !fs.existsSync(p)) throw new Error('That folder is outside your Projects folders');
    if (projects.folderOfJobs(p)) throw new Error(path.basename(p) + ' holds several jobs. Open one of the jobs inside it.');
    const d = data(), have = recordFor(d, p); if (have) return { id: have.id };
    const name0 = path.basename(p), no = projects.jobNoIn(name0), number = no || name0.toUpperCase();
    const same = d.jobs.find(j => j.number.toUpperCase() === number.toUpperCase());
    if (same) { if (same.folder && fs.existsSync(same.folder) && norm(same.folder) !== norm(p)) throw new Error(`Job ${number} is already set up on ${same.folder}`); same.folder = p; biz.audit(d, { who, action: 'Linked job to its project folder', jobId: same.id, detail: p }); store.save(); return { id: same.id }; }
    const j = biz.saveJob(d, { number, name: no ? projects.jobNameOf(name0, no) : '', folder: p }, who);
    biz.audit(d, { who, action: 'Set up a project folder for drawings', jobId: j.id, detail: p }); store.save();
    return { id: j.id };
  }
  ipcMain.handle('proj:adopt', wrap(({ path: p }) => adoptFolder(p, 'Tom')));
  // kept for older screens: no longer makes records for every folder
  ipcMain.handle('proj:sync', wrap(() => ({ root: roots().join('; '), jobIds: [], added: 0 })));
  ipcMain.handle('proj:tree', wrap(({ jobId, rel = '' }) => { const j = jobOf(jobId); if (!j.folder) throw new Error('No project folder for this job'); return { folder: j.folder, entries: projects.listDir(j.folder, rel) }; }));
  ipcMain.handle('proj:openFile', wrap(({ jobId, rel = '', show = false }) => { const j = jobOf(jobId); if (!j.folder) throw new Error('No project folder'); const base = path.resolve(j.folder), p = path.resolve(base, rel); if (p !== base && !p.startsWith(base + path.sep)) throw new Error('Outside the job folder'); if (show) shell.showItemInFolder(p); else shell.openPath(p); return true; }));
  // where a job's output of a kind goes. A job whose folder has moved or gone stops here with a plain message, instead of the output
  // quietly landing in the app's own folder where Tom would never find it
  const outputDirFor = (jobId, kind) => { const j = data().jobs.find(x => x.id === jobId); if (!j || !j.folder) return null;
    if (!fs.existsSync(j.folder)) throw new Error(`The job folder is not where it was (${j.folder}). It may have been moved or renamed: link the job to its folder again on the job page, then try again.`);
    try { return projects.outputDir(j.folder, kind); } catch { return null; } };
  return { adoptFolder, log, store, data, view, contextFor, outputDirFor, projects, folderOf: (id) => { const j = data().jobs.find(x => x.id === id); return j ? j.folder || '' : ''; } };
}

module.exports = { register };
