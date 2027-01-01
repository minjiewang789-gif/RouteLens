let pending = '';
function changeDraft(e) {
  let el = e.target;
  if (!el.closest('#workspace') || el.dataset.key || !el.matches('input,select')) return;
  let section =
    meta.slug === 'RouteLens'
      ? 'adjust'
      : meta.slug === 'ArborLink'
        ? 'approve'
        : el.id.startsWith('w')
          ? 'quotes'
          : 'profile';
  pending = section;
  $('answer').textContent = '';
  $('dirty').hidden = false;
  for (let b of document.querySelectorAll('[data-do]'))
    b.disabled = ![pending, 'discard', 'help'].includes(b.dataset.do);
  for (let v of $('workspace').querySelectorAll('input,select'))
    v.disabled =
      !!v.dataset.key || (meta.slug === 'WattPlan' && v.id.startsWith('w') !== (section === 'quotes'));
}
document.addEventListener('input', changeDraft);
let state = structuredClone(demo),
  own = false,
  current;
function render() {
  const model = display(state);
  pending = '';
  $('dirty').hidden = true;
  for (let b of document.querySelectorAll('[data-do]')) b.disabled = false;
  current = model;
  $('workspace').innerHTML = model.html;
  $('report').textContent = model.report;
  $('type').textContent = own ? '已编辑 · 待核实' : '合成示例 · 非市政数据';
  $('answer').textContent = '';
  $('error').textContent = '';
}
function adopt(next, custom = true) {
  validate(next);
  const old = state,
    flag = own;
  try {
    state = next;
    own = custom;
    render();
  } catch (err) {
    state = old;
    own = flag;
    render();
    throw err;
  }
}
function modal(title, body) {
  $('mt').textContent = title;
  $('mc').innerHTML = body;
  if (!$('modal').open) $('modal').showModal();
}
function openData() {
  modal(
    '数据工作区',
    '<p>' +
      meta.format +
      '</p><p>仅使用已授权、去标识的数据。导入会替换当前工作区，可先保存。JSON 文件不超过 1 MB。</p><div class="actions"><input id="upload" aria-label="载入 JSON 文件" type="file" accept=".json"><button data-do="sample">下载样例</button></div><textarea id="json" spellcheck="false" aria-label="数据编辑器"></textarea><p id="issue" role="alert"></p><button class="prime" id="apply">校验并载入</button>',
  );
  $('json').value = JSON.stringify(state, null, 2);
  $('upload').onchange = async (e) => {
    try {
      let f = e.target.files[0];
      if (!f) return;
      check(f.size <= 1000000, '文件超过 1 MB');
      $('json').value = await f.text();
      $('issue').textContent = '待校验';
    } catch (err) {
      $('issue').textContent = err.message;
    }
  };
  $('apply').onclick = () => {
    try {
      check($('json').value.length <= 1000000, '数据太长');
      adopt(JSON.parse($('json').value));
      $('modal').close();
    } catch (err) {
      $('issue').textContent = '未载入。' + err.message;
    }
  };
}
function ask() {
  let q = $('question').value.trim();
  $('answer').textContent = answer(q, state, current);
  if (meta.slug === 'RouteLens' && !pending) {
    let id = $('answer').textContent.match(/^\[([A-Z0-9_-]+)-[STF]\]/)?.[1];
    if (id && state.routes.some((r) => r.id === id)) {
      let btn = document.createElement('button');
      btn.textContent = '查看 ' + id + ' 的观测记录 ↗';
      btn.onclick = () => {
        edit('sel', id);
        $('lineform')?.scrollIntoView?.({ block: 'center' });
      };
      $('answer').append(' ', btn);
    }
  }
}
function execute(action) {
  const name = meta.slug;
  if (action === 'discard') return render();
  if (action === 'help')
    return modal(
      '如何使用',
      meta.guide +
        '<hr><p>' +
        meta.format +
        '</p><p>工作只留在当前页面，刷新会重置。用「保存工作区」导出全部输入，在「数据工作区」打开恢复。打印可另存 PDF。导出的证据包供可选 GENIE.AI 命令行使用，网页本身只使用本地检索和模板。报告需经专业人员核实。</p>',
    );
  if (action === 'data') return openData();
  if (action === 'print') return window.print();
  if (action === 'reset')
    return modal(
      '恢复示例？',
      '<p>将清除当前页面上的编辑。此操作不会影响已导出的文件。</p><button data-do="confirm" class="prime">确认重置</button>',
    );
  if (action === 'confirm') {
    $('modal').close();
    return adopt(structuredClone(demo), false);
  }
  if (action === 'sample') return download(name + '-sample.json', demo);
  if (action === 'snapshot') return download(name + '-workspace.json', state);
  if (action === 'csv') return download(name + '.csv', csv(current.rows), 'text/csv;charset=utf-8');
  if (action === 'evidence')
    return download(name + '-evidence.json', {
      app: name,
      source: $('type').textContent,
      facts: current.facts,
    });
  if (action.startsWith('ask:')) {
    $('question').value = meta.queries[+action.split(':')[1]];
    return ask();
  }
  operation(action);
}
function guard(f) {
  try {
    f();
  } catch (e) {
    $('error').textContent = e.message;
    $('error').scrollIntoView?.({ block: 'center' });
  }
}
document.addEventListener('click', (e) => {
  let b = e.target.closest('[data-do]');
  if (b) guard(() => execute(b.dataset.do));
});
document.addEventListener('change', (e) => {
  if (e.target.dataset.key) guard(() => edit(e.target.dataset.key, e.target.value));
});
$('close').onclick = () => $('modal').close();
$('chat').onsubmit = (e) => {
  e.preventDefault();
  guard(ask);
};
$('mark').innerHTML = meta.mark;
for (let id of ['brand', 'place', 'name', 'foot', 'kicker']) $(id).textContent = meta[id];
$('suggest').innerHTML = meta.queries.map((t, i) => button(t, 'ask:' + i)).join('');
adopt(state, false);
