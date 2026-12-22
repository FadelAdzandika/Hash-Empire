const { create, house, RIVALS } = require('../src/sim.js');
function seed(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function run(sd, lazy) { const log = []; let T = 0; const g = create(null, (e, ...a) => { if (e === 'goal') log.push(Math.round(T) + 's ' + a[0][0]); if (e === 'buy' && a[0] === 'move') log.push(Math.round(T) + 's >>PINDAH'); }, seed(sd)); let act = 0;
  for (; T < 5400 && g.S.goal < g.GOALS.length; T += .1) { g.step(.1); act -= .1; if (act > 0) continue; act = lazy ? 2.5 : 1.2; const S = g.S, i = g.info();
    if (i.trip) { g.reset(); continue; } const sm = S.racks.findIndex(r => r.smoke); if (sm >= 0) { g.spray(sm); continue; }
    if (S.hand.length) { let d = 0; for (let k = 0; k < S.racks.length && S.hand.length; k++) while (g.install(k) >= 0) d = 1; if (!d) S.hand.length = 0; continue; }
    const u = S.racks.findIndex(r => (r.p ?? 2) < 2); if (u >= 0) { g.plug(u); continue; } if (S.goal === 9 && g.grade() > (S.gr[S.stage] || 0)) g.test();
    if (S.boxes.length && !S.robot) { g.open(0); continue; }
    if (S.price > 21 && S.coins * S.price > 8 && !(i.ev === 'moon' && S.price < 75)) g.sell();
    const want = []; const full = S.racks.every(r => r.c.every(Boolean)), pend = S.boxes.reduce((a, b) => a + b.n, 0);
    if (g.load() > g.powCap() * .85) want.push('power'); if (g.load() > g.coolCap() * .85) want.push('cooler');
    if (S.goal === 7) want.push('mystery'); if (g.cost('move') && S.cash >= g.cost('move')) want.unshift('move'); if (full && g.cost('rack')) want.push('rack');
    if (!want.length) { let t = g.maxT(); while (t > 1 && S.cash < g.CARD[t].c) t--; const weak = S.racks.some(r => r.c.some(c => !c || c.t < t)); if (weak && pend < 6) want.push('card' + t); else if (!S.robot && S.stage) want.push('robot'); else if (!S.auto) want.push('autosell'); else want.push('racklv'); }
    for (const k of want) if (g.buy(k)) break; }
  console.log('seed', sd, lazy ? 'santai' : 'cepat', 'selesai', Math.round(T) + 's', 'kartu', g.cards(), JSON.stringify(g.st)); console.log('  ' + log.join(' | ')); }
run(1); run(2); run(3, 1); run(4, 1);

// saves from version 1 keep their place in the goal list, and their racks stay plugged in
{ const a = require('assert'), old = { goal: 8, racks: [{ c: [{ t: 2 }, null, null, null, null, null] }] }, g = create(old); a.equal(g.S.goal, 9); a.equal(create({ goal: 9, racks: old.racks }).S.goal, 11); a.equal(create({ goal: 1, racks: old.racks }).S.goal, 1); a.ok(g.hash() > 0); const n = create(); n.S.hand.push({ t: 1 }); n.install(0); a.equal(n.hash(), 0); n.plug(0); a.equal(n.hash(), 0); n.plug(0); a.equal(n.hash(), 2); a.equal(n.plug(0), false); console.log('OK migration and cables'); }

// endless: tuning and goals never run out, numbers stay finite, time away is capped
{ const a = require('assert'), g = create({ v: 2, stage: 2, rackLv: 3, desk: 3, pow: 6, cool: 5, goal: 17, cash: 5e6, earned: 5e6, robot: 0, auto: 0, boxes: [], racks: Array.from({ length: 24 }, () => ({ c: Array(6).fill().map(() => ({ t: 5 })) })) }, () => {}, seed(5)); let marks = [];
  for (let T = 0; T < 3600 * 3; T += .25) { g.step(.25); const s = g.S.racks.findIndex(r => r.smoke); if (s >= 0) g.spray(s); if (g.info().trip) g.reset(); if (g.S.price > 20) g.sell(); while (g.S.cash >= g.cost('tune') && g.buy('tune')); if (T % 1800 === 0) marks.push(T / 60 + 'm: tuning ' + g.S.tune + ', goal ' + g.S.goal + ', next ' + g.goal()[0]); }
  console.log(marks.join('\n')); a.ok(isFinite(g.S.earned) && g.S.goal > 25); a.equal(create().away(9999), 0); const c = g.S.cash, day = g.away(86400), hour = (g.S.cash = c, g.away(3600)); a.ok(day > hour && hour > 0); a.equal(g.away(200), 0); a.equal(g.away(864000), day); for (let i = 0; i < RIVALS.length; i++) { const h = house(i); a.ok(h.racks.length <= [4, 10, 24][h.stage] && h.racks.every(r => r.c.every(x => !x || (x.t >= 1 && x.t <= 5)))); } console.log('OK endless, time away, house rigs'); }
