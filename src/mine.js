// Your own building seen from the street: the name on the front, the cables, fans and warm air that come with a bigger rig, and the real room behind the windows.
(() => {
  const P = Math.PI, MARK = '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive', WIDE = 'Bahnschrift, "DIN Alternate", "Roboto Condensed", sans-serif', SERIF = 'Rockwell, "Roboto Slab", Georgia, serif';
  // how the picture of the room hangs behind the glass: width and height in metres, how deep, height of the floor under the middle of a window
  const VIEW = [{ w: 6.8, h: 2.7, deep: 1.5, lift: 1.42 }, { w: 12, h: 3.8, deep: 2.2, lift: 1.7 }, { w: 14, h: 4.4, deep: 2.4, lift: 1.7 }, { w: 14, h: 4.4, deep: 2.6, lift: 1.9 }];
  const level = i => { const f = i.cards / (i.slots * 6 || 1); return !i.cards ? 0 : f < .3 ? 1 : f < .6 ? 2 : f < .95 ? 3 : 4; };
  // windows that look into your room: [x, y, width, height, z]
  const PANES = [
    [[-3.05, 1.85, 1.05, 1.25, .104], [3.05, 1.85, 1.05, 1.25, .104]],
    [...[-3.95, -1.32, 1.31, 3.94].map(x => [x, 5.5, 1.72, 0, .081]), [-3.75, 1.95, 1.7, 1.7, .104], [3.75, 1.95, 1.7, 1.7, .104]],
    [-6.3, -4.3, 4.3, 6.3].map(x => [x, 4, 1.5, 1.1, .104]),
    [[-4.45, 2.45, 3.5, 3.5, .064], [4.45, 2.45, 3.5, 3.5, .064], ...[-1.62, -.55, .55, 1.62].map((x, i) => [x, 1.45, i % 3 ? 1.02 : .78, 2.8, .134]), ...Array.from({ length: 8 }, (_, i) => [-5.46 + i * 1.56, 43.15, 1.5, 3, .055])]];

  window.HEMine = { VIEW, level,
    // the camera that takes the picture of the room: it stands at the front wall and looks at the racks
    lens(T, stage, L) { const v = VIEW[stage], z = [2.2, 3.3, 7, 4.6][stage], d = [4.1, 6.6, 5.2, 5][stage], c = new T.PerspectiveCamera(2 * Math.atan(v.h / 2 / d) * 180 / P, v.w / v.h, .05, 90); c.position.set(0, v.h / 2, z); return c; },
    create({ T, put, raw, box, glass, glow, board, keep, group, L, city, stage, wide, tone, snowOn }) {
      const V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0), INK = 0x2b2f38, STEEL = 0xaab4ba, OR = 0xe8762c, BL = 0x2f6fb5;
      // a cable or pipe through points; hang lets it sag between them
      const rope = (pts, r, c, hang = 0, k = 'cyl') => { const p = []; pts.forEach((q, i) => { if (!i) return p.push(V(...q)); const a = V(...pts[i - 1]), b = V(...q), n = hang ? 7 : 1; for (let j = 1; j <= n; j++) { const u = j / n, o = a.clone().lerp(b, u); o.y -= Math.sin(u * P) * hang; p.push(o); } }); for (let i = 1; i < p.length; i++) { const d = p[i].clone().sub(p[i - 1]), l = d.length(); raw(k, new T.Matrix4().compose(p[i].clone().add(p[i - 1]).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(UP, d.normalize()), V(r * 2, l + r * .8, r * 2)), c); } };
      const clip = (x, y, z, c = INK) => box(.2, .05, .06, x, y, z, c);
      let fans = [], puffs = [];
      // a square fan in a frame, blades are drawn apart because they turn
      const fan = (x, y, z, r, c = 0xdfe3e2) => { box(r * 2.3, r * 2.3, .14, x, y, z, c); put('cyl', r * 2.06, .15, r * 2.06, x, y, z + .005, 0x1a1e22, P / 2); for (let i = 0; i < 3; i++) box(r * 2.04, .018, .02, x, y, z + .13, 0x8d979d, 0, 0, i * P / 3); put('cyl', r * .5, .03, r * .5, x, y, z + .135, c, P / 2); for (const a of [-1, 1]) for (const b of [-1, 1]) put('cyl', .04, .15, .04, x + a * r, y + b * r, z + .01, 0x7b8286, P / 2); fans.push([x, y, z + .095, r * .95]); };
      const vent = (x, y, z, s = 1) => puffs.push([x, y, z, s]);
      const duct = (pts, r) => { rope(pts, r, 0xb9c3c8); for (let i = 1; i < pts.length; i++) { const a = V(...pts[i - 1]), b = V(...pts[i]), n = Math.max(1, Math.round(a.distanceTo(b) / .7)), q = new T.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize()); for (let j = 0; j <= n; j++) raw('cyl', new T.Matrix4().compose(a.clone().lerp(b, j / n), q, V(r * 2.24, .07, r * 2.24)), 0x87939a); } };
      const meter = (x, y, z, s = 1) => { box(.62 * s, .86 * s, .2, x, y, z, 0x8f9aa0); box(.54 * s, .78 * s, .03, x, y, z + .1, 0xaab4ba); put('cyl', .34 * s, .05, .34 * s, x, y + .16 * s, z + .12, 0xeef3f4, P / 2); box(.02, .13 * s, .02, x + .03, y + .2 * s, z + .15, 0xd8402e, 0, 0, -.6); box(.3 * s, .16 * s, .02, x, y - .2 * s, z + .12, 0xf2bd3d); put('gab', .13 * s, .11 * s, .01, x, y - .2 * s, z + .135, INK); };
      const plate = (w, h, draw, x, y, z, o = {}) => { const c = document.createElement('canvas'); c.width = Math.min(1024, Math.round(w * (o.px || 220))); c.height = Math.round(c.width * h / w); draw(c.getContext('2d'), c.width, c.height); const t = keep(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = keep(new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false, fog: false })), q = new T.Mesh(keep(new T.PlaneGeometry(w, h)), m); q.position.set(x, y, z); q.renderOrder = 2; group().add(q); return m; };
      const font = (g, s, w, h, k, f, wt = 700) => { do g.font = wt + ' ' + k + 'px ' + f; while (g.measureText(s).width > w && (k *= .95)); g.textAlign = 'center'; g.textBaseline = 'middle'; return k; };
      const lit = []; // neon that glows at night
      const neon = (s, w, h, x, y, z, col) => { lit.push(plate(w, h, (g, W, H) => { const k = font(g, s, W * .88, H, H * .7, WIDE); g.shadowColor = col; g.fillStyle = col; for (const b of [.3, .16, .06]) { g.shadowBlur = H * b; g.fillText(s, W / 2, H * .53); } g.shadowBlur = 0; g.globalAlpha = .55; g.fillStyle = '#fffaf0'; g.fillText(s, W / 2, H * .53); g.globalAlpha = 1; g.lineJoin = 'round'; g.lineWidth = k * .03; g.strokeStyle = col; g.strokeText(s, W / 2, H * .53); }, x, y, z, { px: 160 })); };
      // letters on a steel frame, for roofs
      const roofSign = (s, w, h, y, z, col, legs = 1.2) => { const n = Math.max(2, Math.round(w / 2.2)); for (let i = 0; i <= n; i++) { const x = -w / 2 + i * w / n; box(.1, h + legs, .1, x, y - legs / 2, z - .16, INK); if (legs > .3) rope([[x, y + h * .2, z - .2], [x, y - h / 2 - legs, z - 1.2]], .035, INK); } for (const q of [-.5, 0, .5]) box(w + .2, .07, .08, 0, y + q * h, z - .1, INK); neon(s, w * 1.04, h * 1.15, 0, y, z, col); };
      const long = (s, h, max) => Math.min(max, Math.max(h * 2, s.length * h * .52 + h * .7)); // a sign as wide as the name needs
      const COL = ['#ffb347', '#7df9ff', '#ff7ab8', '#ffd24a'][city];

      const NAME = (nick, lv) => {
        const s = (nick || 'Hash Empire').trim(), up = s.toUpperCase(), sign = nick ? s + (/s$/i.test(s) ? "'" : "'s") + ' rig' : 'Hash Empire';
        if (stage === 0) {
          if (lv < 2) { board(1.56, .68, (g, w, h) => { g.fillStyle = '#c1935c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? 'rgba(90,55,25,.06)' : 'rgba(255,235,200,.07)'; g.fillRect(0, i * h / 40, w, h / 80); } g.fillStyle = 'rgba(90,55,25,.28)'; g.fillRect(w * .5, 0, 2, h); const k = font(g, sign, w * .84, h, h * .44, MARK); g.fillStyle = '#22252b'; g.fillText(sign, w / 2, h * .48); g.strokeStyle = '#22252b'; g.lineWidth = h * .022; g.lineCap = 'round'; g.beginPath(); g.moveTo(w * .2, h * .48 + k * .62); g.quadraticCurveTo(w * .5, h * .48 + k * .52, w * .8, h * .48 + k * .64); g.stroke(); }, 0, 1.52, .245, 0); box(1.58, .7, .02, 0, 1.52, .23, 0x9a7040); for (const a of [-1, 1]) for (const b of [-1, 1]) box(.24, .1, .012, a * .74, 1.52 + b * .3, .252, 0xe9e2c8, 0, 0, a * b * .7); }
          else if (lv < 4) { box(3.5, .62, .1, 0, 3.4, .1, 0x4b3020); board(3.36, .5, (g, w, h) => { g.fillStyle = '#efe0bd'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2d6e64'; g.lineWidth = h * .07; g.strokeRect(h * .1, h * .1, w - h * .2, h * .8); font(g, sign, w * .86, h, h * .56, SERIF); g.fillStyle = '#7d2f22'; g.fillText(sign, w / 2, h * .54); }, 0, 3.4, .16, 0); for (const x of [-1, 1]) { box(.05, .05, .5, x, 3.86, .3, INK); put('cone', .26, .18, .26, x, 3.84, .54, INK); glow(.12, .04, .12, x, 3.74, .54, 0xffe2a8); } }
          else { const w = long(up, .8, 4.2); box(w, .8, .12, 0, 3.44, .1, 0x1b1f24); for (const q of [-1, 1]) { glow(w, .035, .04, 0, 3.44 + q * .39, .17, COL); glow(.035, .8, .04, q * w / 2, 3.44, .17, COL); } neon(up, w, .78, 0, 3.44, .18, COL); }
        } else if (stage === 1) {
          board(3.3, .46, (g, w, h) => { g.fillStyle = '#1b1f22'; g.fillRect(0, 0, w, h); font(g, up, w * .88, h, h * .7, WIDE); g.fillStyle = '#ffd24a'; g.fillText(up, w / 2, h * .54); }, 0, 3, .19, 0, true);
          if (lv > 2) city === 1 ? (box(long(up, .95, 6), .95, .12, 0, 13.95, .2, 0x1b1f24), neon(up, long(up, .95, 6), .95, 0, 13.95, .28, COL)) : roofSign(up, long(up, 1.5, 9), 1.5, [15.7, 0, 18.1, 16.6][city], -.7, COL, [1.4, 0, 1.6, 1.4][city]);
        } else if (stage === 2) {
          board(7.4, 1.2, (g, w, h) => { g.fillStyle = '#10161b'; g.fillRect(0, 0, w, h); font(g, up, w * .88, h, h * .7, WIDE); g.fillStyle = '#7df9ff'; g.fillText(up, w / 2, h * .54); }, 0, 7.15, .2, 0, true); if (lv > 2) roofSign(up, long(up, 1.9, 13), 1.9, 11.1, -.3, '#7df9ff', 1.5);
        } else {
          board(4.6, .62, (g, w, h) => { g.fillStyle = '#1b1f22'; g.fillRect(0, 0, w, h); font(g, up, w * .88, h, h * .7, WIDE); g.fillStyle = '#ffd24a'; g.fillText(up, w / 2, h * .54); }, 0, 4.28, 1.98, 0, true);
          if (lv > 1) { // the name down the corner of the tower
            const a = [...up.replace(/\s+/g, ' ')], k = 1.16, h = a.length * k + .5, y = 6.6 + h / 2, x = -5.46; box(1.36, h, .3, x, y, .3, 0x1b1f24); for (const q of [-1, 1]) glow(.05, h, .05, x + q * .66, y, .46, 0xffd24a);
            lit.push(plate(1.2, h, (g, W, H) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const u = H / h; a.forEach((l, i) => { const Y = (.25 + (i + .5) * k) * u; g.font = '700 ' + u * .98 + 'px ' + WIDE; g.shadowColor = '#ffb52e'; g.shadowBlur = u * .22; g.fillStyle = '#ffd24a'; g.fillText(l, W / 2, Y + u * .04); }); }, x, y, .47, { px: 110 }));
          }
        }
      };

      const GROW = [
        lv => { // garage: everything is improvised
          if (lv > 0) { meter(-4.02, 1.5, .1, .8); rope([[-3.5, 1.42, .13], [-3.62, .9, .16], [-3.85, .92, .16], [-4.02, 1.16, .2]], .028, OR, .1); }
          if (lv > 1) { fan(2.62, 1.6, .2, .27); rope([[-3.6, 1.32, .15], [-3.7, .62, .18], [-1.75, .5, .16]], .022, BL, .08); rope([[3.42, 1.44, .15], [3.5, .75, .2], [3.75, .7, .25]], .028, OR, .08); vent(2.62, 1.75, .45, .7); vent(4.08, .9, .3, .7); }
          if (lv > 2) { duct([[-2.1, 2.62, -.1], [-2.1, 2.62, .32], [-2.1, 4.9, .32], [-2.1, 4.9, .62]], .15); vent(-2.1, 4.95, .85, 1); box(.95, .6, .4, 3.05, .98, .32, 0xdfe3e2); put('cyl', .46, .03, .46, 2.9, .98, .53, 0x4b535a, P / 2); fans.push([2.9, .98, .56, .21]); rope([[-4.02, 1.85, .14], [-4.3, 3.2, .2], [-5.4, 4.15, 2.75]], .03, INK, .35); rope([[-3.9, 1.85, .14], [-4.2, 3.3, .2], [-5.4, 4.05, 2.75]], .03, INK, .5); }
          if (lv > 3) { const X = 3.1, Y = 4.05, Z = -1.4; put('cyl', .9, 1.5, .9, X, Y + .3, Z, STEEL); put('cyl', 1.02, .12, 1.02, X, Y + 1.05, Z, 0x87939a); put('cyl', .8, .1, .8, X, Y + 1.12, Z, 0x1a1e22); vent(X, Y + 1.3, Z, 1.6); meter(-4.02, .52, .1, .8); }
        },
        lv => { // loft: fans in the windows, a duct up the front
          if (lv > 0) { meter(-5.02, 1.75, .1); rope([[-4.5, 4.35, .2], [-5.02, 4.1, .16], [-5.02, 2.2, .16]], .05, OR); rope([[-4.4, 4.3, .24], [-4.9, 4.05, .2], [-4.9, 2.2, .18]], .04, BL); clip(-4.96, 3.2, .2); }
          if (lv > 1) { for (const x of [-1.8, 3.46]) { fan(x, 4.92, .24, .36); vent(x, 5.2, .5, .8); } rope([[-5.02, 1.3, .16], [-5.02, .3, .18], [-4.7, .12, .3]], .05, INK); vent(4.75, .9, .3, .9); }
          if (lv > 2) { for (const x of [-4.43, .84]) { fan(x, 7.92, .24, .36); vent(x, 8.2, .5, .8); } duct([[0, 4.25, -.1], [0, 4.25, .5], [0, 12.7, .5], [0, 12.7, .95]], .2); vent(0, 12.8, 1.3, 1.4); for (const y of [6.2, 9.4, 12]) box(.62, .07, .5, 0, y, .28, INK); for (let i = 0; i < 3; i++) rope([[-5.1 + i * .1, 2.2, .16], [-5.25, 12.6 - i * .4, .18]], .035, INK); }
          if (lv > 3) { for (const x of [-4.43, 3.46]) { fan(x, 10.92, .24, .36); vent(x, 11.2, .5, .8); } for (const x of [-1.32, 1.31]) { box(1.5, .62, .55, x, 10.02, .42, 0xdfe3e2); put('cyl', .5, .03, .5, x - .3, 10.02, .7, 0x4b535a, P / 2); fans.push([x - .3, 10.02, .73, .23]); snowOn(1.5, .55, x, 10.38, .42); } }
        },
        lv => { // data hall: the wall fans turn, the roof breathes, the yard fills up
          for (const X of [-6.4, -5, -3.7]) if (lv > 0) fans.push([X, 1.9, .27, .4]); if (lv > 0) vent(-5, 2.3, .5, 1);
          for (const [i, X] of [-5.5, 5.4, -2.6, 2.4].entries()) if (lv > i) { fans.push([X, 10.2, -1.6, .54, 1]); vent(X, 10.4, -1.6, 1.6); }
          if (lv > 1) { for (let i = 0; i < 4; i++) { const y = 5.05 + i * .2; rope([[-7.2, y, .22], [-3.1, y, .22]], .07, [OR, BL, 0xf2bd3d, OR][i]); } for (const x of [-6.8, -5.2, -3.6]) box(.12, .95, .1, x, 5.35, .16, INK); rope([[-7.2, 5.05, .22], [-7.2, .3, .22]], .07, OR); }
          if (lv > 2) { box(1.05, 1.7, .75, 3.35, .88, .5, 0x5f6f63); for (let i = 0; i < 7; i++) box(.07, 1.35, .1, 2.95 + i * .134, .92, .9, 0x4d5b51); box(1.15, .1, .85, 3.35, 1.76, .5, 0x4d5b51); for (const x of [3.05, 3.35, 3.65]) { put('cyl', .12, .4, .12, x, 2, .5, 0xe9e2d2); rope([[x, 2.2, .5], [x, 5.9, .2]], .03, INK, .1); } box(.3, .3, .02, 3.35, 1, .96, 0xf2bd3d); put('gab', .22, .2, .02, 3.35, 1, .975, INK); }
          if (lv > 3) { for (const X of [-7.05, 7.05]) { duct([[X, 6.4, -.2], [X, 6.4, .5], [X, 9.6, .5], [X, 9.6, 1]], .28); vent(X, 9.7, 1.4, 1.5); } }
        },
        lv => { // tower: your colour climbs the building, and the street above the cables is warm
          for (let f = 0; f < lv * 3; f++) glow(12.7, .1, .05, 0, 5.62 + f * 3, .2, f % 3 ? 0xffd24a : 0x7df9ff);
          for (const s of [-1, 1]) if (lv > (s > 0 ? 0 : 1)) { box(1.15, .03, .62, s * 5.3, .045, 1.75, INK); for (let i = 0; i < 9; i++) box(.05, .02, .54, s * 5.3 - .48 + i * .12, .062, 1.75, 0x7d868c); vent(s * 5.3, .1, 1.75, 1.6); }
          if (lv > 2) for (const s of [-1, 1]) { rope([[s * 6.4, .1, .3], [s * 6.4, 41.4, .3]], .11, STEEL); for (let y = 2; y < 41; y += 3) box(.34, .12, .3, s * 6.4, y, .28, INK); }
        }];

      // warm air: soft dots that rise, spread and fade
      const steam = () => {
        if (!puffs.length) return null; const n = Math.min(260, Math.round(puffs.reduce((a, p) => a + p[3], 0) * 22)), pos = new Float32Array(n * 3), col = new Float32Array(n * 4), s = new Float32Array(n), all = puffs.reduce((a, p) => a + p[3], 0), pool = [];
        for (let i = 0; i < n; i++) { let q = (i + .5) / n * all, k = 0; while (k < puffs.length - 1 && (q -= puffs[k][3]) > 0) k++; pool.push({ p: puffs[k], o: (i * .618) % 1, a: i * 2.4, v: .8 + (i * .37) % .5 }); }
        const g = keep(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 4)); g.setAttribute('s', new T.BufferAttribute(s, 1));
        const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.5, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64);
        const m = keep(new T.PointsMaterial({ map: keep(new T.CanvasTexture(c)), size: 1, vertexColors: true, transparent: true, depthWrite: false })); m.onBeforeCompile = q => { q.vertexShader = 'attribute float s;\n' + q.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size * s;'); };
        const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 3; group().add(o);
        return (t, day, on) => { const w = [.55 + day * .45, .56 + day * .44, .66 + day * .34]; pool.forEach((q, i) => { const u = (t * .22 * q.v + q.o) % 1, [X, Y, Z, k] = q.p, sp = u * .38 * k; pos[i * 3] = X + Math.cos(q.a) * sp + Math.sin(t * .5 + u * 3) * u * .22; pos[i * 3 + 1] = Y + u * (1.3 + k * .9); pos[i * 3 + 2] = Z + Math.sin(q.a) * sp; s[i] = (.24 + u * .75) * (.6 + k * .4); col[i * 4] = w[0]; col[i * 4 + 1] = w[1]; col[i * 4 + 2] = w[2]; col[i * 4 + 3] = .34 * on * Math.min(1, u * 7) * (1 - u) ** 1.3; }); for (const k of ['position', 'color', 's']) g.attributes[k].needsUpdate = true; };
      };
      const blades = () => {
        if (!fans.length) return null; const p = [], f = (a, r) => p.push(Math.cos(a) * r, Math.sin(a) * r, 0); for (let i = 0; i < 7; i++) { const a = i * P * 2 / 7; f(a, .16); f(a + .02, 1); f(a + .55, .94); f(a, .16); f(a + .55, .94); f(a + .5, .2); }
        const g = keep(new T.BufferGeometry()); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); const m = new T.InstancedMesh(g, keep(new T.MeshBasicMaterial({ color: 0x8a959c, side: T.DoubleSide })), fans.length); m.frustumCulled = false; keep({ dispose: () => m.dispose() }); group().add(m); const o = new T.Object3D();
        return (t, on, day) => { m.material.color.setScalar(.12 + day * .3); fans.forEach(([x, y, z, r, flat], i) => { o.position.set(x, y, z); o.rotation.set(flat ? -P / 2 : 0, 0, t * on * 9 * (i % 2 ? 1 : -1) + i, 'XYZ'); o.scale.setScalar(r); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; };
      };
      // the picture of your room, set back behind every window so that it shifts when you walk past
      const rooms = tex => {
        if (!tex) return null; const v = VIEW[stage], pos = [], base = [], uv = [], idx = []; PANES[stage].forEach(([x, y, w, h, z], i) => { h ||= (city > 1 ? 1.8 : 2.2) - .1; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x + a * w / 2, y + b * h / 2, z); base.push(y - v.lift); uv.push(0, 0); } idx.push(...[0, 1, 2, 0, 2, 3].map(k => k + i * 4)); });
        const g = keep(new T.BufferGeometry()); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('base', new T.Float32BufferAttribute(base, 1)); g.setIndex(idx);
        const m = keep(new T.MeshBasicMaterial({ map: tex })), n = x => x.toFixed(3); m.onBeforeCompile = s => { s.vertexShader = 'attribute float base;\n' + s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\n{vec3 e=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;vec2 o=clamp((position.xy-e.xy)*${n(v.deep)}/max(e.z-position.z,.6),vec2(-3.4,-.9),vec2(3.4,1.6));vMapUv=vec2(.5,0.)+(position.xy-vec2(0.,base)+o)/vec2(${n(v.w)},${n(v.h)});}`); }; m.customProgramCacheKey = () => 'he-room' + stage;
        const q = new T.Mesh(g, m); q.frustumCulled = false; group().add(q); return m;
      };

      return {
        // draws everything for one state of the rig. Returns what moves
        build(i) {
          fans = []; puffs = []; lit.length = 0; const lv = level(i); GROW[stage](lv); NAME(i.name, lv); const st = steam(), bl = blades(), rm = rooms(i.room);
          return (t, day, on) => { if (st) st(t, day, on); if (bl) bl(t, on > .2 ? 1 : 0, day); if (rm) rm.color.setScalar(1.25 - day * .3); lit.forEach((m, k) => m.color.setScalar((Math.sin(t * 23 + k * 2) > .992 ? .55 : 1) * (on > .2 ? 1 : .22))); };
        } };
    } };
})();
