// Who was here before you. Each place keeps the signs, the machines and the wear of its former business: a motorcycle workshop, a clock factory, the city baths, a restaurant that turned.
(() => {
  const P = Math.PI, SERIF = 'Rockwell, "Roboto Slab", Georgia, serif', WIDE = 'Bahnschrift, "DIN Alternate", "Roboto Condensed", sans-serif';
  window.HEPast = {
    WAS: ['a motorcycle workshop', 'a clock factory', 'the city baths', 'a restaurant that turned'],
    // what to click for the story: centre, size, where to stand
    SPOT: [
      { n: 'Old motorcycle', at: [3.2, 2.02, .7], s: [.5, .75, 1], st: [1.95, .7] },
      { n: 'Factory clock', at: [0, 2.98, -3.93], s: [2, 1.9, .14], st: [0, -2.05] },
      { n: 'Lifeguard chair', at: [-7.4, 1.3, 4.5], s: [1, 2.6, 1], st: [-6.1, 4.5] },
      { n: 'Reserved table', at: [11.75, .8, -.4], s: [1, 1.5, 1.6], st: [10.4, -.4] }],
    TALE: [
      ['Kowalski Motorcycles, 1961 to 2009. Every bike in town was fixed on that floor', 'The last bike never got picked up. Its owner still owes $40', 'The oil stains do not come out. Everybody has tried'],
      ['Tick & Sons made clocks here from 1898. This was the test dial, and it is still on time', 'The gears on the walls drove every machine on this floor', 'Nobody was ever late for work here. There was no excuse'],
      ['The city baths, 1932. You are standing at the bottom of the pool', 'No running, no diving, no bombs. The lifeguard saw everything from up here', 'The lane lines are still on the floor. Racks swim in lanes now'],
      ['The Turning Table. The floor turned once every ten minutes, soup included', 'Booked under the name Mr. Hash. He never came', 'The motor under the floor still works. Nobody found the switch']],
    // things to walk around: [x, z, half width, half depth]
    SOLID: [[], [], [[-7.4, 4.5, .46, .46], [-5.4, -7.6, .3, .3], [-4.3, -7.6, .3, .3], [4.3, -7.6, .3, .3], [5.4, -7.6, .3, .3], [10.4, 4.6, .8, .5]], [[11.75, -.4, .46, 1.08], [-11.75, -.4, .46, 1.08], [-2.2, 8.3, .3, .26]]],

    // tiles for the pool: the whole floor in one picture, and a band for the walls
    pool(T) {
      const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }; let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
      const floor = mk(1536, 1024, g => {
        g.fillStyle = '#22444f'; g.fillRect(0, 0, 1536, 1024); const q = 16;
        for (let y = 0; y < 64; y++) for (let x = 0; x < 96; x++) {
          const X = (x + .5) / 4 - 12, Z = (y + .5) / 4 - 8, a = Math.abs(X), lane = ((a > 4.75 && a < 5.25) || (a > 8.75 && a < 9.25)) && Math.abs(Z) < 6.5 || ((a > 4.25 && a < 5.75) || (a > 8.25 && a < 9.75)) && Math.abs(Math.abs(Z) - 6.25) < .25, l = (lane ? 13 : 37) + r() * 8 - (r() > .985 ? 9 : 0);
          g.fillStyle = `hsl(${lane ? 215 : 188 + r() * 9},${lane ? 34 : 40}%,${l}%)`; g.fillRect(x * q + 1, y * q + 1, q - 2, q - 2); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(x * q + 1, y * q + 1, q - 2, 3);
        }
        for (let i = 0; i < 26; i++) { const x = r() * 1536, y = r() * 1024, a = 40 + r() * 90, k = g.createRadialGradient(x, y, 0, x, y, a); k.addColorStop(0, 'rgba(12,26,32,.34)'); k.addColorStop(1, 'rgba(12,26,32,0)'); g.fillStyle = k; g.fillRect(x - a, y - a, a * 2, a * 2); }
      });
      const wall = mk(512, 512, g => {
        g.fillStyle = '#2a4c57'; g.fillRect(0, 0, 512, 512);
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
          const top = y === 0, band = y === 1; g.fillStyle = top ? (x % 2 ? '#e9e2cf' : '#2f6f8f') : band ? '#e9e2cf' : `hsl(${186 + r() * 8},38%,${46 + r() * 9}%)`; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x * 64 + 5, y * 64 + 5, 54, 7);
          if (!top && !band && r() > .96) { g.strokeStyle = 'rgba(20,40,48,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x * 64 + r() * 60, y * 64 + 4); g.lineTo(x * 64 + 30, y * 64 + 30); g.lineTo(x * 64 + r() * 60, y * 64 + 60); g.stroke(); }
        }
      });
      wall.wrapS = wall.wrapT = T.RepeatWrapping; return { floor, wall };
    },

    // builds the leftovers into a room. b is an empty geometry batcher, plane adds a flat picture
    add(T, stage, { root, b, L, plane, track }) {
      const W = L.x, D = L.z, Std = T.MeshStandardMaterial, vc = o => new Std({ vertexColors: true, ...o }), mats = { matte: vc({ roughness: .8 }), brass: vc({ roughness: .35, metalness: .3 }), lit: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }) }, move = [], BR = 0xc79a45, DK = 0x23282c, WH = 0xe9e2d2;
      const paint = (w, h, f, o = {}) => { const c = document.createElement('canvas'); c.width = Math.round((o.px || 220) * w); c.height = Math.round((o.px || 220) * h); f(c.getContext('2d'), c.width, c.height); const t = track(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = new (o.lit ? T.MeshBasicMaterial : Std)({ map: t, transparent: !!o.alpha, depthWrite: !o.alpha, opacity: o.alpha || 1 }); if (o.lit) m.toneMapped = false; return m; };
      const text = (g, s, x, y, w, px, font, col, edge) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; let k = px; do g.font = '700 ' + k + 'px ' + font; while (g.measureText(s).width > w && (k *= .95)); if (edge) { g.lineJoin = 'round'; g.strokeStyle = edge; g.lineWidth = k * .16; g.strokeText(s, x, y); } g.fillText(s, x, y); };
      // paint that has been on the wall for decades: flakes are cut out of it
      const worn = (g, w, h, n, seed) => { let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647; g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { g.globalAlpha = .35 + r() * .65; g.beginPath(); g.ellipse(r() * w, r() * h, 1 + r() * 5, 1 + r() * 2.4, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
      const gear = (r, n, d, col) => {
        const s = new T.Shape(), a = P * 2 / n; for (let i = 0; i < n; i++) for (const [k, q] of [[-.27, .92], [-.17, 1.06], [.17, 1.06], [.27, .92]]) { const t = (i + k) * a, x = Math.cos(t) * r * q, y = Math.sin(t) * r * q; i || k > -.27 ? s.lineTo(x, y) : s.moveTo(x, y); } s.closePath();
        for (let i = 0; i < 5; i++) { const t = i * P * .4, h = new T.Path(); h.absellipse(Math.cos(t) * r * .55, Math.sin(t) * r * .55, r * .21, r * .21, 0, P * 2); s.holes.push(h); }
        const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 }), new Std({ color: col, roughness: .4, metalness: .3 })), o = new T.Group(); m.castShadow = true; o.add(m, new T.Mesh(new T.CylinderGeometry(r * .17, r * .17, d + .05, 14).rotateX(P / 2).translate(0, 0, d / 2), new Std({ color: DK }))); return o; };

      if (stage === 0) {
        // the name over the bench, still in one piece
        b.box('matte', 2.1, .42, .05, 2.32, 2.445, D - .055, 0x3a2418);
        plane(root, 2.02, .36, paint(2.02, .36, (g, w, h) => { g.fillStyle = '#7d2018'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ecd9ad'; g.lineWidth = 5; g.strokeRect(9, 9, w - 18, h - 18); text(g, 'KOWALSKI MOTORCYCLES', w / 2, h * .42, w * .88, h * .44, SERIF, '#f3e3ba'); text(g, 'REPAIRS   TYRES   SINCE 1961', w / 2, h * .74, w * .7, h * .17, WIDE, '#e0b665'); worn(g, w, h, 150, 11); g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#5d4a3a'; g.fillRect(0, 0, w, h); }, { px: 420 }), 2.32, 2.445, D - .085, 0, P, 0, false);
        // the lift, sunk into the floor, and the oil around it
        const X = .35, Z = .25; b.box('matte', 2.3, .012, .82, X, .002, Z, 0x565d61);
        for (let i = 0; i < 17; i++) for (let k = 0; k < 6; k++) b.box('matte', .055, .003, .014, X - 1.02 + i * .128, .0085, Z - .28 + k * .112, 0x737b7f, 0, (i + k) % 2 ? .7 : -.7, 0);
        for (let i = 0; i < 24; i++) for (const s of [-1, 1]) b.box('matte', .095, .003, .06, X - 1.1 + i * .096, .0085, Z + s * .375, i % 2 ? DK : 0xd9a62e);
        plane(root, 1.5, 1.5, paint(1.5, 1.5, (g, w) => { let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 9; i++) { const x = w * (.25 + r() * .5), y = w * (.25 + r() * .5), a = w * (.05 + r() * .15), k = g.createRadialGradient(x, y, 0, x, y, a); k.addColorStop(0, 'rgba(18,14,12,.75)'); k.addColorStop(.6, 'rgba(18,14,12,.45)'); k.addColorStop(1, 'rgba(18,14,12,0)'); g.fillStyle = k; g.fillRect(0, 0, w, w); } }, { alpha: .8, px: 150 }), 1.5, .0105, 1.35, -P / 2, 0, 0, false);
        // the front of the last bike, over the desk. It makes room when a neon sign is bought
        const o = new T.Group(); o.name = 'neon'; o.position.set(W - .02, 2.02, .7); o.rotation.y = -P / 2; root.add(o);
        const m = {}, add = (geo, c, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = new T.Mesh(geo, m[c] ||= new Std({ color: c, roughness: .35, metalness: .25 })); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); q.castShadow = true; o.add(q); return q; }, cy = (r, h, n = 14, r2 = r) => new T.CylinderGeometry(r, r2, h, n), CH = 0xc8d0d4, RD = 0xb5281e, BK = 0x1c1f22;
        add(cy(.27, .04, 28, .29), 0x5a3a26, 0, .02, .02, P / 2); add(cy(.115, .16, 24, .07), CH, 0, .06, .24, P / 2); add(cy(.1, .02, 24), 0xfff0c4, 0, .06, .325, P / 2).material = new T.MeshBasicMaterial({ color: 0xffe9b0 }); add(new T.TorusGeometry(.108, .012, 8, 28), CH, 0, .06, .325);
        for (const s of [-1, 1]) {
          add(cy(.017, .36, 10), CH, s * .1, -.12, .16, -.25); add(cy(.013, .3, 10), CH, s * .13, .2, .14, 0, 0, P / 2 - s * .25); add(cy(.013, .16, 10), CH, s * .34, .24, .1, 0, s * -.5, P / 2); add(cy(.021, .13, 12), BK, s * .42, .24, .06, 0, s * -.5, P / 2);
          add(cy(.004, .15, 6), CH, s * .27, .31, .12, 0, 0, s * -.4); add(new T.SphereGeometry(.05, 14, 10), BK, s * .3, .385, .12).scale.z = .35; add(new T.SphereGeometry(.028, 10, 8), 0xe88a2a, s * .19, .03, .2); add(cy(.05, .04, 18), CH, s * .06, .22, .22, P / 2 - .5);
        }
        add(new T.SphereGeometry(.13, 20, 14), RD, 0, .2, .1).scale.set(.8, .7, 1); add(new T.TorusGeometry(.2, .05, 10, 30, P), RD, 0, -.3, .14, 0, P / 2, 0).scale.z = 1.3; add(new T.TorusGeometry(.17, .04, 10, 30), BK, 0, -.33, .15, 0, P / 2, 0); add(new T.TorusGeometry(.13, .012, 6, 28), CH, 0, -.33, .15, 0, P / 2, 0); for (let k = 0; k < 5; k++) add(cy(.004, .26, 5), CH, 0, -.33, .15, k * P / 5, 0, 0);
        plane(o, .34, .1, paint(.34, .1, (g, w, h) => { g.fillStyle = '#c79a45'; g.fillRect(0, 0, w, h); text(g, 'NEVER PICKED UP', w / 2, h / 2, w * .9, h * .6, WIDE, '#2a1c10'); }, { px: 700 }), .45, -.22, .03, 0, 0, 0, false);
        // a tyre on its peg, an oil sign by the window
        { const x = 3.05, r = .23; b.torus('matte', r, .062, 9, 26, x, 2.4, -D + .11, 0x1b1d1f); b.torus('matte', r - .07, .012, 6, 24, x, 2.4, -D + .11, 0x9aa3a8); for (let k = 0; k < 12; k++) b.box('matte', .035, .03, .14, x + Math.cos(k * P / 6) * (r + .055), 2.4 + Math.sin(k * P / 6) * (r + .055), -D + .11, 0x26292c, 0, 0, k * P / 6); b.cyl('matte', .025, .025, .2, 8, x, 2.4 + r - .1, -D + .1, 0x8b959c, P / 2); }
        b.cyl('matte', .205, .205, .03, 32, -W + .06, 2.42, 1.6, WH, 0, 0, P / 2);
        plane(root, .38, .38, paint(.38, .38, (g, w) => { g.fillStyle = '#1f5a4a'; g.beginPath(); g.arc(w / 2, w / 2, w * .48, 0, 7); g.fill(); g.strokeStyle = '#efe3c2'; g.lineWidth = w * .03; g.stroke(); g.fillStyle = '#d8462c'; g.beginPath(); g.moveTo(w * .5, w * .16); g.quadraticCurveTo(w * .72, w * .46, w * .5, w * .58); g.quadraticCurveTo(w * .28, w * .46, w * .5, w * .16); g.fill(); text(g, 'PISTON', w / 2, w * .7, w * .7, w * .16, SERIF, '#efe3c2'); text(g, 'MOTOR OIL', w / 2, w * .83, w * .5, w * .08, WIDE, '#efe3c2'); }, { alpha: 1, px: 700 }), -W + .078, 2.42, 1.6, 0, P / 2, 0, false);
      } else if (stage === 1) {
        // the test dial in the middle window, still keeping time
        const Y = 2.98, Z = -D + .07, R = .93;
        plane(root, R * 2, R * 2, paint(R * 2, R * 2, (g, w) => {
          const c = w / 2; g.fillStyle = 'rgba(247,232,196,.86)'; g.beginPath(); g.arc(c, c, c * .97, 0, 7); g.fill(); g.strokeStyle = '#2a2018'; for (const [r, l] of [[.93, 5], [.66, 3]]) { g.lineWidth = l; g.beginPath(); g.arc(c, c, c * r, 0, 7); g.stroke(); }
          for (let i = 0; i < 60; i++) { g.save(); g.translate(c, c); g.rotate(i * P / 30); g.fillStyle = '#2a2018'; g.fillRect(i % 5 ? -1.5 : -5, -c * .93, i % 5 ? 3 : 10, c * .055); g.restore(); }
          ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => { g.save(); g.translate(c, c); g.rotate(i * P / 6); text(g, s, 0, -c * .77, 999, c * .2, SERIF, '#2a2018'); g.restore(); }); text(g, 'TICK & SONS', c, c * 1.32, c * .8, c * .1, SERIF, '#7a3b22');
        }, { alpha: 1, px: 420, lit: 1 }), 0, Y, Z, 0, 0, 0, false).renderOrder = 1;
        b.torus('brass', R, .055, 10, 60, 0, Y, Z, BR); b.torus('matte', R + .07, .03, 8, 60, 0, Y, Z - .02, DK); for (const s of [-1, 1]) { b.box('matte', .5, .09, .07, s * (R + .3), Y, Z, DK); for (const k of [-1, 1]) b.box('matte', .09, .09, .06, s * (R + .47), Y + k * .1, Z, DK); }
        const hand = (w, l, z) => { const s = new T.Shape(); s.moveTo(-w / 2, -l * .2); s.lineTo(w / 2, -l * .2); s.lineTo(w * .8, l * .62); s.lineTo(0, l); s.lineTo(-w * .8, l * .62); s.closePath(); const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .02, bevelEnabled: false }), new Std({ color: 0x1b1613 })); m.position.set(0, Y, z); root.add(m); return m; }, hh = hand(.05, R * .56, Z + .02), mh = hand(.034, R * .86, Z + .05); b.cyl('brass', .05, .05, .1, 18, 0, Y, Z + .05, BR, P / 2);
        move.push((t, h) => { hh.rotation.z = -h / 12 * P * 2; mh.rotation.z = -(h % 1) * P * 2; });
        // the drive gears on both side walls: [z, y, radius, teeth]
        for (const [x, ry, list] of [[-W + .05, P / 2, [[1.45, 3.02, .52, 20], [.655, 3.41, .364, 14], [1.6, 3.82, .286, 11]]], [W - .05, -P / 2, [[2.35, 2.75, .6, 22], [1.53, 3.16, .327, 12], [3.17, 3.16, .327, 12]]]]) list.forEach(([z, y, r, n], i) => {
          const g = gear(r, n, .06, [BR, 0x8f5a34, 0x5d666c][i]); g.position.set(x, y, z); g.rotation.y = ry; root.add(g); b.cyl('matte', .05, .05, .06, 10, x, y, z, DK, 0, 0, P / 2); const k = (i ? -1 : 1) * .09 / n; let a = i ? P / n : 0; move.push((t, h, on) => { g.rotation.z = a += k * on; }); });
        // the name, painted on the brick over the door
        plane(root, 4, .82, paint(4, .82, (g, w, h) => { text(g, 'TICK & SONS', w / 2, h * .38, w * .94, h * .66, SERIF, '#efe0bd', '#4a2a1e'); text(g, 'CLOCKWORKS      EST. 1898', w / 2, h * .84, w * .74, h * .2, WIDE, '#efe0bd'); worn(g, w, h, 900, 23); }, { alpha: .8 }), -2.4, 3.16, D - .02, 0, P, 0, false);
        // time cards by the door, never punched out
        b.box('matte', .5, .62, .05, -.33, 1.08, D - .03, 0x5a3a26); for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const x = -.33 + (k - 1.5) * .112; b.box('matte', .09, .11, .01, x, .86 + r * .14, D - .06, (r * 4 + k * 3) % 5 ? 0xe9dcc0 : 0xb5553c); b.box('matte', .1, .03, .03, x, .82 + r * .14, D - .065, 0x3a2418); }
      } else if (stage === 2) {
        // name in tiles over the gate, depth marks on the walls
        const t = (w, h, s, c, x, y, z, ry, sub) => plane(root, w, h, paint(w, h, (g, W, H) => { g.fillStyle = '#e9e2cf'; g.fillRect(0, 0, W, H); g.strokeStyle = '#2f6f8f'; g.lineWidth = H * .07; g.strokeRect(H * .07, H * .07, W - H * .14, H * .86); text(g, s, W / 2, sub ? H * .42 : H * .53, W * .82, H * (sub ? .46 : .6), WIDE, c); if (sub) text(g, sub, W / 2, H * .76, W * .7, H * .17, WIDE, '#2f6f8f'); g.strokeStyle = 'rgba(40,70,80,.25)'; g.lineWidth = 1.5; for (let i = 1; i * H / 4 < W; i++) { g.beginPath(); g.moveTo(i * H / 4, 0); g.lineTo(i * H / 4, H); g.stroke(); } for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, i * H / 4); g.lineTo(W, i * H / 4); g.stroke(); } }, { px: 150 }), x, y, z, 0, ry, 0, false);
        t(5.4, .8, 'CITY BATHS', '#1f4f6a', 0, 5.8, D - .04, P, 'OPENED 1932'); t(1.5, .5, '1.2 m', '#b5321c', -W + .16, 2.5, 5, P / 2); t(1.5, .5, '3.8 m', '#b5321c', W - .16, 2.5, 5, -P / 2); t(1.7, .62, 'NO DIVING', '#b5321c', 8.2, 2.62, D - .04, P, 'NO RUNNING, NO BOMBS');
        // ladders out of the pool
        for (const s of [-1, 1]) for (const k of [-.26, .26]) { const X = s * (W - .34), Z = 5; b.cyl('brass', .028, .028, 2.3, 10, X, 1.2, Z + k, 0xcdd6da); if (k > 0) for (let i = 0; i < 6; i++) b.box('brass', .1, .03, .52, X, .35 + i * .36, Z, 0xb6c0c5); b.box('brass', .34, .056, .056, s * (W - .17), 2.33, Z + k, 0xcdd6da); }
        // starting blocks on the far wall
        [-5.4, -4.3, 4.3, 5.4].forEach((x, i) => { b.bevel('matte', .56, .5, .56, .03, x, .25, -D + .38, WH); b.box('matte', .6, .05, .62, x, .55, -D + .4, 0x2f6f8f, .16); plane(root, .32, .32, paint(.32, .32, (g, w) => { text(g, String(i + 1), w / 2, w * .54, w, w * .95, WIDE, '#1f4f6a'); }, { alpha: 1, px: 300 }), x, .26, -D + .665, 0, 0, 0, false); });
        // the lifeguard chair, with a ring
        { const X = -7.4, Z = 4.5;
          for (const s of [-1, 1]) { for (const k of [-1, 1]) b.box('matte', .075, 1.72, .075, X + k * .34, .85, Z + s * .34, WH, s * .05, 0, k * .05); b.box('matte', .7, .05, .06, X, 1.98, Z + s * .36, WH); b.box('matte', .05, .3, .05, X + .3, 1.82, Z + s * .36, WH); }
          for (let i = 0; i < 4; i++) { b.box('matte', .05, .05, .7, X + .39 - i * .012, .3 + i * .36, Z, 0xc9452f); b.box('matte', .15, .04, .74, X - .27 + i * .18, 1.7, Z, 0xc9452f); b.box('matte', .05, .13, .74, X - .37 - i * .02, 1.86 + i * .17, Z, i % 2 ? WH : 0xc9452f); }
          for (let k = 0; k < 8; k++) { const g = new T.TorusGeometry(.24, .062, 9, 8, P / 4); b.custom('matte', g, X + .06, 1.02, Z + .47, k % 2 ? WH : 0xd8462c, 0, 0, k * P / 4, 1, 1, 1); g.dispose(); } }
        // pennants across the pool
        { const s = new T.Shape(); s.moveTo(-.15, 0); s.lineTo(.15, 0); s.lineTo(0, -.36); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: .012, bevelEnabled: false }); for (const [z, y] of [[4.9, 4.12], [-6.1, 4.12]]) { b.box('matte', 21.6, .012, .012, 0, y, z, WH); for (let i = 0; i < 36; i++) b.custom('matte', g, -10.5 + i * .6, y, z, [0xd8462c, WH, 0x2f8fb5, 0xe0b63a][i % 4], 0, 0, 0, 1, 1, 1); } g.dispose(); }
        // lane ropes, rolled up in the corner
        { const X = 10.4, Z = 4.6; b.cyl('matte', .035, .035, 1.5, 8, X, .62, Z, 0x9aa7ad, 0, 0, P / 2); for (const s of [-1, 1]) { b.torus('matte', .5, .035, 7, 26, X + s * .7, .55, Z, WH, 0, P / 2, 0); for (let k = 0; k < 3; k++) b.box('matte', .03, 1, .04, X + s * .7, .55, Z, WH, k * P / 3, 0, 0); } for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) for (let k = 0; k < 9; k++) b.cyl('matte', .055, .055, .12, 7, X - .54 + i * .135, .55 + Math.sin(k * .698) * (.2 + r * .12), Z + Math.cos(k * .698) * (.2 + r * .12), (i + r) % 3 ? 0xd8462c : WH, 0, 0, P / 2); }
      } else {
        // the ring in the floor that carried the tables around, one turn in ten minutes
        const g = new T.Group(), ring = (r0, r1, c, y) => { const m = new T.Mesh(new T.RingGeometry(r0, r1, 128).rotateX(-P / 2), new Std({ color: c, roughness: .35 })); m.position.y = y; m.receiveShadow = true; g.add(m); }, n = 60, big = new T.InstancedMesh(new T.PlaneGeometry(.045, .5).rotateX(-P / 2), new Std({ color: BR }), n), q = new T.Object3D(); ring(7.72, 8.32, 0x3b2519, .004); ring(7.66, 7.72, BR, .005); ring(8.32, 8.38, BR, .005);
        for (let i = 0; i < n; i++) { const a = i * P * 2 / n; q.position.set(Math.sin(a) * 8.02, .006, Math.cos(a) * 8.02); q.rotation.y = a; q.scale.set(i % 5 ? .5 : 2, 1, i % 5 ? .45 : .8); q.updateMatrix(); big.setMatrixAt(i, q.matrix); } big.frustumCulled = false; g.add(big); track({ dispose: () => big.dispose() }); root.add(g); move.push(t => { g.rotation.y = t * P * 2 / 600; });
        // the name in gold over the elevator
        b.box('matte', 5.4, .98, .06, 0, 4.42, D - .08, 0x3a2219); for (const s of [-1, 1]) { b.box('brass', 5.4, .03, .03, 0, 4.42 + s * .47, D - .12, BR); b.box('brass', .03, .96, .03, s * 2.69, 4.42, D - .12, BR); }
        plane(root, 5.2, .88, paint(5.2, .88, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#ffe9a8'); k.addColorStop(.55, '#d9a441'); k.addColorStop(1, '#9a6a24'); text(g, 'The Turning Table', w / 2, h * .4, w * .92, h * .62, SERIF, k); text(g, 'DINNER WITH A MOVING VIEW', w / 2, h * .85, w * .6, h * .14, WIDE, '#d9b06a'); }, { alpha: 1, lit: 1 }), 0, 4.42, D - .125, 0, P, 0, false);
        // a table for two at the glass on each side, one of them still booked
        for (const s of [-1, 1]) {
          const X = s * 11.75, Z = -.4; b.cyl('brass', .27, .3, .04, 22, X, .02, Z, BR); b.cyl('matte', .04, .05, .7, 12, X, .37, Z, DK); b.cyl('matte', .47, .47, .035, 32, X, .745, Z, 0xf6f1e4); b.cyl('matte', .475, .5, .2, 32, X, .65, Z, 0xf6f1e4);
          for (const k of [-1, 1]) { const z = Z + k * .78; b.bevel('matte', .54, .14, .5, .05, X, .44, z, 0x8f2f34); b.bevel('matte', .54, .66, .13, .05, X, .8, z + k * .25, 0x8f2f34); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) b.sphere('brass', .014, 7, 5, X - .15 + i * .15, .82 + j * .16, z + k * .18, BR); for (const a of [-.2, .2]) for (const c of [-.18, .18]) b.cyl('matte', .018, .014, .38, 7, X + a, .19, z + c, DK); b.cyl('matte', .13, .1, .015, 22, X, .772, Z + k * .25, 0xffffff); for (const a of [-.17, .17]) b.box('brass', .012, .006, .15, X + a, .768, Z + k * .25, 0xcdd6da); }
          b.cyl('brass', .045, .06, .03, 16, X, .78, Z, BR); b.cyl('brass', .008, .008, .16, 6, X, .87, Z, BR); b.cyl('lit', .045, .075, .08, 16, X, .98, Z, 0xffd796); if (s < 0) continue; b.sphere('brass', .11, 18, 9, X, .782, Z + .25, 0xdfe6e9, 1, .9, 1); b.sphere('brass', .018, 8, 6, X, .895, Z + .25, 0xdfe6e9);
          plane(root, .2, .11, paint(.2, .11, (g, w, h) => { g.fillStyle = '#fbf6e8'; g.fillRect(0, 0, w, h); text(g, 'RESERVED', w / 2, h * .5, w * .86, h * .4, SERIF, '#7a2a24'); }, { px: 900 }), X - .3, .82, Z, 0, -P / 2, 0, false);
        }
        // the desk where guests used to wait, and the last menu
        { const X = -2.2, Z = D - .7; b.bevel('matte', .54, 1.02, .4, .03, X, .52, Z, 0x5a3625); b.bevel('matte', .62, .05, .48, .02, X, 1.08, Z - .02, 0x7d5335, .12); for (const y of [.12, .92]) b.box('brass', .5, .03, .02, X, y, Z - .21, BR); b.bevel('matte', .36, .03, .26, .01, X, 1.125, Z - .02, 0x8f2f34, .12); b.sphere('brass', .05, 14, 7, X + .24, 1.12, Z, BR, 1, .7, 1);
          plane(root, .42, .3, paint(.42, .3, (g, w, h) => { g.fillStyle = '#c79a45'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5a3a1c'; g.lineWidth = 5; g.strokeRect(7, 7, w - 14, h - 14); text(g, 'PLEASE WAIT', w / 2, h * .36, w * .8, h * .24, SERIF, '#2a1810'); text(g, 'TO BE SEATED', w / 2, h * .66, w * .8, h * .24, SERIF, '#2a1810'); }, { px: 500 }), X, .62, Z - .205, 0, P, 0, false); }
        b.bevel('matte', .98, 1.34, .04, .015, -4.1, 2.02, D - .03, 0x5a3625);
        plane(root, .86, 1.22, paint(.86, 1.22, (g, w, h) => { g.fillStyle = '#1f2a27'; g.fillRect(0, 0, w, h); const F = '"Segoe Print", "Bradley Hand", cursive'; text(g, 'Last night', w / 2, h * .12, w * .8, h * .1, F, '#f2d28a'); [['Round soup', '6'], ['Slow roast', '19'], ['Upside-down cake', '7'], ['Dizzy coffee', '3']].forEach(([a, p], i) => { g.textAlign = 'left'; g.fillStyle = '#e9e4d4'; g.font = '600 ' + h * .058 + 'px ' + F; g.fillText(a, w * .08, h * (.31 + i * .13)); g.textAlign = 'right'; g.fillText('$' + p, w * .92, h * (.31 + i * .13)); }); text(g, 'Thank you for turning up', w / 2, h * .9, w * .84, h * .055, F, '#9fc4b4'); }), -4.1, 2.02, D - .055, 0, P, 0, false);
      }
      b.build(mats, root, { matte: { cast: true, receive: true }, brass: { cast: true, receive: true }, lit: { receive: false } });
      return (time, hour, on) => { for (const f of move) f(time, hour, on); };
    } };
})();
