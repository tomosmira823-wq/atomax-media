// node test/bcd-test.js — BCD layouts never have cables that overlap or cross, big JBs and many sheets included.
'use strict';
const assert = require('assert'), m = require('../src/dxfmaker');
for (const n of [1, 3, 7, 10, 15, 30]) {
  const cables = [{ no: 'RIO1/C001', from: 'RIO1', to: 'JB1' }, { no: 'RIO1/C002', from: 'RIO1', to: 'JB1' }];
  for (let i = 0; i < n; i++) cables.push({ no: 'JB1/C1' + i, from: 'JB1', to: 'DEV' + i });
  for (let i = 0; i < 4; i++) cables.push({ no: 'RIO1/C2' + i, from: 'RIO1', to: 'PX' + i });
  cables.push({ no: 'RIO1/C017', from: 'RIO1', to: 'X03-MCC' });
  const sheets = m.layoutBcd({ kind: 'bcd', nodes: [{ tag: 'RIO1', type: 'rio' }, { tag: 'JB1', type: 'jb' }, { tag: 'X03-MCC', type: 'mcc' }], cables });
  for (const s of sheets) assert.deepStrictEqual(m.cableClashes(s.prims), [], `${n} devices`);
  assert.strictEqual(new Set(sheets.flatMap(s => s.cables)).size, cables.length, 'every cable drawn once');
}
assert.ok(m.cableClashes([{ t: 'pline', layer: 'BCD-CABLE', pts: [[0, 0], [10, 0], [10, -10]] }, { t: 'line', layer: 'BCD-CABLE', x1: 5, y1: 5, x2: 5, y2: -5 }]).length === 1);
console.log('bcd ok: no overlapping or crossing cables');
// the Atomax panel BCD (going down): a sheet per panel when one sheet would need A1/A0 (Tom, Dec 2026); the one-sheet layout still every cable once, no crossings
{
  const fs = require('fs'), path = require('path');
  const spec = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'hollins-bcd.json'), 'utf8'));
  { const split = m.layoutBcd(JSON.parse(JSON.stringify(spec)), { border: 'atomax' }); assert.ok(split.length > 1 && split.every(x => ['A3', 'A2', 'A1'].includes(x.page)), 'too big for A2 on one sheet: a sheet per panel on smaller borders, not one A0: ' + split.map(x => x.page)); }   // Tom, Dec 2026
  spec.oneSheet = true;   // the whole site on one sheet when asked: still every cable once, no crossings
  const sheets = m.layoutBcd(spec, { border: 'atomax' });
  assert.strictEqual(sheets.length, 1, 'one sheet'); assert.strictEqual(new Set(sheets[0].cables).size, sheets[0].cables.length, 'each cable drawn once');
  const onSheets = new Set(sheets.flatMap(s => s.cables));
  for (const c of spec.cables) assert.ok(onSheets.has(c.no), 'cable on a sheet: ' + c.no);
  for (const s of sheets) assert.deepStrictEqual(m.cableClashes(s.prims), [], 'panel sheet clashes');
  console.log(`panel bcd ok: ${sheets.length} sheets, all ${spec.cables.length} cables, no crossings`);
  // the client's asks: type and length on every cable, an area box per location, by-others items outside the scope box
  const texts = sheets.flatMap(s => m.flatPrims(s.prims)).filter(p => p.t === 'text').map(p => String(p.text));
  assert.ok(texts.includes('XLPE/SWA/LSZH EMC - 55m'), 'C-012 type and length');
  for (const c of spec.cables) assert.ok(texts.some(t => t.endsWith(' - ' + c.length + 'm') || t === c.length + 'm'), 'length on ' + c.no);
  for (const l of ['HV ROOM', 'TRANSFORMER COMPOUND', 'GENERATOR ENCLOSURE', 'LV SWITCHROOM', 'PUMP HALL', 'WET WELL', 'VALVE CHAMBER']) assert.ok(texts.includes(l), 'area named: ' + l);
  assert.deepStrictEqual(spec._warnings || [], [], 'no layout warnings');
  const s1 = m.flatPrims(sheets[0].prims), scope = m.primsBounds(s1.filter(p => p.layer === 'BCD-SCOPE'));
  const rmu = s1.find(p => p.t === 'mtext' && /RMU-01/.test(p.text)); assert.ok(rmu && rmu.y > scope.y1, 'RMU-01 outside the scope box');
  // notes: our working never reaches the client
  const cn = m.clientNotes({ notes: ['APPROVED X021126 MASTER DEVICE LIST (25 DEVICES, 32 CABLES).', 'TQ-03: CONFIRM GLAND SIZE', 'DRAWING NUMBER, REVISION AND DRAWN BY ARE TBC.', 'NO SEPARATE TAGS ARE GIVEN FOR THE ISOLATORS SO THEY ARE SHOWN ON THE MOTOR LINE.', 'ALL LV CABLES ARE COPPER.'] });
  assert.deepStrictEqual(cn.notes, ['ALL LV CABLES ARE COPPER.']); assert.strictEqual(cn.moved.length, 4);
  // pairs are written PR, never P (Tom, X021126 C-025), and the abbreviations note matches
  { const sp = JSON.parse(JSON.stringify(spec)); sp.cables.find(c => c.no === 'C-025').cores = '2P'; sp.cables.find(c => c.no === 'C-023').cores = '2 pair';
    const tx = m.layoutBcd(sp, { border: 'atomax' }).flatMap(s => s.prims).filter(p => p.t === 'text').map(p => p.text);
    assert.strictEqual(tx.filter(t => /^2PR 1\.0mm²$/.test(t)).length, 2, 'pairs as 2PR'); assert.ok(!tx.some(t => /^\d+P /.test(t)), 'no 2P');
    assert.deepStrictEqual(m.clientNotes({ notes: ['OS - OVERALL SCREENED. P - PAIR.'] }).notes, [], 'no abbreviations note on Atomax drawings'); }
  // an abbreviations note: one per line under a heading, never split at its dash
  assert.deepStrictEqual(m.noteLines('VSD - VARIABLE SPEED DRIVE. LIS - LOCAL ISOLATOR SWITCH. PR - PAIR.', 70), ['ABBREVIATIONS:', 'VSD - VARIABLE SPEED DRIVE', 'LIS - LOCAL ISOLATOR SWITCH', 'PR - PAIR']);
  assert.deepStrictEqual(m.noteLines('ALL CABLES ARE COPPER.', 70), ['ALL CABLES ARE COPPER.']);
  // the key only lists abbreviations written on the drawing (Tom: VSD was in the key but nowhere on X021126)
  { const used = new Set(['LIS', 'P01', '2PR', 'DOL']);
    assert.deepStrictEqual(m.noteLines('VSD - VARIABLE SPEED DRIVE. DOL - DIRECT ON LINE. LIS - LOCAL ISOLATOR SWITCH. PR - PAIR.', 70, used), ['ABBREVIATIONS:', 'DOL - DIRECT ON LINE', 'LIS - LOCAL ISOLATOR SWITCH', 'PR - PAIR']);
    assert.deepStrictEqual(m.noteLines('VSD - VARIABLE SPEED DRIVE. MCB - MINIATURE CIRCUIT BREAKER.', 70, used), []); }
  // Dex's comma list of abbreviations (X021126 run 3) laid out one per line, only what is on the drawing
  assert.deepStrictEqual(m.noteLines('ABBREVIATIONS: PR - PAIR, C - CORE, VSD - VARIABLE SPEED DRIVE, XLPE - CROSS-LINKED POLYETHYLENE.', 70, new Set(['2PR', '4C', 'XLPE'])), ['ABBREVIATIONS:', 'PR - PAIR', 'C - CORE', 'XLPE - CROSS-LINKED POLYETHYLENE']);
  // a long type (with voltage) splits over two lines so the drops stay short
  { const sp = JSON.parse(JSON.stringify(spec)); sp.cables.forEach(c => { if (/EMC/.test(c.type)) c.type = 'XLPE/SWA/LSZH EMC SCREENED 600/1000V'; });
    const tx = m.layoutBcd(sp, { border: 'atomax' }).flatMap(s => s.prims).filter(p => p.t === 'text').map(p => p.text);
    assert.ok(tx.includes('XLPE/SWA/LSZH EMC SCREENED') && tx.includes('600/1000V - 55m'), 'long type split'); }
  // Tom's third X021126 run (types with voltages, Dex's long descriptions, 14 notes): every sheet on A1, nothing reported
  { const one = { ...JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'hollins-bcd-run3.json'), 'utf8')), oneSheet: true }, o = m.layoutBcd(one, { border: 'atomax' });
    assert.strictEqual(o.length, 1, 'run 3 on one sheet'); assert.deepStrictEqual(one._warnings || [], [], 'run 3 one sheet no warnings');
    const ot = o[0].prims.filter(p => p.t === 'mtext').map(p => p.text.replace(/\n/g, ' '));
    assert.ok(ot.some(t => /TO FT-01 OUTLET FLOW METER/.test(t) && /SHOWN UNDER DB-03/.test(t)), 'a device fed from two places hangs under its power supply (DB-03); the signal pair from MCC-01 ends at a pointer to it');
    assert.ok(!o[0].prims.some(p => p.t === 'circle' && p.layer === 'BCD-BLOCK' && Math.abs(p.r - 12.5) < 1e-6 && o[0].prims.some(q => q.t === 'mtext' && q.text === 'MCC-01' && Math.hypot(q.x - p.x, q.y - p.y) < 1)), 'MCC-01 is a board, not a motor');
    // with spec.layout "per-panel" (a job too big for A0) it splits one sheet per panel
    const sp = { ...JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'hollins-bcd-run3.json'), 'utf8')), layout: 'per-panel' }, sh = m.layoutBcd(sp, { border: 'atomax' });
    assert.ok(sh.length === 3 && sh.every(s => s.page !== 'A0'), 'per panel: 3 sheets, none on A0');
    // a cable on two sheets is labelled in full once; the other sheet says SEE SHEET n (check report 062)
    const see = sh.map(s => s.prims.filter(p => p.t === 'text' && p.rot && /^SEE SHEET \d$/.test(p.text)).map(p => p.text));
    assert.deepStrictEqual(see, [['SEE SHEET 3'], ['SEE SHEET 1', 'SEE SHEET 1', 'SEE SHEET 3'], ['SEE SHEET 1']], 'one full label per cable');
    // units written normally (check report 108)
    const all = sh.flatMap(s => s.prims).filter(p => p.t === 'text' || p.t === 'mtext').map(p => p.text).join(' ');
    assert.ok(!/\d(KV|KVA|KW|MM²)\b/.test(all) && /1000kVA/.test(all) && /mm²/.test(all), 'kV / kVA / mm² written normally'); assert.deepStrictEqual(sp._warnings || [], [], 'run 3 no warnings');
    const title = sh[0].prims.filter(p => p.t === 'text').map(p => p.text); assert.ok(title.includes('MSB-01 MAIN LV SWITCHBOARD'), 'short panel name in the title'); }
  console.log('panel bcd one sheet ok, per-panel split ok');
  // Tom 13:36: Dex ran the abbreviations together with no separators; and one used only in another note (ICP) stays in the key
  { const t = 'ABBREVIATIONS: DNO - DISTRIBUTION NETWORK OPERATOR ICP - INDEPENDENT CONNECTION PROVIDER LV - LOW VOLTAGE C - CORE PR - PAIR';
    assert.deepStrictEqual(m.noteLines(t, 70), ['ABBREVIATIONS:', 'DNO - DISTRIBUTION NETWORK OPERATOR', 'ICP - INDEPENDENT CONNECTION PROVIDER', 'LV - LOW VOLTAGE', 'C - CORE', 'PR - PAIR']);
    assert.deepStrictEqual(m.noteLines('C-001 AND RMU-01 ARE DNO - SHOWN FOR REFERENCE ONLY.', 70), ['C-001 AND RMU-01 ARE DNO - SHOWN FOR', 'REFERENCE ONLY.']);
    const sp = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'hollins-bcd-run3.json'), 'utf8')); sp.notes = ['RMU-01 AND C-001 ARE DNO/ICP SCOPE.', t + ' MCB - MINIATURE CIRCUIT BREAKER'];
    const tx = m.layoutBcd(sp, { border: 'atomax' })[0].prims.filter(p => p.t === 'text').map(p => p.text);
    assert.ok(!tx.includes('ABBREVIATIONS:') && !tx.some(t => / - (DISTRIBUTION NETWORK OPERATOR|PAIR)$/.test(t)) && tx.includes('RMU-01 AND C-001 ARE DNO/ICP SCOPE.'), 'Tom 13:41: no abbreviations note at all, other notes kept'); }
  // markup R2: the schedule is the source (C-001 had lost "11kV" from its type), locations from the equipment list; Dyn11 keeps its case
  { const sp = { cables: [{ no: 'C-001', type: 'XLPE/SWA/PVC 6.35/11kV', cores: '3C', size: '95mm²', length: '18' }, { no: 'C-023', type: 'Instrument PVC/SWA/LSZH OS 300/500V', cores: '2PR', size: '1.0', length: '48' }], nodes: [{ tag: 'LIS-P02' }] };
    const wb = [{ sheet: 'Cable Schedule', rows: [{ c: ['CABLE SCHEDULE'] }, { c: ['Cable No', 'From Tag', 'To Tag', 'Cable Type', 'No. of Cores', 'CSA (mm²)', 'Voltage', 'Length (m)'] }, { c: ['C-001', 'RMU-01', 'TX01', 'XLPE/SWA/PVC 11kV', '3', '95', '6.35/11kV', '18'] }, { c: ['C-023', 'MCC-01', 'LT-01', 'Instrument PVC/SWA/LSZH OS', '2 pair', '1.0', '300/500V', '48'] }] },
      { sheet: 'Equipment List', rows: [{ c: ['Tag', 'Description', 'Location'] }, { c: ['LIS-P01, LIS-P02', 'Local Isolators', 'Pump Hall'] }] }];
    assert.deepStrictEqual(m.fromSchedule(sp, wb), ['C-001 type: XLPE/SWA/PVC 6.35/11kV -> XLPE/SWA/PVC 11kV, 6.35/11kV', 'LIS-P02 location: (none) -> Pump Hall']); }
  { const o = m.layoutBcd(JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'hollins-bcd-run3.json'), 'utf8')), { border: 'atomax' });
    const tx = o[0].prims.filter(p => p.t === 'mtext').map(p => p.text).join(' '); assert.ok(/Dyn11/.test(tx) && !/DYN11/.test(tx), 'Dyn11 keeps its case'); }
  // markup R2: making P01 again archives the old P01 as SUPERSEDED, never two P01s side by side
  { const os = require('os'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'sup-')); fs.writeFileSync(path.join(d, 'X1-01-71-0001_P01.dxf'), 'old'); fs.writeFileSync(path.join(d, 'X1-01-71-0001_P01.pdf'), 'old');
    const sp = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'hollins-bcd.json'), 'utf8')); sp.revision = 'P01';
    m.make(sp, d, 'X1-01-71-0001_P01', { exact: true, archivePrefix: 'X1-01-71-0001' });
    const arch = fs.readdirSync(path.join(d, 'Archive')); assert.ok(arch.length >= 2 && arch.every(f => /_P01_SUPERSEDED_\d{8}-\d{6}\./.test(f)), 'old P01 superseded: ' + arch.join(', ')); }
  // check report X021126: no TQ pointers in labels, our workbook reading never a note (117, 118, 120)
  assert.strictEqual(m.cleanLabel('VSD 90kW\nRATING TBC (SEE TQ)'), 'VSD 90kW\nRATING TBC');
  assert.deepStrictEqual(m.clientNotes({ notes: ['CABLE SCHEDULE NOTES R39 TO R41 ARE TRUNCATED IN THE WORKBOOK.', 'DNO/ICP DETAILS AWAITED (RFI-001 / RFI-005).', 'HOLD: UPS-01 OUTPUT MCB POLES NOT GIVEN.'] }).notes, ['HOLD: UPS-01 OUTPUT MCB POLES NOT GIVEN.']);
  console.log('panel bcd client asks ok: lengths, areas, scope, client notes');
}
// Northwich (X071126): one box per room. The DNO cut-out (by others, in our switchroom) is named not boxed; TEL-01, fed by the UPS (power)
// and the MCC (signals), hangs under the UPS inside the switchroom with the MCC cable ending at a pointer; the JB's instruments join the
// pump hall; a cable still numbered TBC is clouded HOLD; the house notes are on the sheet in order
{
  const fs = require('fs'), path = require('path');
  const spec = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'northwich-bcd.json'), 'utf8'));
  { const d = m.layoutBcd(JSON.parse(JSON.stringify(spec)), { border: 'atomax' }); assert.ok(d.every(x => ['A3', 'A2', 'A1'].includes(x.page)), 'northwich: no A0 page: ' + d.map(x => x.page)); }
  spec.oneSheet = true; const sheets = m.layoutBcd(spec, { border: 'atomax' }); assert.strictEqual(sheets.length, 1, 'northwich on one sheet');
  const texts = m.flatPrims(sheets[0].prims).filter(p => p.t === 'text' || p.t === 'mtext').map(p => String(p.text).replace(/\n/g, ' '));
  const count = (s) => texts.filter(t => t === s).length;
  assert.strictEqual(count('LV SWITCHROOM'), 1, 'one LV switchroom box, got ' + count('LV SWITCHROOM'));
  assert.strictEqual(count('CHLORINE STORE'), 1); assert.strictEqual(count('OFFICE'), 1); assert.strictEqual(count('TREATED WATER RESERVOIR'), 1);
  assert.ok(count('PUMP HALL') <= 2, 'pump hall: the main box and at most the earth bar fed from the MET');
  assert.ok(texts.some(t => /TO TEL-01/.test(t) && /SHOWN UNDER UPS-01/.test(t)), 'TEL-01 hangs under its power supply, the MCC signal cable points to it');
  assert.ok(sheets[0].prims.some(p => p.layer === 'BCD-HOLD' && p.t === 'mtext' && p.text === 'HOLD'), 'the TBC cable is flagged HOLD');
  assert.ok(/^ALL CABLES TO BE INSTALLED IN ACCORDANCE WITH BS 7671/.test(spec.notes[1]) && /GLANDED AND EARTHED/.test(spec.notes[7]), 'house notes in order'); assert.ok(!spec.notes.some(n => /60079|ATEX/.test(n)), 'no hazardous-area notes on a site without hazardous areas');
  { const hz = JSON.parse(JSON.stringify(spec)); hz.notes = []; hz.nodes = [...hz.nodes, { tag: 'JB-EX1', label: 'EX JB (ZONE 1)' }]; m.layoutBcd(hz, { border: 'atomax' }); assert.ok(hz.notes.some(n => /60079/.test(n)) && hz.notes.some(n => /ATEX/.test(n)), 'hazardous-area notes on a site with a Zone 1 area'); }
  assert.deepStrictEqual(m.cableClashes(sheets[0].prims), [], 'northwich no cable clashes');
  console.log('northwich bcd ok: one box per room, TEL-01 under the UPS, HOLD flagged, house notes');
}
// archiving: when a numbered drawing is written, every earlier copy of it goes to Archive, whatever it was called (the drafts made before
// it had a number too); other drawings in the folder are left alone
{
  const fs = require('fs'), path = require('path'), os = require('os');
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'arch-'));
  for (const f of ['X071126_BCD_DRAFT.dxf', 'X071126_BCD_DRAFT.pdf', 'X071126_BCD_DRAFT.spec.json', 'X071126_BCD_DRAFT_2.dxf', 'X071126-01-71-0001_P01.dxf', 'X071126-01-71-0002_P01.dxf', 'X071126_SLD_DRAFT.dxf']) fs.writeFileSync(path.join(d, f), 'x');
  m.archiveOld(d, ['X071126-01-71-0001', 'X071126_BCD', 'BCD'], 'P01');
  assert.deepStrictEqual(fs.readdirSync(d).sort(), ['Archive', 'X071126-01-71-0002_P01.dxf', 'X071126_SLD_DRAFT.dxf'], 'drafts and the old P01 archived, other drawings left');
  assert.strictEqual(fs.readdirSync(path.join(d, 'Archive')).length, 5);
  console.log('archive ok: drafts and superseded copies moved, other drawings left');
}
// National Grid BCD (X021226): energised fills are the template's DOTS hatch (readable text on top, not a solid block), a big board's
// outgoing cables go over 2-4 smaller sheets rather than one A0, and the PDF has the drawing on it
{
  const fs = require('fs'), path = require('path'), assert = require('assert'), m = require('../src/dxfmaker'), os = require('os'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'ngbcd-'));
  const ways = Array.from({ length: 14 }, (_, i) => ({ no: `C${String(i + 1).padStart(3, '0')}`, from: 'LVAC-01', to: `DB-${String(i + 1).padStart(2, '0')}`, type: 'XLPE/SWA/LSZH', cores: '4', size: '16', length: '30' }));
  const sp = { kind: 'bcd', style: 'ng', title: 'LVAC BLOCK CABLE DIAGRAM\nHARTLEY MOOR 132kV', drawingNumber: 'X021226-01-71-0001', revision: 'P01', people: { drawn: 'DM', checked: 'TM', approved: 'TM' },
    nodes: [{ tag: 'ST1', label: 'STATION TRANSFORMER ST1', energised: true }, { tag: 'LVAC-01', label: 'NEW LVAC BOARD', energised: true }, ...ways.map(w => ({ tag: w.to, label: 'DISTRIBUTION BOARD ' + w.to }))],
    cables: [{ no: 'C000', from: 'ST1', to: 'LVAC-01', type: 'XLPE/SWA/LSZH', cores: '4', size: '240', length: '25' }, ...ways] };
  const r = m.make(sp, d, 'X021226-01-71-0001_P01', { exact: true, archivePrefix: 'X021226-01-71-0001', border: 'ng' });
  const f0 = r.files[0]; assert.ok(f0.sheets >= 2 && f0.pages.length === f0.sheets, '14 outgoing ways go over more than one sheet: ' + f0.sheets);
  assert.ok(['A3', 'A2', 'A1'].includes(f0.page), 'a smaller border, not A0: ' + f0.page);
  const dxf = fs.readFileSync(r.path, 'utf8');
  assert.ok(/\nDOTS\r?\n/.test(dxf), 'energised fills are the DOTS hatch');
  (async () => { const pdfs = await require('../src/pdfout').writePdfs(r); const pdf = (pdfs || [])[0] || r.path.replace(/\.dxf$/, '.pdf'); assert.ok(fs.existsSync(pdf), 'a PDF');
    const info = require('child_process').execFileSync('pdfinfo', [pdf]).toString(), n = +(info.match(/Pages:\s+(\d+)/) || [])[1]; assert.strictEqual(n, f0.sheets, 'a page per sheet');
    const txt = require('child_process').execFileSync('pdftotext', [pdf, '-']).toString(); assert.ok(/DB-14/.test(txt) && /CONTINUED/.test(txt), 'the drawing is on the pages: ' + txt.slice(0, 200));
    console.log('national grid bcd pdf ok:', n, 'pages'); })().catch(e => { console.error(e); process.exit(1); });
  console.log('national grid bcd ok:', f0.sheets, 'sheets on', f0.border, ', DOTS fills');
}
