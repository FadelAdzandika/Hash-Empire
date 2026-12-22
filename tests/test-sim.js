const { create } = require('../src/sim.js');
function seed(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function run(sd, lazy) { const log = []; let T = 0; const g = create(null, (e, ...a) => { if (e === 'goal') log.push(Math.round(T) + 's ' + a[0][0]); if (e === 'buy' && a[0] === 'move') log.push(Math.round(T) + 's >>PINDAH'); }, seed(sd)); let act = 0;
  for (; T < 5400 && g.S.goal < g.GOALS.length; T += .1) { g.step(.1); act -= .1; if (act > 0) continue; act = lazy ? 2.5 : 1.2; const S = g.S, i = g.info();
    if (i.trip) { g.reset(); continue; } const sm = S.racks.findIndex(r => r.smoke); if (sm >= 0) { g.spray(sm); continue; }
    if (S.hand.length) { let d = 0; for (let k = 0; k < S.racks.length && S.hand.length; k++) while (g.install(k) >= 0) d = 1; if (!d) S.hand.length = 0; continue; }
    if (S.boxes.length && !S.robot) { g.open(0); continue; }
    if (S.price > 21 && S.coins * S.price > 8 && !(i.ev === 'moon' && S.price < 75)) g.sell();
    const want = []; const full = S.racks.every(r => r.c.every(Boolean)), pend = S.boxes.reduce((a, b) => a + b.n, 0);
    if (g.load() > g.powCap() * .85) want.push('power'); if (g.load() > g.coolCap() * .85) want.push('cooler');
    if (S.goal === 6) want.push('mystery'); if (g.cost('move') && S.cash >= g.cost('move')) want.unshift('move'); if (full && g.cost('rack')) want.push('rack');
    if (!want.length) { let t = g.maxT(); while (t > 1 && S.cash < g.CARD[t].c) t--; const weak = S.racks.some(r => r.c.some(c => !c || c.t < t)); if (weak && pend < 6) want.push('card' + t); else if (!S.robot && S.stage) want.push('robot'); else if (!S.auto) want.push('autosell'); else want.push('racklv'); }
    for (const k of want) if (g.buy(k)) break; }
  console.log('seed', sd, lazy ? 'santai' : 'cepat', 'selesai', Math.round(T) + 's', 'kartu', g.cards(), JSON.stringify(g.st)); console.log('  ' + log.join(' | ')); }
run(1); run(2); run(3, 1); run(4, 1);
