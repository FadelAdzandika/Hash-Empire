// Lived-in details that grow with the player: cables, empty boxes, mugs, notes, a working clock.
(() => {
  window.HEClutter = { create(T) {
    const V = (x, y, z) => new T.Vector3(x, y, z), rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), flat = new T.MeshBasicMaterial({ color: '#e9543f', toneMapped: false });
    // merge coloured pieces into one mesh
    const bag = () => { const pos = [], nor = [], col = [], c = new T.Color(); return {
      put(geo, color, m) { const g = geo.index ? geo.toNonIndexed() : geo; if (m) g.applyMatrix4(m); c.set(color); for (const v of g.attributes.position.array) pos.push(v); for (const v of g.attributes.normal.array) nor.push(v); for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b); geo.dispose(); g.dispose(); },
      box(w, h, d, x, y, z, color, rx = 0, ry = 0, rz = 0) { this.put(new T.BoxGeometry(w, h, d), color, new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1))); },
      cyl(r0, r1, h, x, y, z, color, n = 14, rx = 0, rz = 0) { this.put(new T.CylinderGeometry(r0, r1, h, n), color, new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, 0, rz)), V(1, 1, 1))); },
      cable(pts, r, color, seg) { this.put(new T.TubeGeometry(new T.CatmullRomCurve3(pts), seg || pts.length * 4, r, 4), color); },
      mesh() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); const m = new T.Mesh(g, mat); m.receiveShadow = true; m.userData.own = 1; return m; } }; };
    const CABLE = ['#15171a', '#15171a', '#1f2226', '#2b2f34', '#1d4f8f', '#c4581f'];
    let noteT = null; const notes = () => { if (noteT) return noteT; const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
      [[14, 18, '#f1dc6b', ['sell when', 'it doubles'], -.05], [182, 34, '#efb4a4', ['do NOT', 'overclock', 'while asleep'], .04], [348, 14, '#f1dc6b', ['rent', 'friday'], .07]].forEach(([x, y, col, t, a]) => { g.save(); g.translate(x + 70, y + 74); g.rotate(a); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 8; g.shadowOffsetY = 5; g.fillStyle = col; g.fillRect(-70, -70, 142, 142); g.shadowColor = 'transparent'; g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(-70, -70, 142, 24); g.fillStyle = '#25304a'; g.font = '25px "Segoe Print","Bradley Hand","Comic Sans MS",cursive'; g.textAlign = 'center'; t.forEach((s, i) => g.fillText(s, (i % 2) * 5 - 2, 14 + (i - (t.length - 1) / 2) * 34)); g.restore(); });
      noteT = new T.CanvasTexture(c); noteT.colorSpace = T.SRGBColorSpace; return noteT; };
    // spots for flattened delivery boxes: against a wall, facing the room
    const LEAN = [{ x: .8, z: 2.6, ry: Math.PI }, { x: -6, z: 1.72, ry: Math.PI / 2 }, { x: -3.4, z: 8, ry: Math.PI }, { x: -4.1, z: 9, ry: Math.PI }], WALL = [.45, .5, .6, .6];
    let old = null, hands = null, day = '';
    // tear-off calendar with the in-game date
    const calC = document.createElement('canvas'); calC.width = 192; calC.height = 256; const calT = new T.CanvasTexture(calC); calT.colorSpace = T.SRGBColorSpace; const calM = new T.MeshLambertMaterial({ map: calT }), CAL = [[-.12, 1.5], [-.36, 1.7]], NAME = { Sun: 'Sunday', Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' };
    const page = d => { const g = calC.getContext('2d'), [w, n, m] = d.s.split(' '); g.fillStyle = '#f4f0e4'; g.fillRect(0, 0, 192, 256); g.fillStyle = '#b5321c'; g.fillRect(0, 0, 192, 62); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '700 34px Bahnschrift, system-ui'; g.fillText(m + ' ' + d.y, 96, 43); g.fillStyle = d.w % 6 ? '#23282c' : '#b5321c'; g.font = '700 116px Bahnschrift, system-ui'; g.fillText(n, 96, 176); g.font = '600 34px Bahnschrift, system-ui'; g.fillText(NAME[w], 96, 228); calT.needsUpdate = true; };
    return {
      build(parent, S, L) {
        if (old) old.traverse(o => { if (o.userData.own) o.geometry.dispose(); }); const G = old = new T.Group(), b = bag(); parent.add(G); hands = null;
        const cards = S.racks.reduce((a, r) => a + r.c.filter(Boolean).length, 0);
        S.racks.forEach((r, i) => {
          const p = L.racks[i], q = rng(i * 97 + 13), s = Math.sin(p.ry), c = Math.cos(p.ry), W = (x, y, z) => V(p.x + x * c + z * s, y, p.z - x * s + z * c), n = r.c.filter(Boolean).length, lines = Math.min(S.stage > 1 ? 2 : 4, 1 + (n / 2 | 0));
          for (let k = 0; k < lines; k++) { // power leads spilling onto the floor and along the row
            const x = -.5 + q() * 1, dir = q() > .5 ? 1 : -1, e = dir * (.25 + q() * .75), z = .36 + q() * .1, y = k > 1 ? 1.1 : .2;
            b.cable([W(x - .03, y - .02, .1), W(x, y, .26), W(x + .02, y - .03, .335), W(x + .03, y * .45, .325 + q() * .03), W(x + .05 * dir, .014, z), W(x + e * .35, .011, z + .07 * (q() - .4)), W(x + e * .7, .011, z + .1 * (q() - .5)), W(Math.max(-.86, Math.min(.86, x + e)), .011, .33)], .0075 + q() * .004, CABLE[q() * CABLE.length | 0], S.stage > 1 ? 14 : 22);
          }
          const m = L.racks[i + 1]; if (i + 1 < S.racks.length && Math.abs(m.ry - p.ry) < .01 && Math.hypot(m.x - p.x, m.z - p.z) < 2.6) { // network leads swagged between tops
            const a = W(.3 + q() * .3, 2.08, -.05), d = V(m.x - p.x, 0, m.z - p.z), e = a.clone().add(d.multiplyScalar(.62)); for (let k = 0; k < 2; k++) { const sag = .1 + q() * .16, off = k * .05; b.cable([a.clone().add(V(0, 0, 0)), a.clone().lerp(e, .25).setY(2.07 - sag * .55), a.clone().lerp(e, .5 + off).setY(2.05 - sag), a.clone().lerp(e, .8).setY(2.07 - sag * .5), e.clone()], .006, k ? '#1d4f8f' : '#b98c1e', 16); } }
        });
        { const o = LEAN[S.stage], q = rng(5), n = Math.min(7, cards / 3 | 0), s = Math.sin(o.ry), c = Math.cos(o.ry); for (let i = 0; i < n; i++) { const w = .44 + q() * .26, h = .34 + q() * .3, d = .05 + i * .034, x = (q() - .5) * .3; b.box(w, h, .012, o.x + x * c + d * s, h / 2 * .98, o.z - x * s + d * c, ['#b98a55', '#a97c49', '#c79a63'][i % 3], -.13, o.ry + (q() - .5) * .06, (q() - .5) * .05); } }
        // desk leftovers, in desk space
        const D = new T.Group(), db = bag(), mug = (x, y, z, col, a) => { db.cyl(.036, .032, .085, x, y + .043, z, col); db.cyl(.031, .031, .004, x, y + .084, z, '#2a1a10'); db.box(.012, .045, .03, x + Math.cos(a) * .043, y + .043, z + Math.sin(a) * .043, col, 0, -a); }; D.position.set(L.desk.x, 0, L.desk.z); D.rotation.y = L.desk.ry;
        if (cards > 3) mug(.53, 1.305, -.1, '#3f6d72', .8); if (cards > 8) { db.cyl(.031, .031, .115, -.42, .838, .27, '#9d2f2a'); db.cyl(.026, .031, .008, -.42, .899, .27, '#c9ced1'); } if (cards > 16) mug(-.69, .78, .27, '#d8cfbd', 2.4); if (cards > 24) { db.cyl(.031, .031, .115, -.36, .812, -.24, '#2d5b8f', 14, 0, Math.PI / 2); }
        db.box(.3, .035, .055, .1, .02, -.2, '#d9d5cc', 0, .1); db.cable([V(.25, .02, -.19), V(.4, .012, -.05), V(.5, .3, -.33), V(.52, .8, -.32)], .006, '#15171a', 18); D.add(db.mesh());
        const led = new T.Mesh(new T.BoxGeometry(.012, .006, .02), flat); led.userData.own = 1; led.position.set(-.02, .04, -.21); D.add(led);
        const N = new T.Mesh(new T.PlaneGeometry(.52, .26), new T.MeshLambertMaterial({ map: notes(), transparent: true })); N.userData.own = 1; N.position.set(-.12, 1.62, -WALL[S.stage] + .012); D.add(N); G.add(D);
        if (S.stage === 0) { // takeaway on the floor, and the wall clock hands
          b.box(.33, .035, .33, 1.2, .018, 2.2, '#c9b08a', 0, .35); b.box(.33, .008, .33, 1.17, .045, 2.23, '#bda27b', .05, .42);
          hands = [[.012, .07], [.009, .095]].map(([w, h]) => { const g = new T.BoxGeometry(w, h, .006); g.translate(0, h / 2 - .01, 0); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: '#1d2328' })); m.userData.own = 1; m.position.set(-.12, 1.98, L.z - .05); G.add(m); return m; });
        }
        if (CAL[S.stage]) { const m = new T.Mesh(new T.PlaneGeometry(.27, .36), calM); m.userData.own = 1; m.position.set(CAL[S.stage][0], CAL[S.stage][1], L.z - .012); m.rotation.y = Math.PI; G.add(m); }
        G.add(b.mesh());
      },
      clock(h, d) { if (d && d.s !== day) { day = d.s; page(d); } if (hands) { hands[0].rotation.z = h / 12 * Math.PI * 2; hands[1].rotation.z = (h % 1) * Math.PI * 2; } }
    };
  } };
})();
