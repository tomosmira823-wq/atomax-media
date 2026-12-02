// The runner when Claude does not answer: a rate limit shows on the row and is waited out; an API that never answers is stopped
// by the watchdog with a plain reason; a refused key stops at once; two agents at a time, the third waits its turn.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), assert = require('assert');
const { start } = require('./mock-messages');
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'agentwatch-')), job = path.join(tmp, 'job'), user = path.join(tmp, 'user');
  fs.mkdirSync(job, { recursive: true }); fs.mkdirSync(user, { recursive: true });
  const library = require('../src/library'); library.init(user, [], '');
  const stages = [], A = require('../src/agentrun'); let settings = { anthropicKey: 'sk-test', agentSilentMinutes: 0.1 };
  A.init({ loadSettings: () => settings, usage: { guard() {}, record() {} }, runs: { stage: (id, t) => stages.push(t), signal: () => undefined }, userDir: user, library, agentMs: {} });
  const go = (name) => A.run({ who: 'x', name, system: 'test', prompt: 'hi', jobDir: job, workDir: path.join(tmp, 'w-' + name), tools: [], run: 'r', test: true, maxTurns: 3 });
  // 1. rate limited once, then answers: the row says why it is waiting
  let m = await start([{ status: 429 }, [{ type: 'text', text: 'done' }]]); process.env.AMO_AGENT_BASE_URL = m.url;
  const r1 = await go('Lex'); m.srv.close();
  assert.ok(stages.some(t => /rate limit/.test(t)), 'rate limit shown: ' + stages.join(' | ')); assert.strictEqual(r1.text, 'done');
  // 2. the API never answers: stopped by the watchdog with a plain reason (about 6 s here)
  m = await start(() => 'HANG'); process.env.AMO_AGENT_BASE_URL = m.url; const t0 = Date.now();
  const e2 = await go('Wren').then(() => null, e => e); m.srv.close();
  assert.ok(e2 && /no answer from Claude/.test(e2.message), String(e2 && e2.message)); assert.ok(Date.now() - t0 < 60000);
  // 3. the key refused: stops straight away and says so
  m = await start(() => ({ status: 401 })); process.env.AMO_AGENT_BASE_URL = m.url;
  const e3 = await go('Dex').then(() => null, e => e); m.srv.close();
  assert.ok(e3 && /key|401|auth/i.test(e3.message), String(e3 && e3.message));
  // 4. three at once: two work, the third waits its turn
  stages.length = 0; let inFlight = 0, most = 0;
  m = await start((body, i) => { return [{ type: 'text', text: 'ok' }]; }); process.env.AMO_AGENT_BASE_URL = m.url;
  const rs = await Promise.all(['A', 'B', 'C'].map(go)); m.srv.close();
  assert.ok(rs.every(r => r.text === 'ok')); assert.ok(stages.some(t => /waiting for \d other agent/.test(t)), 'the third waited: ' + stages.join(' | '));
  console.log('agentwatch-test OK');
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
