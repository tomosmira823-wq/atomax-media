// House checks on what Wren and Lex make, as a plain list: things left unfinished (TBC, [placeholders], XX), empty sections,
// repeated paragraphs; in workbooks empty columns, duplicate numbers, rows of different lengths, TBC where a value belongs.
'use strict';

async function checkDocx(buf) {
  const DT = require('./datatable'), text = await DT.docxText(buf), out = [];
  const paras = text.split(/\n+/).map(s => s.trim()).filter(Boolean);
  const tbc = paras.filter(p => /\bTBC\b|\bTBA\b/i.test(p));
  if (tbc.length) out.push(`${tbc.length} place${tbc.length > 1 ? 's' : ''} still say TBC/TBA, e.g. "${tbc[0].slice(0, 80)}" (fill it from the job's files, or ask Tom)`);
  const ph = paras.filter(p => /\[[^\]]{1,60}\]|\bXX+\b|lorem ipsum|insert (here|text)|<[^>]{1,40}>/i.test(p));
  if (ph.length) out.push(`${ph.length} placeholder${ph.length > 1 ? 's' : ''} left in, e.g. "${ph[0].slice(0, 80)}"`);
  const seen = new Map(); for (const p of paras) if (p.length > 60) seen.set(p, (seen.get(p) || 0) + 1);
  const dup = [...seen].filter(([, n]) => n > 1); if (dup.length) out.push(`${dup.length} paragraph${dup.length > 1 ? 's are' : ' is'} repeated word for word, e.g. "${dup[0][0].slice(0, 80)}"`);
  // a numbered heading straight after another numbered heading at the same level: an empty section
  for (let i = 0; i + 1 < paras.length; i++) { const a = paras[i].match(/^(\d+(?:\.\d+)*)\s+\S/), b = paras[i + 1].match(/^(\d+(?:\.\d+)*)\s+\S/); if (a && b && a[1].split('.').length >= b[1].split('.').length && paras[i].length < 90) { out.push(`section "${paras[i].slice(0, 60)}" has nothing in it`); } }
  const dbl = (text.match(/[^\s]  +[^\s]/g) || []).length; if (dbl > 3) out.push(`${dbl} double spaces in the text`);
  return out.slice(0, 30);
}

function checkWorkbook(spec) {
  const out = [];
  for (const sh of (spec && spec.sheets) || []) {
    const name = sh.name || 'Sheet', cols = (sh.columns || []).map(c => String(c.header || '')), rows = (sh.rows || []).filter(r => Array.isArray(r));
    if (!rows.length) { out.push(`${name}: no rows`); continue; }
    const len = cols.length || Math.max(...rows.map(r => r.length));
    const odd = rows.filter(r => r.length > len); if (odd.length) out.push(`${name}: ${odd.length} row${odd.length > 1 ? 's have' : ' has'} more cells than there are columns`);
    cols.forEach((h, c) => {
      const vals = rows.map(r => r[c]), filled = vals.filter(v => v != null && String(v).trim() !== '');
      if (!filled.length) out.push(`${name}: column "${h}" is empty`);
      else if (filled.length >= rows.length * 0.7 && filled.length < rows.length) out.push(`${name}: column "${h}" is blank in ${rows.length - filled.length} row${rows.length - filled.length > 1 ? 's' : ''} (first: row ${vals.findIndex(v => v == null || String(v).trim() === '') + 2})`);
      const tbc = filled.filter(v => /^\s*(TBC|TBA|\?)\s*$/i.test(String(v))).length; if (tbc) out.push(`${name}: column "${h}" says TBC in ${tbc} row${tbc > 1 ? 's' : ''}`);
    });
    const key = cols.findIndex(h => /\b(no\.?|number|ref|tag|id)\b/i.test(h)), k = key >= 0 ? key : 0, cnt = new Map();
    for (const r of rows) { const v = String(r[k] == null ? '' : r[k]).trim(); if (v) cnt.set(v, (cnt.get(v) || 0) + 1); }
    const dup = [...cnt].filter(([, n]) => n > 1); if (dup.length) out.push(`${name}: ${dup.length} duplicate${dup.length > 1 ? 's' : ''} in "${cols[k] || 'first column'}": ${dup.slice(0, 8).map(([v]) => v).join(', ')}`);
  }
  return out.slice(0, 30);
}

module.exports = { checkDocx, checkWorkbook };
