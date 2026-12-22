// Uji alur lewat klik sungguhan pada objek; hasil ke console, layar berhenti di keadaan awal permainan.
window.HE_STILL = 1;
window.HE_DEMO = a => {
  const { sim, S, P, hits, step } = a, out = [], ok = (n, c) => out.push((c ? 'OK ' : 'GAGAL ') + n), run = s => { for (let i = 0; i < s * 60; i++) step(1 / 60); }, f = k => hits.map(h => h.userData).find(o => o.k === k);
  const go = o => { a.go(o); for (let i = 0; i < 900 && P.path; i++) step(1 / 60); run(.3); };
  run(1.2); if (!S.boxes.length) { S.cash += 500; sim.buy('card1'); run(1); }
  ok('ada kardus', S.boxes.length > 0); const c0 = sim.cards(); go(f('box')); ok('kartu di tangan', S.hand.length > 0);
  go(f('rack')); run(2); ok('kartu terpasang', sim.cards() > c0 && !S.hand.length);
  run(5); ok('koin bertambah', S.coins > 0); go(f('desk')); run(1); ok('komputer terbuka', a.pcEl.classList.contains('on')); const m = S.cash; a.pcEl.querySelector('[data-site=koin]').click(); a.pcEl.querySelector('.go').click(); ok('jual koin', S.cash > m && S.coins < 1); a.closePC(); run(1);
  S.cash = 1e6; const r0 = S.racks.length; go(f('pad')); run(1); ok('petak rak membuka VoltHub', a.pcEl.dataset.on === 'alat'); a.pcEl.querySelector('.go').click(); ok('beli rak', S.racks.length === r0 + 1); a.pcEl.querySelector('[data-site=kartu]').click(); const b0 = S.boxes.length; a.pcEl.querySelector('.six').click(); ok('beli 6 kartu', S.boxes.some(b => b.n === 6)); run(1); ok('paket ditahan saat di komputer', S.boxes.every(b => !b._m.visible)); a.closePC(); run(3); ok('paket jatuh', S.boxes.every(b => b._m.visible)); for (let g1 = 0; S.boxes.length; g1++) { if (g1 > 30) { out.push("GAGAL macet " + JSON.stringify({ b: S.boxes.map(b => [b.k, b.n, b._hold]), h: S.hand.length, x: P.x, z: P.z, s: S.racks.map(r => r.smoke) })); break; } go(f('box')); for (const o of hits.map(h => h.userData).filter(o => o.k === 'rack')) if (S.hand.length) go(o); if (S.hand.length) break; }
  for (const k of ['cooler', 'power', 'racklv', 'desk', 'mystery']) { const c = sim.cost(k); if (c === null || sim.locked(k)) continue; const x = S.cash; sim.buy(k); ok('beli ' + k, S.cash < x); } run(1.5);
  for (let g2 = 0; S.boxes.length; g2++) { if (g2 > 30) { out.push("GAGAL macet " + JSON.stringify({ b: S.boxes.map(b => [b.k, b.n, b._hold]), h: S.hand.length, x: P.x, z: P.z, s: S.racks.map(r => r.smoke) })); break; } go(f('box')); go(f('rack')); if (S.hand.length) go(hits.map(h => h.userData).filter(o => o.k === 'rack')[1]); if (S.hand.length) break; } ok('kardus habis', !S.boxes.length);
  S.racks[0].smoke = 5; go(hits.map(h => h.userData).find(o => o.k === 'rack' && o.i === 0)); run(1.2); ok('semprot asap', !S.racks[0].smoke);
  S.power0 = S.power; const pc = sim.powCap; for (let i = 0; i < 6; i++) S.racks[1].c[i] = { t: 5 }; run(3); ok('listrik jepret', sim.info().trip); for (let i = 0; i < 6; i++) S.racks[1].c[i] = i < 3 ? { t: 2 } : null; go(f('breaker')); ok('sekring nyala', !sim.info().trip); delete S.power0;
  const h0 = sim.rate(); sim.oc(true); run(.5); ok('overclock', sim.info().ocOn && sim.rate() > h0); sim.oc(false); run(1);
  console.log(out.join('\n'));
  a.$('fade'); P.x = S.stage ? 0 : .4; P.path = null;
};
