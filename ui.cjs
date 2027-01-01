const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('node:fs'),
  assert = require('node:assert/strict');
process.chdir(__dirname);
const log = new VirtualConsole(),
  error = [],
  files = [];
log.on('jsdomError', (e) => error.push(e.message));
const dom = new JSDOM(fs.readFileSync('index.html', 'utf8'), {
  runScripts: 'dangerously',
  virtualConsole: log,
  beforeParse(w) {
    w.structuredClone = structuredClone;
    w.HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    w.HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    w.URL.createObjectURL = (b) => {
      files.push(b);
      return 'blob:example';
    };
    w.HTMLAnchorElement.prototype.click = function () {};
  },
});
const w = dom.window,
  d = w.document,
  $ = (id) => d.getElementById(id);
let n = 0;
function ok(b, t) {
  assert(b, t);
  n++;
}
function click(act) {
  let el = d.querySelector('[data-do="' + act + '"]');
  ok(el, act);
  el.click();
}
function show(a) {
  return $(a).textContent;
}
function change(input, v) {
  input.value = v;
  input.dispatchEvent(new w.Event('change', { bubbles: true }));
}
function load(s) {
  click('data');
  $('json').value = JSON.stringify(s);
  $('apply').click();
}
ok(!error.length, error.join());
ok(show('report').length > 20);
ok(!/NaN|undefined|Infinity/.test(show('workspace')));
for (let i = 0; i < 4; i++) {
  click('ask:' + i);
  ok(show('answer').length > 4);
  console.log(show('answer').slice(0, 45));
}
for (let a of ['csv', 'snapshot', 'evidence']) click(a);
ok(files.length === 3 && files.every((b) => b.size > 80));
click('help');
ok($('modal').open);
$('close').click();
click('data');
let data = JSON.parse($('json').value);
fs.writeFileSync('example-input.json', JSON.stringify(data, null, 2) + '\n');
$('json').value = '{}';
$('apply').click();
ok(show('issue').length && $('modal').open);
$('close').click();
if (data.routes) {
  click('rR5');
  ok(show('report').includes('不足'));
  click('s0');
  click('rR1');
  ok(show('report').includes('反馈频次'));
  $('fdays').value = 0;
  click('adjust');
  ok(show('error').length);
  $('fdays').value = 6;
  click('adjust');
  ok(show('report').includes('6 天'));
  data.routes[0].area = '<img src=x onerror=alert(1)>'.slice(0, 23);
  load(data);
  ok(!d.querySelector('img'));
} else if (data.works) {
  ok(show('report').includes('71,955'));
  click('m0');
  ok(show('report').includes('59,775'));
  change(d.querySelector('[data-key=budget]'), 0);
  ok(show('report').includes('无投入'));
  $('parea').value = '';
  click('profile');
  ok(show('report').includes('补齐'));
  $('parea').value = '890';
  click('profile');
  ok(show('report').includes('890'));
  $('w0cost').value = 0;
  click('quotes');
  ok(show('error').length);
  $('w0cost').value = 100;
  click('quotes');
  ok(!show('error'));
} else {
  click('geo');
  ok(show('error').length && files.length === 3);
  click('dD04');
  ok(show('report').includes('冲突'));
  click('dD03');
  ok(!$('site').value);
  $('site').value = 'P04';
  $('memo').value = '工单复核';
  click('approve');
  ok(show('report').includes('工单复核'));
  click('geo');
  ok(files.length === 4);
  click('undo');
  ok(!show('report').includes('工单复核'));
  click('add');
  $('draft').value = 'P02 计划补植 31 <img src=x>';
  $('read').click();
  ok(show('report').includes('31 株') && !d.querySelector('img'));
}
click('reset');
click('confirm');
ok(show('type').includes('合成'));
let first = d.querySelector('#workspace input:not([data-key])');
first.dispatchEvent(new w.Event('input', { bubbles: true }));
ok(!$('dirty').hidden && d.querySelector('[data-do="csv"]').disabled);
click('discard');
ok($('dirty').hidden && !d.querySelector('[data-do="csv"]').disabled);
click('data');
ok(
  JSON.stringify(JSON.parse($('json').value)) ===
    JSON.stringify(JSON.parse(fs.readFileSync('example-input.json'))),
);
$('close').click();
ok(!error.length, error.join());
console.log('UI checks:', n);
w.close();
