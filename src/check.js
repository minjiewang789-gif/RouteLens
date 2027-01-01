function benchmark() {
  validate(demo);
  const a = grades();
  assert.deepEqual(weights, model());
  for (let t of a) assert.equal(t.tp + t.fp + t.fn + t.tn, 600);
  assert(a[2].f1 > a[0].f1 && a[2].f1 > a[1].f1);
  assert.equal(evaluate(demo.routes[4], 2).status, '数据不足');
  for (let r of demo.routes)
    for (let k of ['reports', 'actual', 'traffic']) {
      let changed = { ...r, [k]: r[k] + 1 };
      assert(evaluate(r, 2).score <= evaluate(changed, 2).score);
    }
  for (let p of [{ days: 0 }, { scheduled: 0 }, { id: 'R2' }, { traffic: -1 }, { area: '' }]) {
    let s = structuredClone(demo);
    Object.assign(s.routes[0], p);
    assert.throws(() => validate(s));
  }
  let qa = [
    ['SQ R3 vonesa', 'R3-T'],
    ['SR R2 kašnjenje', 'R2-T'],
    ['EN R1 feedback', 'R1-F'],
    ['R3 的班距如何？', 'R3-S'],
    ['R5 观测天数', 'R5-F'],
    ['R3 路况', 'R3-T'],
    ['R99 投诉', '请指定'],
    ['哪些线路需要复核？', 'R3'],
  ];
  for (let [q, h] of qa) assert(answer(q, demo).includes(h), q + ' ' + answer(q, demo));
  return { training: 1200, weights, tests: 600, queryChecks: qa.length, grades: a };
}
