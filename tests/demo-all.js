window.HE_STILL = 1;
window.HE_DEMO = a => {
  const { sim, S, P, hits, step, $ } = a, out = [], ok = (n, c) => out.push((c ? 'OK ' : 'GAGAL ') + n);
  for (let st = 0; st < 4; st++) {
    if (st) { S.cash = 1e10; while (S.racks.length < sim.slots()) sim.buy('rack'); S.goal = 99; sim.buy('move'); ok('pindah ke ' + HELayout[S.stage].id, S.stage === st); }
    S.cash = 1e10; while (S.racks.length < sim.slots() && sim.buy('rack')); for (const k of ['power', 'cooler', 'robot', 'autosell', 'racklv', 'desk']) for (let i = 0; i < 8 && !sim.locked(k) && sim.cost(k) !== null; i++) if (!sim.buy(k)) break;
    S.robot = 0; const sp = { x: HELayout[st].spawn.x, z: HELayout[st].spawn.z }; S.boxes = []; sim.buy('card1'); sim.land(); a.furnish(); let bad = [], long = 0;
    for (const o of hits.map(h => h.userData)) { a.closePC(); P.x = sp.x; P.z = sp.z; P.goal = null; S.coins = 5; const H = o.k === 'box' ? S.boxes.length : 0; let n = 0; for (let t = 0; t < (o.k === 'cat' ? 3 : 1) && (!t || !a.reach(o)); t++) { a.go(o); while (P.path && n++ < 1500) step(1 / 60); } // the cat walks around meanwhile
      long = Math.max(long, n); if (o.k === 'exit') { if (!/Go inside/.test($('pcb').textContent)) bad.push('exit'); $('pcb').click(); if (/Go inside/.test($('pcb').textContent)) bad.push('home'); continue; } if (!a.reach(o)) bad.push(o.k + (o.i ?? '')); }
    ok(HELayout[st].id + ': ' + hits.length + ' objek terjangkau, terlama ' + (long / 60).toFixed(1) + ' dtk ' + bad.join(','), !bad.length);
    P.x = sp.x; P.z = sp.z; let nan = false; for (let i = 0; i < 600; i++) { step(1 / 60); if (!isFinite(S.cash + S.coins + P.x)) nan = true; } ok('angka aman', !nan);
  }
  const js = JSON.stringify(S, (k, v) => k[0] === '_' ? undefined : v), s2 = HESim.create(JSON.parse(js), () => {}, Math.random); ok('muat simpanan', s2.S.stage === 3 && s2.S.racks.length === S.racks.length && Math.abs(s2.S.cash - S.cash) < 1); for (let i = 0; i < 100; i++) s2.step(.1); ok('simpanan jalan', isFinite(s2.S.coins)); ok('ukuran simpanan ' + js.length, js.length < 60000);
  $('sell').click();
  $('gear').click(); $('rst').click(); $('rst').click(); ok('mulai ulang', S.stage === 0 && S.cash === 30 && S.racks.length === 1);
  for (let i = 0; i < 90; i++) step(1 / 60); console.log(out.join('\n'));
};
