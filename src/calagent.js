// Cal as a working agent. The schedule <-> drawing comparison stays in code (checker.runCheck: exact, both ways). Then Cal LOOKS:
// every drawing rendered and zoomed, each finding confirmed or dropped by looking at the drawing itself, and the presentation
// checks run (text overlaps, height, fonts, alignment, spares, joins). He only reports; he never edits a drawing.
'use strict';
const fs = require('fs'), path = require('path');

const CAL_LOOP = `

HOW YOU WORK NOW
The schedule <-> drawing comparison has already been run in code (both ways, exact text). Its findings are below as F1, F2...
You have tools to look at the drawings. Work like a checker with the drawings in front of him:
1. render_drawing every drawing. Zoom into the title block and revision box, and into the busiest parts.
2. For each finding: find it on the drawing (zoom in on the cable or tag) and decide. Keep it if it is real. Drop it only when you can see it is wrong (e.g. the drawing does say what the schedule says and the code misread it), and say what you saw.
3. run_checks on every DXF, and look at what it reports: add the real presentation problems (text overlapping, text smaller than 2, multi-line labels as stacked text, mixed fonts, labels out of line, spares not shown, symbols not joined). Ignore anything the house rules say not to check (cores, terminals, card types, IO).
4. Keep each finding simple: BEFORE, AFTER and the drawing number. A "confirm" item must give a short reason.
5. Never edit anything. You only report.
FINAL REPLY: JSON only, nothing else:
{"keep":[{"id":"F1","confirm":false,"reason":""}],"drop":[{"id":"F2","why":"what you saw on the drawing"}],"add":[{"file":"<drawing file name>","drawing":"<drawing number>","text":"BEFORE … AFTER … (what to fix and where)","confirm":false,"reason":""}],"looked_at":"one line: what you looked at"}
Any finding you do not mention is kept as it is.`;

// report: checker.runCheck's report. drawings: [{ name, path, base64 }]. schedulePath: the schedule file.
async function look({ report, drawings, schedulePath, jobDir, userDir, skill, run, progress = () => {} }) {
  const AR = require('./agentrun'), AT = require('./agenttools'), C = require('./drawcheck'), K = require('./checker');
  const S = await AR.sdk();
  const workDir = path.join(userDir, 'agent-work', `cal-${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}`);
  const files = drawings.map(d => d.path).filter(p => p && fs.existsSync(p));
  if (!files.length) return { skipped: 'no drawing files on disk to look at' };
  const outside = [...new Set([...files, schedulePath].filter(Boolean).map(p => path.dirname(p)).filter(d => !AT.inside(d, jobDir)))];
  let cables = []; try { if (schedulePath && /\.(xlsx|xlsm)$/i.test(schedulePath)) cables = C.cablesFromWorkbook(K.readXlsx(fs.readFileSync(schedulePath))); } catch {}
  const ctx = { jobDir, workDir, readDirs: outside, cables, log: (l) => progress({ message: l }) };
  const tools = AT.toolsFor(ctx, S).filter(t => ['render_drawing', 'zoom', 'run_checks', 'compare', 'find_entities', 'ask_tom'].includes(t.name));
  const F = (report.findings || []).map((f, i) => ({ id: 'F' + (i + 1), f }));
  const list = F.map(({ id, f }) => `${id} | ${f.group || ''} | ${drawings[f.fi] ? drawings[f.fi].name : ''} | ${f.text}${f.confirm ? ` [CONFIRM${f.reason ? ': ' + f.reason : ''}]` : ''}`).join('\n') || '(none)';
  const prompt = `DRAWINGS TO CHECK:\n${files.map(p => '- ' + p).join('\n')}\nSCHEDULE: ${schedulePath || '(not on disk)'}\n\nWHAT THE CODE CHECKED:\n${(report.coverage || []).map(c => '- ' + c).join('\n')}\n${(report.notChecked || []).length ? 'NOT READ BY THE CODE:\n' + report.notChecked.map(c => '- ' + c).join('\n') + '\n' : ''}\nFINDINGS FROM THE CODE (id | drawing | file | finding):\n${list}\n\nLook at the drawings, decide each finding, add the presentation problems, then reply with the JSON.`;
  progress({ message: 'looking at the drawings' });
  const out = await AR.run({ who: 'cal', name: 'Cal', system: skill + CAL_LOOP, prompt, jobDir, workDir, readDirs: outside, tools, run, maxTurns: 70, pctFrom: 55, pctTo: 85 });
  let j = {}; try { const t = String(out.text || ''); j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); } catch {}
  const byId = new Map(F.map(x => [x.id, x.f]));
  const dropped = [];
  for (const d of Array.isArray(j.drop) ? j.drop : []) { const f = byId.get(String(d.id)); if (f && String(d.why || '').trim()) { dropped.push({ text: f.text, why: String(d.why).trim() }); byId.delete(String(d.id)); } }   // dropped only with a reason
  for (const k of Array.isArray(j.keep) ? j.keep : []) { const f = byId.get(String(k.id)); if (!f) continue; if (typeof k.confirm === 'boolean') f.confirm = k.confirm; if (k.reason) f.reason = String(k.reason); }
  const added = [];
  for (const a of Array.isArray(j.add) ? j.add : []) {
    if (!a || !String(a.text || '').trim()) continue;
    const fi = drawings.findIndex(d => d.name === path.basename(String(a.file || '')) || (a.drawing && d.name.toUpperCase().includes(String(a.drawing).toUpperCase())));
    added.push({ group: String(a.drawing || (drawings[fi] && drawings[fi].name) || 'Presentation'), fi: fi >= 0 ? fi : undefined, page: 1, kind: 'presentation', tag: '', text: String(a.text).trim(), confirm: !!a.confirm, reason: String(a.reason || '') });
  }
  report.findings = [...byId.values(), ...added];
  report.dropped = dropped;
  report.coverage = [...(report.coverage || []), `Cal looked at the drawings himself (${out.steps.filter(s => /looking at|zooming/.test(s.line)).length} views) and ran the presentation checks${j.looked_at ? ': ' + String(j.looked_at) : ''}.`];
  report.headline = K.headline(report);
  report.text = K.renderText(report) + (dropped.length ? '\n\nDROPPED AFTER LOOKING AT THE DRAWING\n' + dropped.map(d => `  - ${d.text} (${d.why})`).join('\n') : '');
  report.agent = { steps: out.steps.map(s => s.line), turns: out.turns, costUsd: out.costUsd, ms: out.ms, skillsLoaded: out.skills };
  return { kept: byId.size, dropped: dropped.length, added: added.length };
}

module.exports = { look, CAL_LOOP };
