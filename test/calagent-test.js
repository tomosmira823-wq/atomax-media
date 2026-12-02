// Cal the agent against a stand-in API: he looks (render, zoom, checks), keeps one finding, drops one with a reason,
// adds a presentation problem; the report, headline and text are rebuilt from that and the markups still find their drawing.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), assert = require('assert');
const { start } = require('./mock-messages');
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'calagent-')), job = path.join(tmp, 'job'), user = path.join(tmp, 'user');
  fs.mkdirSync(job, { recursive: true }); fs.mkdirSync(user, { recursive: true });
  const X = require('../src/dxfmaker'), spec = X.parseReply(fs.readFileSync(path.join(__dirname, 'fixtures', 'northwich-dex-bcd.json'), 'utf8'));
  const made = X.make(spec, path.join(tmp, 'm'), 'BCD'); const dxf = path.join(job, 'X1-01-71-0001_P01.dxf'); fs.copyFileSync(made.path, dxf);
  const library = require('../src/library'); library.init(user, [], 'check skill');
  const rows = [], A = require('../src/agentrun');
  A.init({ loadSettings: () => ({ anthropicKey: 'sk-test' }), usage: { guard() {}, record: (r) => rows.push(r) }, runs: { stage() {}, signal: () => undefined }, userDir: user, library, agentMs: {} });
  const m = await start([
    [{ type: 'tool_use', name: 'mcp__atomax__render_drawing', input: { file: dxf } }],
    [{ type: 'tool_use', name: 'mcp__atomax__zoom', input: { file: dxf, region: 'title block' } }],
    [{ type: 'tool_use', name: 'mcp__atomax__run_checks', input: { file: dxf } }],
    [{ type: 'tool_use', name: 'mcp__atomax__edit_dxf', input: { file: dxf, ops: [] } }],   // not one of Cal's tools: refused
    [{ type: 'text', text: JSON.stringify({ keep: [{ id: 'F1', confirm: true, reason: 'size not printed' }], drop: [{ id: 'F2', why: 'the drawing does say 4C 2.5' }, { id: 'F1', why: '' }], add: [{ file: path.basename(dxf), drawing: 'X1-01-71-0001', text: 'Notes are stacked single-line text: make them one MTEXT', confirm: false }], looked_at: 'whole sheet, title block' }) }],
  ]);
  process.env.AMO_AGENT_BASE_URL = m.url;
  const report = { findings: [{ group: 'X1-01-71-0001', fi: 0, page: 1, text: 'C-001 type: BEFORE 4C 4 → AFTER 4C 2.5', confirm: false }, { group: 'X1-01-71-0001', fi: 0, page: 1, text: 'C-002 type: BEFORE 4C 2.5 → AFTER 4C 25', confirm: false }], coverage: ['Drawings → schedule: checked'], notChecked: [], schedule: 'sched.xlsx', when: new Date().toISOString(), bothWays: true };
  const r = await require('../src/calagent').look({ report, drawings: [{ name: path.basename(dxf), path: dxf }], schedulePath: '', jobDir: job, userDir: user, skill: 'You are Cal.', run: '' });
  m.srv.close();
  const results = m.log.flatMap(l => (l.body.messages || []).flatMap(x => Array.isArray(x.content) ? x.content : []).filter(c => c.type === 'tool_result')).map(c => JSON.stringify(c.content));
  assert(results.some(t => /image/.test(t)), 'he saw a picture');
  assert(results.some(t => /problem/.test(t)), 'checks ran');
  assert(results.some(t => /not available|No such tool|edit_dxf/i.test(t)), 'edit refused: ' + results.slice(-1));
  assert.strictEqual(r.dropped, 1); assert.strictEqual(r.added, 1);
  assert.deepStrictEqual(report.findings.map(f => f.text), ['C-001 type: BEFORE 4C 4 → AFTER 4C 2.5', 'Notes are stacked single-line text: make them one MTEXT']);
  assert.strictEqual(report.findings[0].confirm, true); assert.strictEqual(report.findings[1].fi, 0, 'added finding placed on its drawing for the markup');
  assert(/DROPPED AFTER LOOKING/.test(report.text) && /does say 4C 2.5/.test(report.text)); assert(/2 things to look at/.test(report.headline), report.headline);
  assert(rows.some(x => x.who === 'cal' && x.tokensIn > 0), 'usage recorded for Cal');
  console.log('calagent-test OK', report.agent.steps.join(' / '));
})().catch(e => { console.error(e); process.exit(1); });
