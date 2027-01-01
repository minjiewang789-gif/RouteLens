const meta = {
  slug: 'RouteLens',
  brand: '循线 RouteLens',
  place: 'PRISTINA　/　交通规划',
  name: '哪些线路需要复核？',
  kicker: '06　 /　 TRANSIT REVIEW',
  foot: '仅供规划人员核对证据，不产生调线指令。',
  mark: svg(
    38,
    38,
    '循线',
    '<rect width="38" height="38" rx="11" fill="#275bd4"/><path d="M8 28V16Q8 10 14 10H28M14 28H23Q29 28 29 22V15" fill="none" stroke="white" stroke-width="3"/><circle cx="18" cy="19" r="4" fill="#b2ffbb"/>',
  ),
  queries: ['哪些线路需要复核？', 'R3 的班距如何？', 'R1 反馈频次', 'R5 观测天数'],
  guide:
    '<p>选择线路查看三类证据。在编辑框中改动数字后点「应用观测」，不同策略使用相同记录。每条线路代表一个站区、同一观测时段的统计值。样例地名及编号为虚构。</p><p>联合模型在合成样本上训练。分数达 50 才提示复核，少于 4 天一律标为资料不足。分数不是客流量或事件概率。</p><p>问答识别线路编号与主题。用 SQ、SR、EN 加空格指定回答语言，例如 SQ R3 vonesa、SR R2 kašnjenje、EN R1 feedback。未写编号则使用当前线路。</p>',
  format:
    'routes 数组每行含 id、站区 area、计划与实际平均班距 scheduled / actual（分钟）、路况平均延误 traffic（分钟）、观测期内去重反馈 reports 和观测天数 days。selected 为当前编号，strategy 为 0 到 2。',
};
const fields = [
  ['scheduled', '计划班距 / 分'],
  ['actual', '实际班距 / 分'],
  ['traffic', '路况延误 / 分'],
  ['reports', '去重反馈 / 条'],
  ['days', '观测天数 / 天'],
];
function plot(a) {
  const max = Math.max(10, ...a.flatMap((r) => [r.actual, r.scheduled])),
    scale = (x) => (x * 346) / max;
  return svg(
    640,
    54 + 48 * a.length,
    '班距对照图',
    a
      .map((r, j) => {
        const y = 48 + j * 48,
          w = scale(r.actual),
          k = scale(r.scheduled);
        return (
          '<g transform="translate(0 ' +
          y +
          ')"><text font-size="14" font-weight="650" fill="#1b3051" y="4" x="5">' +
          E(r.id) +
          '</text><rect x="133" y="-8" width="346" height="16" rx="5" fill="#edf1fa"/><rect x="133" y="-8" width="' +
          w +
          '" height="16" rx="5" fill="' +
          (r.days < 4 ? '#a4afc5' : r.actual > r.scheduled ? '#356cee' : '#168e78') +
          '"/><path d="M' +
          (133 + k) +
          ' -13v26" stroke="#182847" stroke-width="3"/><text x="504" y="4" font-size="13" fill="#415778">' +
          fmt(r.actual) +
          ' / ' +
          fmt(r.scheduled) +
          ' 分</text></g>'
        );
      })
      .join('') +
      '<g font-size="12" fill="#5e7087"><text x="5" y="15">线路</text><text x="133" y="15">柱长为实测班距　|　竖线为计划班距</text><text x="504" y="15">实测 / 计划</text></g>',
  );
}
function display(s) {
  let a = s.routes
    .map((r) => ({ ...r, ...evaluate(r, s.strategy) }))
    .sort((x, y) => (x.days < 4) - (y.days < 4) || y.score - x.score);
  let r = a.find((x) => x.id === s.selected),
    high = a.filter((x) => x.status === '建议复核'),
    low = a.filter((x) => x.days < 4);
  let report =
    r.id +
    ' · ' +
    r.area +
    '　' +
    r.status +
    '\n[' +
    r.id +
    '-S] 平均班距实测 ' +
    r.actual +
    ' 分，计划 ' +
    r.scheduled +
    ' 分，相差 ' +
    fmt(r.actual - r.scheduled) +
    ' 分。[' +
    r.id +
    '-T] 同期路况延误 ' +
    r.traffic +
    ' 分。[' +
    r.id +
    '-F] ' +
    r.days +
    ' 天共 ' +
    r.reports +
    ' 条去重反馈。\n' +
    methods[s.strategy] +
    '评分 ' +
    r.score +
    '。' +
    (r.days < 4 ? '观测不足四天，暂不判断。' : '复核线为 50 分。') +
    '这些数据不能单独证明客流变化或延误原因。';
  let rows = [
    ['线路', '站区', '计划班距', '实测班距', '路况延误', '反馈', '天数', '方法', '分数', '状态'],
    ...a.map((v) => [
      v.id,
      v.area,
      ...fields.map(([k]) => v[k]),
      methods[s.strategy],
      v.score,
      v.status,
    ]),
  ];
  let html =
    '<div class="stats">' +
    metric('建议复核', high.length + ' / ' + a.length, high.map((x) => x.id).join(' · ') || '暂无线索') +
    metric('数据不足', low.length + ' 条', '观测期少于 4 天') +
    metric('当前线路 · ' + r.id, r.score + ' 分', r.status) +
    '</div><div class="split"><div><section><div class="row"><h2>班距偏差</h2><div class="actions">' +
    methods.map((n, i) => button(n, 's' + i, i === s.strategy)).join('') +
    '</div></div><div class="rail"><div class="map">' +
    plot(a.slice(0, 8)) +
    '</div></div><small>按分数排序，资料不足置后。图示前 8 条，灰色表示观测不足。</small></section><section><h2>线路清单</h2>' +
    table(
      ['线路', '站区', '反馈 / 天', '分数', '状态'],
      a.map((v) => [
        button(v.id, 'r' + v.id, v.id === s.selected),
        E(v.area),
        fmt(v.reports / v.days),
        v.score,
        '<span class="status ' + (v.status === '建议复核' ? 'warn' : '') + '">' + v.status + '</span>',
      ]),
    ) +
    '</section></div><aside><div class="row"><h2>证据链 · ' +
    r.id +
    '</h2><select aria-label="线路" data-key="sel">' +
    options(
      s.routes.map((x) => [x.id, x.id]),
      r.id,
    ) +
    '</select></div><h3>' +
    E(r.area) +
    '</h3>' +
    ['班表与实测', '道路观测', '居民反馈']
      .map(
        (t, i) =>
          '<div class="track"><small>' +
          r.id +
          '-' +
          ['S', 'T', 'F'][i] +
          '　' +
          t +
          '</small><p>' +
          [
            r.scheduled + ' → ' + r.actual + ' 分钟 / 班',
            r.traffic + ' 分钟平均延误',
            r.days + ' 天收到 ' + r.reports + ' 条反馈',
          ][i] +
          '</p></div>',
      )
      .join('') +
    '<hr><h3>编辑观测值</h3><div class="records" id="lineform">' +
    fields
      .map(
        ([k, t]) =>
          '<label>' +
          t +
          '<input id="f' +
          k +
          '" type="number" step="any" value="' +
          r[k] +
          '"></label>',
      )
      .join('') +
    '</div><p><button data-do="adjust" class="prime">应用观测</button></p><small>仅更新本页。切换线路或策略会丢弃尚未应用的值。</small><div class="note">' +
    (r.days < 4
      ? '缺少 ' + (4 - r.days) + ' 天观测。'
      : '若不计反馈，联合模型会从 ' +
        evaluate(r, 2).score +
        ' 分变为 ' +
        evaluate({ ...r, reports: 0 }, 2).score +
        ' 分。此对比仅用于检查敏感性。') +
    '</div></aside></div>';
  return {
    html,
    rows,
    report,
    facts: a.map(
      (x) =>
        x.id +
        ' • ' +
        methods[s.strategy] +
        ' ' +
        x.score +
        ' ' +
        x.status +
        ' | ' +
        x.id +
        '-S ' +
        x.actual +
        ' vs ' +
        x.scheduled +
        ' min | ' +
        x.id +
        '-T ' +
        x.traffic +
        ' min | ' +
        x.id +
        '-F ' +
        x.reports +
        ' / ' +
        x.days +
        ' days',
    ),
  };
}
function edit(k, v) {
  adopt({ ...state, selected: v }, own);
}
function operation(act) {
  if (act === 'adjust') {
    let routes = state.routes.map((r) =>
      r.id === state.selected
        ? { ...r, ...Object.fromEntries(fields.map(([k]) => [k, $('f' + k).valueAsNumber])) }
        : r,
    );
    adopt({ ...state, routes });
  } else if (act.startsWith('s')) adopt({ ...state, strategy: +act.slice(1) }, own);
  else if (act.startsWith('r')) edit('sel', act.slice(1));
}
function answer(q, s) {
  const m = q.toUpperCase().match(/\b[A-Z][A-Z0-9_-]*\d[A-Z0-9_-]*\b/g) || [];
  let key =
    s.routes.find((r) =>
      q
        .toUpperCase()
        .split(/[^A-Z0-9_-]+/)
        .includes(r.id),
    )?.id ||
    m[0] ||
    s.selected;
  let r = s.routes.find((x) => x.id === key);
  if (!r || m.length > 1) return '请指定清单内的一条线路。';
  let lang = /^SQ\s|vonesa|ankesa|linjat|intervali/i.test(q)
    ? 1
    : /^SR\s|kašnjenje|pritužbe|linije|razmak|кашњење/i.test(q)
      ? 2
      : /^EN\s|delay|feedback|headway|traffic|review|complaint|days/i.test(q)
        ? 3
        : 0;
  let i = match(q.replace(key, ''), [
    '班距如何|时刻表|间隔|headway|intervali|razmak',
    '路况|延误|堵车|delay|traffic|vonesa|kašnjenje|кашњење',
    '反馈频次|投诉|居民意见|feedback|complaints|ankesa|pritužbe',
    '观测天数|数据不足|days|ditë|dana',
    '哪些线路需要复核|筛查|review routes|linjat|linije',
  ]);
  if (i < 0) return '支持班距、路况、反馈、观测天数和待复核线路。请换个说法。';
  const t = [
    ['实测 / 计划班距', '路况延误', '反馈条数 / 天数', '观测天数', '待复核线路'],
    ['Intervali real / i planifikuar', 'Vonesa', 'Ankesa / ditë', 'Ditë', 'Linjat për shqyrtim'],
    ['Stvarni / planirani razmak', 'Kašnjenje', 'Pritužbe / dani', 'Dana', 'Linije za pregled'],
    [
      'Observed / planned headway',
      'Traffic delay',
      'Reports / days',
      'Days observed',
      'Routes for review',
    ],
  ][lang][i];
  return i === 4
    ? t +
        ' · ' +
        (s.routes
          .filter((v) => evaluate(v, s.strategy).status === '建议复核')
          .map((v) => v.id + ' [S/T/F]')
          .join(', ') || '—')
    : '[' +
        key +
        '-' +
        ['S', 'T', 'F', 'F'][i] +
        '] ' +
        t +
        ' · ' +
        [
          r.actual + ' / ' + r.scheduled + ' min',
          r.traffic + ' min',
          r.reports + ' / ' + r.days,
          r.days,
        ][i];
}
