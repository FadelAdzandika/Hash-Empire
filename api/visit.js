const { redis, endpoint } = require('../server/db.js');
// What a visitor may see: the room, never cash, coins or the code. Only players who chose a name can be visited.
const lv = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.floor(+v) || lo));
module.exports = endpoint(async b => {
  if (!/^[a-f0-9]{32}$/.test(b.id || '')) return [400, { error: 'Bad id' }];
  const [who, v] = await redis(['HMGET', 'who', b.id], ['GET', 'save:' + b.id]); if (!who[0] || !v) return [404, { error: 'No rig' }];
  const w = JSON.parse(who[0]), s = JSON.parse(v).save;
  const own = Object.keys(s.col || {}).map(Number).filter(k => k > 0 && k < 25), rar = k => Math.max(0, (k - 1) % 6 - 3), show = (Array.isArray(s.show) ? s.show.map(k => own.includes(k) ? k : 0) : own.sort((a, c) => rar(c) - rar(a) || a - c)).slice(0, 6);
  const tro = [...[0, 1, 2, 3].filter(i => Math.max(s.bg?.[i] || 0, s.gr?.[i] || 0) > 4).map(i => 'g' + i), ...(s.stars ? ['star'] : []), ...(own.length === 24 ? ['all'] : []), ...(s.jobs > 9 ? ['reg'] : [])];
  return [200, { rig: { name: w.name, show, tro, dec: s.dec || {}, ...(s.me && { me: s.me }), keep: (s.reg || []).map((n, i) => n > 4 ? i : -1).filter(i => i >= 0), col: own.length, med: Object.values(s.ach || {}).reduce((a, n) => a + n, 0), grade: w.grade, stage: s.stage, earned: s.earned, rackLv: lv(s.rackLv, 1, 3), desk: lv(s.desk, 1, 3), cool: lv(s.cool, 0, 6), robot: s.robot ? 1 : 0, runs: lv(s.runs, 0, 1e5), stars: lv(s.stars, 0, 1e5), cat: s.cat ? { c: s.cat.c } : null, tune: lv(s.tune, 0, 1000), racks: s.racks.map(r => ({ p: lv(r.p ?? 2, 0, 2), c: r.c.map(c => c && { t: c.t, g: c.g ? 1 : 0, ...(c.s && { s: c.s }), ...(c.m && { m: c.m, k: c.k, l: c.l }) }) })) } }];
});
