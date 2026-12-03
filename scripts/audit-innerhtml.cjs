#!/usr/bin/env node
/**
 * Prüfskript (nur lesend): listet innerHTML-/insertAdjacentHTML-Zuweisungen mit `${...}`-Einsatz,
 * dessen Ausdruck nicht erkennbar abgesichert ist (escapeHtml/esc/sanitize/tr/Zahl/Konstante).
 * Heuristik: Treffer sind PRÜFKANDIDATEN, keine bewiesenen Schwachstellen.
 * Aufruf: node scripts/audit-innerhtml.cjs [--json]
 */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const files = fs.readdirSync(root).filter(f => /^(app-.*|state|storage|sync-engine|collab-engine|helper-.*|utils|audio-player|crypto-sync)\.js$/.test(f));

const SAFE = /^(?:\(?\s*)?(?:escapeHtml|esc|escHtml|sanitizeUrl|sanitize\w*|tr|t|escapeAttr|encodeURIComponent|Number|parseInt|parseFloat|Math\.\w+|String\(Number)\b/;
const SAFE_SIMPLE = /^(?:[A-Z_][A-Z0-9_]*|\d+|i|idx|index|n|count|pct|percent|\w*(?:Count|Index|Idx|Id|Num|Pct|Percent|Size|Width|Height|Total|Length|Minutes|Seconds)|[\w.]+\.length|[\w.]+\.(?:toFixed|toString)\([^)]*\)|[\w.]+\s*[*+\-/%]\s*[\w.]+)$/;

const DATA = /\b(title|name|text|note|notes|label|desc|description|content|message|msg|comment|url|link|href|src|query|author|user|email|body|subject|placeholder|task|item|entry|topic|room)\w*\b/i;

function exprs(line) {
  const out = [];
  let i = 0;
  while ((i = line.indexOf('${', i)) !== -1) {
    let depth = 1, j = i + 2;
    while (j < line.length && depth > 0) {
      if (line[j] === '{') depth++;
      else if (line[j] === '}') depth--;
      j++;
    }
    out.push(line.slice(i + 2, j - 1).trim());
    i = j;
  }
  return out;
}

const findings = [];
let sinks = 0;
for (const f of files) {
  const lines = fs.readFileSync(path.join(root, f), 'utf8').split('\n');
  // Ein Sink umfasst die Zuweisungszeile bis zum Ende des Template-Literals (max. 80 Zeilen).
  for (let n = 0; n < lines.length; n++) {
    if (!/\.innerHTML\s*[+]?=|insertAdjacentHTML\(/.test(lines[n])) continue;
    sinks++;
    let ticks = 0, end = n;
    for (let k = n; k < Math.min(lines.length, n + 80); k++) {
      ticks += (lines[k].match(/`/g) || []).length;
      end = k;
      if (ticks >= 2 && ticks % 2 === 0) break;
    }
    const block = lines.slice(n, end + 1);
    block.forEach((l, off) => {
      for (const e of exprs(l)) {
        if (!e || SAFE.test(e) || SAFE_SIMPLE.test(e)) continue;
        if (/^['"`][^'"`]*['"`]$/.test(e)) continue;
        if (/^(?:safe\w*|T\.\w+|\w*Html|\w*HTML|iconHTML|contentHtml|tabContentHtml)$/.test(e)) continue; // bereits aufbereitet (separat prüfen)
        if (!DATA.test(e)) continue; // nur Ausdrücke mit nutzernah klingenden Namen
        if (/^[^?]*\?[^:]*:/.test(e) && !/\b(name|title|text|label|note|desc|msg|message|value|input|user|content)\b/i.test(e)) continue;
        if (!findings.some(z => z.file === f && z.line === n + 1 + off && z.expr === e.slice(0, 90))) findings.push({ file: f, line: n + 1 + off, expr: e.slice(0, 90) });
      }
    });
  }
}

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ sinks, candidates: findings.length, findings }, null, 2));
} else {
  console.log(`Sinks: ${sinks}, Prüfkandidaten: ${findings.length}`);
  for (const x of findings) console.log(`${x.file}:${x.line}  \${${x.expr}}`);
}
