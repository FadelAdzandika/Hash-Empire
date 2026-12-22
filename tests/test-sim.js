const { create, house, RIVALS, COIN, date } = require('../src/sim.js');
function seed(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function run(sd, lazy) { const log = []; let T = 0; const g = create(null, (e, ...a) => { if (e === 'goal') log.push(Math.round(T) + 's ' + a[0][0]); if (e === 'buy' && a[0] === 'move') log.push(Math.round(T) + 's >>PINDAH'); }, seed(sd)); let act = 0;
  for (; T < 5400 && g.S.goal < g.GOALS.length; T += .1) { g.step(.1); act -= .1; if (act > 0) continue; act = lazy ? 2.5 : 1.2; const S = g.S, i = g.info();
    if (i.trip) { g.reset(); continue; } const sm = S.racks.findIndex(r => r.smoke); if (sm >= 0) { g.spray(sm); continue; }
    if (S.hand.length) { let d = 0; for (let k = 0; k < S.racks.length && S.hand.length; k++) while (g.install(k) >= 0) d = 1; if (!d) S.hand.length = 0; continue; }
    const u = S.racks.findIndex(r => (r.p ?? 2) < 2); if (u >= 0) { g.plug(u); continue; } if (S.goal === 10 && g.grade() > (S.gr[S.stage] || 0)) g.test();
    if (S.boxes.length && !S.robot) { g.open(0); continue; }
    if (S.goal === 8) g.mine(1); else if (!lazy && S.goal > 8 && g.st.swap < 60 && Math.random() < .05) { let b = S.mine; COIN.forEach((_, k) => { if (g.rate(k) > g.rate(b)) b = k; }); if (g.rate(b) - g.rate() > g.hash() * .4) g.mine(b); }
    if (g.rel() > 1.05 && S.coins * S.price > 8 && !(i.ev === 'moon' && g.rel() < 3.7)) g.sell();
    const want = []; const full = S.racks.every(r => r.c.every(Boolean)), pend = S.boxes.reduce((a, b) => a + b.n, 0);
    if (g.load() > g.powCap() * .85) want.push('power'); if (g.load() > g.coolCap() * .85) want.push('cooler');
    if (S.goal === 7) want.push('mystery'); if (g.cost('move') && S.cash >= g.cost('move')) want.unshift('move'); if (full && g.cost('rack')) want.push('rack');
    if (!want.length) { let t = g.maxT(); while (t > 1 && S.cash < g.CARD[t].c) t--; const weak = S.racks.some(r => r.c.some(c => !c || c.t < t)); if (weak && pend < 6) want.push('card' + t); else if (!S.robot && S.stage) want.push('robot'); else if (!S.auto) want.push('autosell'); else want.push('racklv'); }
    for (const k of want) if (g.buy(k)) break; }
  console.log('seed', sd, lazy ? 'santai' : 'cepat', 'selesai', Math.round(T) + 's', 'kartu', g.cards(), JSON.stringify(g.st)); console.log('  ' + log.join(' | ')); }
run(1); run(2); run(3, 1); run(4, 1);

// saves from version 1 keep their place in the goal list, and their racks stay plugged in
{ const a = require('assert'), old = { goal: 8, racks: [{ c: [{ t: 2 }, null, null, null, null, null] }] }, g = create(old); a.equal(g.S.goal, 10); a.equal(create({ goal: 9, racks: old.racks }).S.goal, 12); a.equal(create({ v: 2, goal: 8, racks: old.racks }).S.goal, 9); a.equal(create({ v: 2, goal: 7, racks: old.racks }).S.goal, 7); a.equal(create({ goal: 1, racks: old.racks }).S.goal, 1); a.ok(g.hash() > 0); const n = create(); n.S.hand.push({ t: 1 }); n.install(0); a.equal(n.hash(), 0); n.plug(0); a.equal(n.hash(), 0); n.plug(0); a.equal(n.hash(), 2); a.equal(n.plug(0), false); console.log('OK migration and cables'); }

// endless: tuning and goals never run out, numbers stay finite, time away is capped
{ const a = require('assert'), g = create({ v: 3, stage: 2, rackLv: 3, desk: 3, pow: 6, cool: 5, goal: 18, cash: 5e6, earned: 5e6, robot: 0, auto: 0, boxes: [], racks: Array.from({ length: 24 }, () => ({ c: Array(6).fill().map(() => ({ t: 5 })) })) }, () => {}, seed(5)); let marks = [];
  for (let T = 0; T < 3600 * 3; T += .25) { g.step(.25); const s = g.S.racks.findIndex(r => r.smoke); if (s >= 0) g.spray(s); if (g.info().trip) g.reset(); if (g.rel() > 1) g.sell(); while (g.S.cash >= g.cost('tune') && g.buy('tune')); if (T % 1800 === 0) marks.push(T / 60 + 'm: tuning ' + g.S.tune + ', goal ' + g.S.goal + ', next ' + g.goal()[0]); }
  console.log(marks.join('\n')); a.ok(isFinite(g.S.earned) && g.S.goal > 25); a.equal(create().away(9999), 0); const c = g.S.cash, day = g.away(86400), hour = (g.S.cash = c, g.away(3600)); a.ok(day > hour && hour > 0); a.equal(g.away(200), 0); a.equal(g.away(864000), day); for (let i = 0; i < RIVALS.length; i++) { const h = house(i); a.ok(h.racks.length <= [4, 10, 24][h.stage] && h.racks.every(r => r.c.every(x => !x || (x.t >= 1 && x.t <= 5)))); } console.log('OK endless, time away, house rigs'); }

// coins and calendar: every coin swings between profit and loss as described, hours and days add up, switching sells
{ const a = require('assert'), base = () => ({ v: 3, cash: 1000, racks: [{ c: Array(6).fill().map(() => ({ t: 1 })) }], boxes: [] }), days = [], bills = []; const g = create(base(), (e, ...x) => { if (e === 'day') days.push(x); if (e === 'bill') bills.push(x[0]); }, seed(7)); g.S.goal = 99;
  const net = COIN.map(() => []), neg = COIN.map(() => 0); let N = 0, anyBad = 0, night = [], noon = [];
  for (let T = 0; T < 360 * 14; T += .1) { g.step(.1); g.S.racks[0].smoke = 0; if (g.info().trip) g.reset(); N++; const r = COIN.map((_, k) => g.rate(k) / g.hash()); r.forEach((v, k) => { net[k].push(v); neg[k] += v < 0; }); anyBad += r.some(v => v < 0); if (Math.abs(g.hour() - 1) < .5) night.push(r[3]); if (Math.abs(g.hour() - 13) < .5) noon.push(r[3]); }
  const avg = x => x.reduce((p, q) => p + q, 0) / x.length; console.log(COIN.map((c, k) => c.n + ' avg ' + avg(net[k]).toFixed(2) + ', min ' + Math.min(...net[k]).toFixed(2) + ', max ' + Math.max(...net[k]).toFixed(2) + ', at a loss ' + (neg[k] / N * 100).toFixed(0) + '%').join('\n'), '\nsome coin at a loss ' + (anyBad / N * 100).toFixed(0) + '% of the time');
  a.ok(avg(night) > 1.2 && avg(noon) < 0); a.equal(days.length, 14); a.equal(days[0][0].s, 'Mon 1 Jan'); a.equal(date(5).s, 'Sat 6 Jan'); a.ok(bills.length >= 14 * 24 - 1 && bills.length <= 14 * 24 + 1); a.ok(days[5][1].pw < days[2][1].pw * .7, 'weekend is cheaper');
  const h = create(base(), () => {}, seed(1)); for (let i = 0; i < 50; i++) h.step(.1); const c = h.S.cash, v = h.S.coins * h.S.price; a.ok(h.mine(2)); a.ok(Math.abs(h.S.cash - c - v) < .01 && h.S.coins === 0 && h.S.price === h.S.px[2]); a.equal(h.mine(2), false); a.equal(h.mine(9), false); h.step(1); a.equal(h.S.coins, 0); for (let i = 0; i < 40; i++) h.step(.1); a.ok(h.S.coins > 0);
  const p = create({ ...base(), cash: 0 }, () => {}, seed(2)); for (let i = 0; i < 4000; i++) { p.step(.1); a.ok(p.S.cash >= 0 && p.S.coins >= 0); } const q = create({ ...base(), mine: 7, px: [1, 'x'], price: 33 }); a.equal(q.S.mine, 0); a.equal(q.S.price, 33);
  const w = create({ ...base(), stage: 1, swt: 1, auto: 1 }, () => {}, seed(3)); w.S.goal = 99; for (let i = 0; i < 36000; i++) { w.step(.1); w.S.racks[0].smoke = 0; if (w.info().trip) w.reset(); } a.ok(w.st.swap > 3); console.log('auto-switch: ' + w.st.swap + ' switches in an hour, earned ' + Math.round(w.S.earned)); console.log('OK coins and calendar'); }

// the promised gain matches what the rig really earns afterwards
{ const a = require('assert'), g = create({ v: 3, cash: 1e9, stage: 2, rackLv: 2, pow: 6, cool: 5, racks: [{ c: [{ t: 3 }, { t: 3 }, { t: 2 }, { t: 3 }, { t: 3 }, null] }], boxes: [] }), at = () => { g.S.price = g.S.px[0] = 20; return g.rate() * 15; };
  for (const k of ['card4', 'racklv', 'desk']) { const r0 = at(), want = g.gain(k); g.buy(k); while (g.S.boxes.length) { g.open(0); g.install(0); } a.ok(Math.abs(at() - r0 - want) < .01, k + ' ' + want + ' ' + (at() - r0)); }
  a.equal(create({ v: 3, racks: [{ c: Array(6).fill().map(() => ({ t: 3 })) }] }).gain('card2'), 0); a.equal(g.gain('power'), null); console.log('OK gains'); }


// special cards: every set can be finished, boosts match their text, found cards stay found
{ const a = require('assert'), { SETS } = require('../src/sim.js'), base = o => ({ v: 3, cash: 1e12, stage: 1, goal: 99, pow: 6, cool: 5, robot: 0, racks: [{ c: Array(6).fill().map(() => ({ t: 3 })) }], boxes: [], ...o }); const need = [];
  for (let sd = 1; sd <= 40; sd++) { const got = [], g = create(base(), (e, b, fresh, set) => { if (e === 'special' && set >= 0) got.push(set); }, seed(sd)); let n = 0; while (S0(g) < 16 && n < 2000) { g.S.clk = 400 * (n % 97); g.buy('mystery'); g.open(0); g.S.hand.length = 0; if (!n) a.equal(S0(g), 1, 'the first box always has one'); n++; } a.equal(got.length, 4); need.push(n); } function S0(g) { return g.S.alb.length; }
  need.sort((x, y) => x - y); console.log('boxes for a full album: median ' + need[20] + ', worst ' + need[39]); a.ok(need[20] < 90);
  const r = o => { const g = create(base(o)); g.S.price = g.S.px[0] = 20; return g; }, set = i => [1, 2, 3, 4].map(k => i * 4 + k), g0 = r(), near = (x, y) => a.ok(Math.abs(x / y - 1) < 1e-9, x + ' ' + y);
  near(r({ alb: set(0) }).bonus(), g0.bonus() * 1.1); near(r({ alb: set(1) }).load(), g0.load() * .8); near(r({ alb: set(1) }).power(), g0.power() * .8); near(r({ alb: set(2) }).hash(), g0.hash() * 1.2); near(r({ alb: Array.from({ length: 16 }, (_, i) => i + 1) }).hash(), g0.hash() * 1.5);
  const heat = alb => { const g = r({ alb }); g.oc(true); for (let i = 0; i < 20; i++) g.step(.1); return g.info().oc; }; near(heat(set(3)), heat([]) * .6); near(r({ racks: [{ c: [{ t: 3, s: 5 }, null, null, null, null, null] }] }).hash(), 32); a.deepEqual(create(base({ alb: [3, 3, 99, 'x', 0] })).S.alb, [3]); a.equal(SETS.length, 4);
  for (const k of ['card4', 'racklv', 'desk']) { const g = r({ alb: [...set(0), ...set(1), ...set(2)], stage: 2, boxes: [], racks: [{ c: [{ t: 3 }, { t: 3 }, { t: 3 }, { t: 3 }, { t: 3 }, null] }] }), at = () => { g.S.price = g.S.px[0] = 20; return g.rate() * 15; }, r0 = at(), w = g.gain(k); g.buy(k); while (g.S.boxes.length) { g.open(0); g.install(0); } a.ok(Math.abs(at() - r0 - w) < .01, k); } console.log('OK album'); }

// news: it comes before the move, the Ledger is much more reliable than the Forum, and nothing waits forever
{ const a = require('assert'), out = [[0, 0], [0, 0]]; let last = 0, T = 0, evs = 0, lead = []; const g = create({ v: 3, goal: 99, racks: [{ c: Array(6).fill().map(() => ({ t: 1 })) }], boxes: [] }, (e, n) => { if (e === 'news') { last = T; } if (e === 'moon' || e === 'crash') { evs++; const w = g.S.news[0]; if (w && last) { lead.push(T - last); out[w.s][w.r - 1]++; last = 0; } a.equal(g.news(), null); } }, seed(11));
  for (; T < 200000; T += .1) { g.step(.1); g.S.racks[0].smoke = 0; } const acc = out.map(o => o[0] / (o[0] + o[1])); console.log('news before ' + Math.round(lead.length / evs * 100) + '% of moves, Ledger right ' + Math.round(acc[0] * 100) + '%, Forum right ' + Math.round(acc[1] * 100) + '%'); a.ok(acc[0] > .82 && acc[1] > .4 && acc[1] < .6); a.ok(lead.every(x => x > 20 && x < 30)); a.ok(g.S.news.length <= 5);
  a.equal(create({ v: 3, racks: [{ c: [null] }], news: [{ c: 1, s: 0, r: 0 }, { c: 1, s: 1, r: 2 }, null] }).S.news.length, 1); console.log('OK news'); }
