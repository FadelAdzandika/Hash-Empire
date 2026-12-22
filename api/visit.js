const { redis, endpoint } = require('../server/db.js');
// What a visitor may see: the room, never cash, coins or the code. Only players who chose a name can be visited.
const lv = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.floor(+v) || lo));
module.exports = endpoint(async b => {
  if (!/^[a-f0-9]{32}$/.test(b.id || '')) return [400, { error: 'Bad id' }];
  const [who, v] = await redis(['HMGET', 'who', b.id], ['GET', 'save:' + b.id]); if (!who[0] || !v) return [404, { error: 'No rig' }];
  const w = JSON.parse(who[0]), s = JSON.parse(v).save;
  return [200, { rig: { name: w.name, grade: w.grade, stage: s.stage, earned: s.earned, rackLv: lv(s.rackLv, 1, 3), desk: lv(s.desk, 1, 3), cool: lv(s.cool, 0, 5), robot: s.robot ? 1 : 0, runs: lv(s.runs, 0, 1e5), stars: lv(s.stars, 0, 1e5), cat: s.cat ? { c: s.cat.c } : null, tune: lv(s.tune, 0, 1000), racks: s.racks.map(r => ({ p: lv(r.p ?? 2, 0, 2), c: r.c.map(c => c && { t: c.t, g: c.g ? 1 : 0, ...(c.s && { s: c.s }) }) })) } }];
});
