// node test/jobdesk-test.js — the job desk without the app: register found and read, QS 006 numbers, deliverables, RFIs, CRS, master list round trip, agent context.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert');
const biz = require('../src/business'), checker = require('../src/checker'), library = require('../src/library'), desk = require('../src/jobdesk'), DN = require('../src/docnumber');
const { writeXlsx } = require('../src/o365main');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'desk-'));
const store = biz.makeStore(path.join(tmp, 'biz.json')), data = () => store.load();
const projects = require('../src/projects'); projects.init(tmp, () => ({}));
const BIZ = { data, store, log: (e) => biz.audit(data(), e), outputDirFor: (id, k) => { const j = data().jobs.find(x => x.id === id); return j && j.folder ? projects.outputDir(j.folder, k) : null; }, contextFor: () => '', projects };
library.init(tmp, [], 'std');
desk.init({ userDir: tmp, BIZ, library });
let ok = 0; const T = []; const t = (name, fn) => T.push([name, fn]);

// a job folder with an existing register
const folder = path.join(tmp, 'X11481 Malt'); fs.mkdirSync(path.join(folder, 'Documents'), { recursive: true });
fs.writeFileSync(path.join(folder, 'Documents', 'X11481 Project Document Register.xlsx'), writeXlsx([{ name: 'Register', columns: [{ header: 'Doc No' }, { header: 'Title' }, { header: 'Rev' }, { header: 'Status' }], rows: [
  ['X11481-02-MLT-06-71-0001', 'BCD Malt RIO1', 'P05', 'Live'], ['X11481-02-MLT-06-71-0002', 'BCD Malt RIO2', 'P05', 'Live'], ['X11481-02-MLT-06-23-0001', 'Cable schedule', 'P08', 'Live'], ['X11481-02-MLT-06-71-0003', 'BCD old MCC', 'P02', 'Cancelled']] }]));
const job = biz.saveJob(data(), { number: 'X11481', name: 'Malt', client: 'William Grant & Sons', folder }); store.save();

t('register found and read onto the drawing list', () => {
  const r = desk.checkRegister(job.id, checker);
  assert.ok(r.found && r.read === 4, JSON.stringify(r));
  const j = data().jobs[0]; assert.strictEqual(j.drawings.find(d => d.no.endsWith('0003')).status, 'Cancelled');
});
t('QS 006 numbering follows the register', () => {
  assert.strictEqual(DN.next(data().jobs[0], 'BCD').no, 'X11481-02-MLT-06-71-0004');
  assert.strictEqual(DN.next(data().jobs[0], 'SLD').no, 'X11481-02-MLT-06-70-0001');
  const bare = DN.next({ number: 'X301026', drawings: [] }, 'BCD'); assert.strictEqual(bare.no, 'X301026-01-71-0001'); assert.strictEqual(bare.assumed, 'area 01');   // nothing to go on: never blank, area 01 assumed and said so
  assert.strictEqual(DN.next({ number: 'X071126', drawings: [] }, 'SLD', { seen: ['X071126-01-72-0001 Cable Schedule.xlsx'] }).no, 'X071126-01-70-0001');   // the client's schedule says the area and the short form
  assert.strictEqual(DN.next({ number: 'X071126', drawings: [{ no: 'X071126-01-70-0001' }] }, 'SLD').no, 'X071126-01-70-0002');
  assert.strictEqual(DN.jobNumber([], new Date(2026, 9, 30)), 'X301026');
  assert.strictEqual(DN.nextRev('P1', 'comment'), 'A01'); assert.strictEqual(DN.nextRev('A01'), 'A02'); assert.strictEqual(DN.nextRev('P05'), 'P06');
});
t('deliverables numbered, no duplicates', () => {
  const a = desk.addDeliverables(job.id, [{ type: 'BCD', title: 'BCD Malt RIO3', qty: 2 }, { type: 'cable schedule', title: 'Cable schedule' }]);
  assert.deepStrictEqual(a.map(x => x.no), ['X11481-02-MLT-06-71-0004', 'X11481-02-MLT-06-71-0005']);   // the cable schedule is already on the list
  assert.strictEqual(desk.addDeliverables(job.id, [{ type: 'BCD', title: 'BCD Malt RIO3', qty: 2 }]).length, 0);
});
t('inputs and RFIs', () => {
  desk.addInputs(job.id, { inputs: [{ name: 'Instrument index', rev: 'C' }], missing: ['IO list'], questions: ['Which panel feeds HOP06?'] });
  const v = desk.view(job.id); assert.strictEqual(v.rfis.length, 2); assert.strictEqual(v.rfis[0].no, 'RFI-001');
  desk.saveRfi(job.id, { no: 'RFI-002', status: 'Answered', answer: 'RIO2' });
  assert.ok(/RFI-002 Which panel feeds HOP06\? → RIO2/.test(desk.context(job.id, 'Dex')));
});
t('job rules in the folder and in every agent\'s context', () => {
  desk.setRules(job.id, '# Job rules\n- BCDs 0001/0002 govern over the MCC BCDs');
  assert.ok(fs.existsSync(path.join(folder, 'JOB RULES.md')));
  desk.addCorrection(job.id, { agentName: 'Dex', text: 'Use -JB not _JB', scope: 'job' });
  const c = desk.context(job.id, 'Lex'); assert.ok(/govern over/.test(c) && /\(Dex\) Use -JB/.test(c) && /QS 006/.test(c));
});
t('client profile matched by name and used for corrections', () => {
  desk.addCorrection(job.id, { text: 'Title block in grey', scope: 'client' });
  assert.ok(desk.clientProfile(data().jobs[0]).text.includes('Title block in grey'));
  assert.ok(/CLIENT PROFILE/.test(desk.context(job.id, 'Dex')));
});
t('comment response sheet', () => {
  const a = desk.addComments(job.id, [{ doc: 'X11481-02-MLT-06-71-0001', comment: 'C063 used twice', by: 'Steve' }]);
  assert.strictEqual(a[0].no, 'C-001'); desk.saveCrs(job.id, { no: 'C-001', response: 'Corrected to C065', status: 'Responded' });
  const p = desk.exportSheet(job.id, 'crs', writeXlsx); assert.ok(fs.existsSync(p));
});
t('master list: export, edit in Excel, approve, given to Dex', () => {
  const d = desk.load(job.id); d.master = { status: 'draft', devices: [{ tag: 'HOP01-LS01', jb: 'HOP01-JB1', panel: 'RIO1' }], cables: [{ no: 'RIO1/C001', from: 'RIO1', to: 'HOP01-JB1', cores: '10P', size: '0.5' }], gaps: [], read: ['x.pdf'] };
  fs.writeFileSync(path.join(tmp, 'jobdesk', job.id + '.json'), JSON.stringify(d));
  const p = desk.exportMaster(job.id, writeXlsx);
  const sheets = checker.readXlsx(fs.readFileSync(p)); const cab = sheets.find(s => s.sheet === 'Cables');
  cab.rows.push({ c: ['RIO1/C002', 'RIO1', 'E01-PX01', 'CY', '3C', '0.75', 'edited'] });
  fs.writeFileSync(path.join(tmp, 'edited.xlsx'), writeXlsx(sheets.map(s => ({ name: s.sheet, columns: (s.rows[0].c || []).map(h => ({ header: h })), rows: s.rows.slice(1).map(r => r.c) }))));
  const m = desk.importMaster(job.id, path.join(tmp, 'edited.xlsx'), checker); assert.strictEqual(m.cables.length, 2);
  assert.ok(/DRAFT, NOT YET APPROVED/.test(desk.context(job.id, 'Dex')));
  desk.approveMaster(job.id); assert.ok(/APPROVED by Tom/.test(desk.context(job.id, 'Dex')) && /RIO1\/C002/.test(desk.context(job.id, 'Dex')));
  assert.ok(!/MASTER DEVICE LIST/.test(desk.context(job.id, 'Eli')));
});
t('no register: say so, then make one', () => {
  const j2 = biz.saveJob(data(), { number: 'X301026', name: 'New', folder: path.join(tmp, 'empty') }); fs.mkdirSync(path.join(tmp, 'empty'));
  assert.strictEqual(desk.checkRegister(j2.id, checker).found, false);
  const p = desk.makeRegister(j2.id, writeXlsx); assert.ok(fs.existsSync(p) && /X301026 Drawing Register\.xlsx$/.test(p));
});
console.log(`\n${ok} passed`);
// borders: auto by client, set per job, National Grid needs its DXF
{
  const d = data(); const a = biz.saveJob(d, { number: 'X010126', name: 'Bustleholm', client: 'BGEN' }), n = biz.saveJob(d, { number: 'X020126', name: 'Feckenham', client: 'National Grid' }), o = biz.saveJob(d, { number: 'X030126', name: 'Other', client: 'Diageo' });
  assert.strictEqual(desk.borderFor(a).key, 'bgen'); assert.strictEqual(desk.borderFor(o).key, 'atomax');
  const ng = desk.borderFor(n); assert.strictEqual(ng.key, 'ng');
  desk.setBorder(a.id, 'atomax'); assert.strictEqual(desk.borderFor(a).key, 'atomax');
  const m = require('../src/dxfmaker'), out = fs.mkdtempSync(path.join(os.tmpdir(), 'bd-'));
  const r = m.make({ kind: 'sld', title: 'T', boards: [{ label: 'B', feeders: [{ chain: [{ symbol: 'mcb', label: 'Q1' }, { symbol: 'load', label: 'L' }] }] }] }, out, 'G', { border: 'bgen' });
  assert.ok(fs.readFileSync(r.path, 'utf8').includes('BGEN A3 BORDER') && r.files[0].page === 'A3', r.files[0].page);
  const p2 = biz.saveJob(d, { number: 'X040126', name: 'P', client: 'PBE Group' }); assert.strictEqual(desk.borderFor(p2).key, 'pbe'); desk.setBorder(p2.id, null, 'A1'); assert.strictEqual(desk.borderFor(p2).key, 'pbe-A1');
  const r2 = m.make({ kind: 'sld', title: 'T', revHistory: [{ rev: 'P01', what: 'ISSUED FOR COMMENT' }, { rev: 'P02', what: 'ISSUED FOR COMMENT' }], revision: 'P02', boards: [{ label: 'B', enclosure: 'SWITCHROOM', feeders: [{ chain: [{ symbol: 'mccb', label: 'Q1', state: 'open' }, { symbol: 'cable', label: 'EXISTING CABLE' }, { symbol: 'load', label: 'L', status: 'removal' }] }] }] }, out, 'N', { border: 'ng', fill: { site: 'IRONBRIDGE', ngInvestment: '100618-205464' } });
  const ngd = fs.readFileSync(r2.path, 'utf8'); assert.ok(ngd.includes('NG A2 BORDER') && (ngd.match(/NG A0 ISSUEBOX/g) || []).length >= 2 && ngd.includes('IRONBRIDGE') && ngd.includes('(OPEN)') && ngd.includes('NG Investment No. 100618-205464') && r2.files[0].page === 'A2', r2.files[0].page);
  const cols = (t) => [...t.matchAll(/\r?\n\s*62\r?\n\s*(\d+)/g)].map(x => x[1]);
  const fb = [{ label: 'B', feeders: [{ chain: [{ symbol: 'mccb', label: 'Q1', status: 'new' }, { symbol: 'load', label: 'L', status: 'removal' }] }] }];
  const ents = (p) => { const t = fs.readFileSync(p, 'utf8'); return t.slice(t.lastIndexOf('ENTITIES')); };   // the layer table has its own colours
  const green = (p) => cols(ents(p)).filter(c => c === '3').length;
  const plain = green(m.make({ kind: 'sld', title: 'SLD', boards: fb }, out, 'NP', { border: 'ng' }).path), phased = green(m.make({ kind: 'sld', title: 'SLD', phase: 1, boards: fb }, out, 'PH', { border: 'ng' }).path);
  assert.ok(phased > plain, `phase drawing coloured, plain one black (${plain} / ${phased})`);
  console.log('ok borders by job'); ok++;
}
console.log(`${ok} passed (with borders)`);

// Oakmere: the email's TBC deliverable and the register's numbered row are the same drawing; a "Rev P02" asked for by a comments email adds nothing
t('one row per drawing: TBC row + register row merge, comments move, reissue adds no row', () => {
  const f2 = path.join(tmp, 'Oakmere - X051126'); fs.mkdirSync(path.join(f2, '013 Transmittals & Drawing Register'), { recursive: true });
  const j2 = biz.saveJob(data(), { number: 'X051126', name: 'Oakmere', client: 'MWS', folder: f2 }); store.save();
  desk.addDeliverables(j2.id, [{ type: 'SLD', title: 'Single line diagram - Oakmere' }, { type: 'BCD', title: 'Block cable diagram - Oakmere' }]);
  let j = data().jobs.find(x => x.id === j2.id); assert.ok(j.drawings.every(d => /^TBC-/.test(d.no)));
  const tbcSld = j.drawings.find(d => /SLD/.test(d.no)).no;
  const dd = desk.load(j2.id); dd.deliv = { [tbcSld]: { status: 'made', files: ['x.dxf'], rev: 'P01' } }; desk.saveRaw(j2.id, dd);   // the SLD has been made under its TBC number
  fs.writeFileSync(path.join(f2, '013 Transmittals & Drawing Register', 'X051126 Drawing Register.xlsx'), writeXlsx([{ name: 'Register', columns: [{ header: 'Document number' }, { header: 'Title' }, { header: 'Revision' }, { header: 'Status' }], rows: [['X051126-01-70-0001', 'SINGLE LINE DIAGRAM - INLET WORKS', 'P01', 'Live'], ['X051126-01-71-0001', 'BLOCK CABLE DIAGRAM - INLET WORKS', 'P01', 'Live']] }]));
  desk.checkRegister(j2.id, checker);
  desk.addComments(j2.id, [{ doc: 'X051126-01-70-0001', comment: 'TX-01 impedance 5%', by: 'Priya' }], 'comments');
  desk.addDeliverables(j2.id, [{ type: 'SLD', title: 'SLD Rev P02 - Oakmere' }, { type: 'BCD', title: 'BCD Rev P02 - Oakmere' }], { commentReturn: true });
  desk.tidyRows(j2.id);
  j = data().jobs.find(x => x.id === j2.id);
  assert.deepStrictEqual(j.drawings.map(d => d.no).sort(), ['X051126-01-70-0001', 'X051126-01-71-0001'], JSON.stringify(j.drawings));
  const d2 = desk.load(j2.id); assert.ok(d2.deliv['X051126-01-70-0001'] && d2.deliv['X051126-01-70-0001'].rev === 'P01', 'the made SLD kept its work under the real number');
  assert.ok(d2.crs.every(c => c.doc === 'X051126-01-70-0001'));
});
t('comments against a vanished TBC number land on the drawing of that kind', () => {
  const j2 = data().jobs.find(x => x.number === 'X051126');
  desk.addComments(j2.id, [{ doc: 'TBC-BCD-05', comment: 'add M-207', by: 'Priya' }, { doc: 'TBC-SLD-04', comment: 'TX-01 1250A ACB', by: 'Priya' }], 'comments');
  desk.tidyRows(j2.id);
  const d2 = desk.load(j2.id); assert.ok(d2.crs.find(c => c.comment === 'add M-207').doc === 'X051126-01-71-0001' && d2.crs.find(c => c.comment === 'TX-01 1250A ACB').doc === 'X051126-01-70-0001', JSON.stringify(d2.crs));
});
// Hartley Moor (X021226): the email lists the deliverables, then the scope's table lists the same ones with notes after a colon: no second rows
t('the scope\'s "title: notes" rows are the email\'s deliverables, not new ones', () => {
  const j3 = biz.saveJob(data(), { number: 'X021226', name: 'Test Project', client: 'National Grid', folder: tmp }); store.save();
  desk.addDeliverables(j3.id, [{ type: 'SLD', title: 'LVAC single line diagram (new board) - Hartley Moor' }, { type: 'BCD', title: 'Block cable diagram - Hartley Moor LVAC' }, { type: 'cable schedule', title: 'Cable schedule (Atomax format)' }, { type: 'calculation', title: 'Cable sizing calculations' }, { type: 'schedule', title: 'Protection settings schedule' }, { type: 'register', title: 'RFI register' }, { type: 'report', title: 'Design report' }, { type: 'document', title: 'Document request for NG numbers' }]);
  const more = desk.addDeliverables(j3.id, [{ type: 'SLD', title: 'LVAC single line diagram (new board): all incomers, the bus section, all 16 ways including spares, protection devices and ratings' }, { type: 'BCD', title: 'Block cable diagram: every cable on the schedule, both ends' }, { type: 'cable schedule', title: 'Cable schedule (Atomax format): from the client schedule C02, with errors found corrected and listed' }, { type: 'calculation', title: 'Cable sizing calculations: every power cable, covering current rating, volt drop and disconnection time' }, { type: 'schedule', title: 'Protection settings schedule: incomers, generator and outgoing ways (advice only, settings to be approved by NG)' }, { type: 'register', title: 'RFI register: all information still required' }, { type: 'report', title: 'Design report: design basis, assumptions, limitations' }]);
  assert.strictEqual(more.length, 0, 'added again: ' + JSON.stringify(more.map(x => x.title)));
  assert.strictEqual(data().jobs.find(x => x.id === j3.id).drawings.length, 8);
  // a job that already got the second set (Tom's, on 1.38.0): opening it clears the duplicates that have no work on them, and leaves the first ones
  const j = data().jobs.find(x => x.id === j3.id), extra = ['LVAC single line diagram (new board): all incomers, the bus section, all 16 ways including spares', 'Block cable diagram: every cable on the schedule, both ends', 'Cable schedule (Atomax format): from the client schedule C02, with errors found corrected and listed', 'Cable sizing calculations: every power cable, covering current rating, volt drop and disconnection time', 'Protection settings schedule: incomers, generator and outgoing ways (advice only, settings to be approved by NG)', 'RFI register: all information still required', 'Design report: design basis, assumptions, limitations'];
  extra.forEach((t, i) => j.drawings.push({ no: 'TBC-X-' + (9 + i), title: t, status: 'To do' })); store.save();
  desk.tidyRows(j3.id);
  const left = data().jobs.find(x => x.id === j3.id).drawings; assert.strictEqual(left.length, 8, JSON.stringify(left.map(r => r.no))); assert.ok(left.every(r => !/^TBC-X-/.test(r.no)), 'the first rows kept');
  // two drawings of one kind that really are two (phase 1 and phase 2) stay
  j.drawings.push({ no: 'TBC-X-20', title: 'LVAC single line diagram - Phase 2', status: 'To do' }); store.save(); desk.tidyRows(j3.id); assert.strictEqual(data().jobs.find(x => x.id === j3.id).drawings.length, 9);
});
// the RFIs from the Hartley Moor email: nothing asked for that came with it, none of Atomax's own business, no question twice; the register
// numbered, dated dd/mm/yy, issued to the client who asked, its summary counts filled in
t('RFIs: what came with the email and our own questions are not asked; the register is numbered, dated and addressed right', async () => {
  const j3 = data().jobs.find(x => x.number === 'X021226'); const d0 = desk.load(j3.id); d0.rfis = []; d0.askedBy = { company: 'Northgate Power', name: 'Sarah Whitfield' }; desk.saveRaw(j3.id, d0);
  desk.addInputs(j3.id, { missing: ['Load List Rev B (stated as attached, not received)', 'Client cable schedule C02', 'Fault level at the new LVAC board'], questions: ['Area code for Atomax numbering', 'Fee proposal, quotation or order confirming the priced scope', 'Atomax drawing numbering and title block requirements for dual numbering', 'Cable route lengths (if not on C02)', 'Cable route lengths and installation details for the cable basement tray'], fromEmail: 'Hartley Moor email', received: ['X021226 - Load List Rev B.xlsx', 'X021226 - Client Cable Schedule C02.xlsx'] });
  const qs = desk.load(j3.id).rfis.map(r => r.q);
  assert.deepStrictEqual(qs, ['Please send: Fault level at the new LVAC board', 'Cable route lengths (if not on C02)'], JSON.stringify(qs));
  assert.ok(desk.load(j3.id).notAsked.length >= 5, 'what was left out is kept on record');
  desk.addInputs(j3.id, { questions: ['Area code for Atomax numbering'], fromEmail: 'Tom' });   // Tom raising it himself: raised as he wrote it
  assert.ok(desk.load(j3.id).rfis.some(r => /area code/i.test(r.q)));
  const regRow = data().jobs.find(x => x.id === j3.id).drawings.find(r => /RFI register/i.test(r.title)); assert.ok(/^TBC-/.test(regRow.no), 'starts on a TBC number: ' + regRow.no);
  const file = await desk.writeRfiRegister(j3.id, {}); assert.ok(file && /^X021226-/.test(path.basename(file)), 'numbered for the job: ' + file);
  const K = require('../src/checker'), txt = K.sheetsAsText(K.readXlsx(fs.readFileSync(file)), 4000);
  assert.ok(/Issue Date : \| B:\d\d\/\d\d\/\d\d\b/.test(txt) && /E:Northgate Power/.test(txt), txt.slice(0, 900));
  const xml = await (await require('jszip').loadAsync(fs.readFileSync(file))).file('xl/worksheets/sheet1.xml').async('string');
  assert.ok(/<c r="D4"[^>]*><f>[^<]*<\/f><v>3<\/v>/.test(xml), 'the summary count is filled in: ' + (xml.match(/<c r="D4".*?<\/c>/) || [])[0]);
});
// an attachment dropped twice ("name (2).xlsx" from Outlook) is filed once
t('an attachment is filed once, never as a "(2)" copy', () => {
  const I = require('../src/intake'), src = path.join(tmp, 'in'), out = path.join(tmp, 'out'); fs.mkdirSync(src, { recursive: true }); fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(src, 'Load List Rev B.xlsx'), 'AAAA'); fs.writeFileSync(path.join(src, 'Load List Rev B (2).xlsx'), 'AAAA'); fs.writeFileSync(path.join(src, 'Other (2).xlsx'), 'BBBB');
  I.fileOnce(path.join(src, 'Load List Rev B.xlsx'), out, 'Load List Rev B.xlsx'); I.fileOnce(path.join(src, 'Load List Rev B (2).xlsx'), out, 'Load List Rev B (2).xlsx'); I.fileOnce(path.join(src, 'Other (2).xlsx'), out, 'Other (2).xlsx');
  assert.deepStrictEqual(fs.readdirSync(out).sort(), ['Load List Rev B.xlsx', 'Other.xlsx']);
});
(async () => { for (const [name, fn] of T) { await fn(); ok++; console.log('ok', name); } console.log('jobdesk ok', ok); })().catch(e => { console.error(e); process.exit(1); });
