'use strict';
const $ = (id) => document.getElementById(id);
const E = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[k],
  );
const fmt = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 1 });
function check(ok, msg) {
  if (!ok) throw Error(msg);
}
function num(n, a, b, tag, integer = false) {
  check(
    Number.isFinite(n) && n >= a && n <= b && (!integer || Number.isInteger(n)),
    tag + ' 应在 ' + a + ' 到 ' + b + ' 之间' + (integer ? '，且为整数' : ''),
  );
}
function label(s, n, tag) {
  check(typeof s === 'string' && s.trim() && s.length <= n, tag + ' 需要 1 到 ' + n + ' 个字符');
}
function unique(a, k = 'id') {
  let seen = new Set();
  for (let o of a) {
    check(
      o && typeof o[k] === 'string' && /^[A-Z][A-Z0-9_-]{0,12}$/.test(o[k]) && !seen.has(o[k]),
      '编号须为大写字母开头，1–13 位大写字母、数字、横杠或下划线，且不重复',
    );
    seen.add(o[k]);
  }
}
const sum = (a) => a.reduce((x, y) => x + y, 0);
function rng(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
// Character n-gram retrieval for short prompts. Reject low overlaps.
function features(txt) {
  let out = {};
  for (let word of txt
    .toLowerCase()
    .normalize('NFKC')
    .match(/[\p{L}\p{N}]+/gu) || []) {
    if (word.length > 1) out[word] = 2;
    for (let n of [2, 3]) for (let i = 0; i + n <= word.length; i++) out[word.slice(i, i + n)] = 1;
  }
  return Object.entries(out);
}
function match(q, groups) {
  const u = features(q),
    dot = (a, b) => sum(a.map(([k, v]) => v * (b.get(k) || 0))),
    norm = (a) => Math.sqrt(dot(a, new Map(a))) || 1;
  let scores = groups.map((g) =>
    Math.max(
      ...g.split('|').map((t) => {
        let v = features(t);
        return dot(u, new Map(v)) / norm(u) / norm(v);
      }),
    ),
  );
  return Math.max(...scores) < 0.16 ? -1 : scores.indexOf(Math.max(...scores));
}
function button(txt, act, active = false) {
  return '<button data-do="' + E(act) + '" aria-pressed="' + active + '">' + E(txt) + '</button>';
}
function options(a, key) {
  return a
    .map(
      ([id, t]) =>
        '<option value="' + E(id) + '" ' + (key === id ? 'selected' : '') + '>' + E(t) + '</option>',
    )
    .join('');
}
function metric(title, v, note) {
  return (
    '<div class="metric"><small>' +
    E(title) +
    '</small><strong>' +
    E(v) +
    '</strong><small>' +
    E(note) +
    '</small></div>'
  );
}
function table(head, rows) {
  return (
    '<div class="scroll"><table><thead><tr>' +
    head.map((h) => '<th>' + E(h) + '</th>').join('') +
    '</tr></thead><tbody>' +
    rows.map((r) => '<tr>' + r.map((c) => '<td>' + c + '</td>').join('') + '</tr>').join('') +
    '</tbody></table></div>'
  );
}
function svg(w, h, tag, body) {
  return (
    '<svg role="img" aria-label="' +
    E(tag) +
    '" viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '" style="width:100%;display:block;font-family:inherit;font-variant-numeric:tabular-nums">' +
    body +
    '</svg>'
  );
}
function csv(rows) {
  return (
    '\uFEFF' +
    rows
      .map((r) =>
        r
          .map(
            (v) =>
              '"' +
              (typeof v === 'string' && /^[\s]*[=+\-@]/.test(v) ? "'" : '') +
              String(v).replaceAll('"', '""') +
              '"',
          )
          .join(','),
      )
      .join('\r\n')
  );
}
function download(file, data, type = 'application/json') {
  let link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob([typeof data === 'string' ? data : JSON.stringify(data, null, 2)], { type }),
  );
  link.download = file;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
