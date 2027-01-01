const demo = {
  strategy: 2,
  selected: 'R3',
  routes: [
    { id: 'R1', area: '湖滨', scheduled: 10, actual: 11, traffic: 2, reports: 21, days: 7 },
    { id: 'R2', area: '东市', scheduled: 12, actual: 17, traffic: 8, reports: 3, days: 7 },
    { id: 'R3', area: '新城', scheduled: 10, actual: 18, traffic: 11, reports: 16, days: 7 },
    { id: 'R4', area: '校园', scheduled: 9, actual: 13, traffic: 4, reports: 9, days: 5 },
    { id: 'R5', area: '北站', scheduled: 15, actual: 27, traffic: 6, reports: 8, days: 2 },
    { id: 'R6', area: '西园', scheduled: 8, actual: 8, traffic: 1, reports: 1, days: 7 },
  ],
};
const methods = ['反馈频次', '班距偏差', '联合模型'];
function validate(s) {
  check(s && Array.isArray(s.routes) && s.routes.length && s.routes.length <= 60, '需要 1–60 条线路');
  unique(s.routes);
  num(s.strategy, 0, 2, '策略', true);
  check(
    s.routes.some((r) => r.id === s.selected),
    '请设置已有的 selected 编号',
  );
  for (let r of s.routes) {
    label(r.area, 24, '站区');
    num(r.scheduled, 1, 180, '计划班距');
    num(r.actual, 1, 360, '实测班距');
    num(r.traffic, 0, 180, '路况延误');
    num(r.reports, 0, 500, '去重反馈', true);
    num(r.days, 1, 31, '观测天数', true);
  }
}
function signals(r) {
  return [
    Math.min(2, Math.max(0, r.actual / r.scheduled - 1) * 2),
    Math.min(2, r.traffic / 8),
    Math.min(2, r.reports / r.days / 2),
  ];
}
// Latent disruption and three noisy sensors. Labels come from the latent state only.
function synthetic(seed, n) {
  const U = rng(seed),
    noise = () => U() + U() + U() - 1.5;
  return Array.from({ length: n }, (_, i) => {
    let load = U(),
      scheduled = 6 + Math.floor(15 * U()),
      days = 4 + Math.floor(10 * U());
    return {
      label: load >= 0.64,
      record: {
        id: 'S' + i,
        area: '模拟',
        scheduled,
        days,
        actual: Math.round(scheduled * (1 + Math.max(0, load * 0.8 + 0.48 * noise())) * 10) / 10,
        traffic: Math.max(0, Math.round(12 * load + 10 * noise())),
        reports: Math.max(0, Math.round(days * (load * 2.3 + 2 * noise() + (U() < 0.08 ? 2 : 0)))),
      },
    };
  });
}
const logistic = (x) => 1 / (1 + Math.exp(-x));
function model(seed = 671) {
  let pairs = synthetic(seed, 1200).map(({ label, record }) => [[1, ...signals(record)], +label]),
    w = [0, 0, 0, 0];
  for (let j = 0; j < 320; j++) {
    let g = w.map(() => 0);
    for (let [x, y] of pairs) {
      let e = y - logistic(x.reduce((v, z, i) => v + z * w[i], 0));
      for (let i = 0; i < 4; i++) g[i] += x[i] * e;
    }
    w = w.map((z, i) => z + 1.7 * (g[i] / pairs.length - (i ? 0.002 : 0) * z));
  }
  return w;
}
const weights = model();
function evaluate(r, i) {
  const x = signals(r),
    v =
      i === 0
        ? x[2] / 2
        : i === 1
          ? x[0] / 2
          : logistic(weights[0] + sum(x.map((a, j) => a * weights[j + 1])));
  const score = Math.round(v * 100);
  return { score, status: r.days < 4 ? '数据不足' : score >= 50 ? '建议复核' : '继续观察' };
}
function grades(seed = 561, n = 600) {
  let cases = synthetic(seed, n);
  return methods.map((m, i) => {
    let tp = 0,
      fp = 0,
      fn = 0,
      tn = 0;
    for (let p of cases) {
      const pred = evaluate(p.record, i).score >= 50;
      if (pred) p.label ? tp++ : fp++;
      else p.label ? fn++ : tn++;
    }
    return { m, tp, fp, fn, tn, f1: (2 * tp) / (2 * tp + fp + fn) };
  });
}
