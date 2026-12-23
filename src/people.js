// Everybody in the game: puppets with a big nose, dot eyes, a pear-shaped body, long arms and heavy shoes.
// One letter per choice, each a number into these lists. The eight customers are built from the same parts.
const HEFACE = { s: [0xffdcc0, 0xf3bf95, 0xdf9f70, 0xc47f58, 0xa4663f, 0x84503a, 0x643e2f, 0x472d25], h: ['Messy', 'Top knot', 'Curls', 'Long', 'Bowl cut', 'Beanie', 'Bald', 'Ponytail'], c: [0x231f2b, 0x46291f, 0x85492a, 0xc9812f, 0xe6c878, 0xb23f22, 0xd8d3c8, 0x3a8f97, 0xd4608f], n: ['Round', 'Long', 'Button'],
  o: ['Coverall', 'Raincoat', 'Sweater', 'Vest', 'Dungarees', 'Bathrobe', 'Suit', 'Apron'], t: [0xb93a2e, 0xd9702a, 0xe6ab34, 0x5c8f4c, 0x2c7f78, 0x35507f, 0x77508f, 0xcf7f8d, 0xe9dcc3, 0x33363f], a: [0xf0b23e, 0xe2574c, 0xf5e8cc, 0x1f6d70, 0x5b9ed6, 0x86cdb4, 0xa98be0, 0x2f323b], p: [0x33435c, 0x2b2b38, 0x6b4636, 0x6a6048, 0x4f435c, 0x3d6354, 0xb79c72, 0x848a90],
  r: ['None', 'Headlamp', 'Headphones', 'Cable', 'Tool belt'], b: ['No beard', 'Beard'], g: ['No glasses', 'Glasses'], z: ['Small', 'Medium', 'Big'] };
window.HEPeople = { FACE: HEFACE, random(rnd = Math.random) { const o = {}; for (const k in HEFACE) o[k] = Math.floor(rnd() * HEFACE[k].length); if (rnd() < .65) o.b = 0; if (rnd() < .6) o.g = 0; return o; },
  clean(v) { const o = {}; for (const k in HEFACE) o[k] = v && Number.isInteger(v[k]) && HEFACE[k][v[k]] !== undefined ? v[k] : 0; return o; }, create(T, { Std }) {
  // Rows follow HESim.WHO. Colours are written out, the rest are the choices above. e: mood of brow and mouth
  const cast = [
    { skin: 0x9c5f3c, hair: 0x2a1d1f, top: 0x3f7fa0, trim: 0xf0b23e, pants: 0x33435c, h: 0, n: 0, o: 4, r: 0, b: 1, g: 0, z: 2, e: 0 }, // Otis
    { skin: 0xf0ae86, hair: 0xa0431f, top: 0xf0dfc0, trim: 0xb23f36, pants: 0x5d4238, h: 1, n: 2, o: 7, r: 0, b: 0, g: 0, z: 1, e: 1 }, // Mara
    { skin: 0xf3c094, hair: 0xc9812f, top: 0xb93a2e, trim: 0xf5e8cc, pants: 0x35507f, h: 0, n: 1, o: 2, r: 0, b: 0, g: 0, z: 1, e: 2 }, // Felix
    { skin: 0x84503a, hair: 0x2a1b26, top: 0xe6ab34, trim: 0x1f6d70, pants: 0x4f435c, h: 2, n: 0, o: 6, r: 0, b: 0, g: 1, z: 1, e: 1 }, // June
    { skin: 0xd58f63, hair: 0x98948c, top: 0xe6ab34, trim: 0x2a4a70, pants: 0x33435c, h: 5, n: 0, o: 1, r: 0, b: 1, g: 0, z: 2, e: 2 }, // Theo
    { skin: 0xc47f58, hair: 0x3c2028, top: 0x4c8f74, trim: 0xf5e8cc, pants: 0x6b4636, h: 3, n: 1, o: 2, r: 0, b: 0, g: 1, z: 0, e: 0 }, // Ines
    { skin: 0xfbd0ac, hair: 0x23202c, top: 0x3a3d4c, trim: 0xe2574c, pants: 0x2b2b38, h: 7, n: 1, o: 3, r: 2, b: 0, g: 0, z: 1, e: 2 }, // Kai
    { skin: 0xefb891, hair: 0xe2ddd2, top: 0x8f5d93, trim: 0x86cdb4, pants: 0xb79c72, h: 1, n: 0, o: 5, r: 0, b: 0, g: 1, z: 0, e: 1 }  // Nora
  ];
  const ink = 0x231c22, cream = 0xf6ead2, both = [-1, 1], cache = [], C = c => new T.Color(c), V = (x, y, z) => new T.Vector3(x, y, z), tint = (c, k) => C(c).multiplyScalar(k).getHex(), mix = (a, b, k) => C(a).lerp(C(b), k).getHex();
  const mat = new Std({ vertexColors: true, roughness: .9 });
  mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.12;'); };

  // Each joint becomes one mesh. Colours sit on the points and get darker towards the bottom, like paint on wood
  function bake(draw, lo) {
    const P = [], N = [], K = [], I = [];
    const put = (g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
      g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
      const b = P.length / 3, p = g.attributes.position, k = typeof c === 'function' ? null : C(c);
      for (const v of p.array) P.push(v); for (const v of g.attributes.normal.array) N.push(v);
      for (let i = 0; i < p.count; i++) { const q = k || C(c(p.getX(i), p.getY(i), p.getZ(i))); K.push(q.r, q.g, q.b); }
      for (const i of g.index.array) I.push(i + b);
    };
    const mesh = (a, ix) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
    const cr = (A, u) => { // a point on the smooth curve through the rows
      const j = Math.min(A.length - 2, Math.floor(u)), t = u - j, at = i => A[Math.max(0, Math.min(A.length - 1, i))];
      return A[0].map((_, k) => { const p = at(j - 1)[k], q = at(j)[k], v = at(j + 1)[k], w = at(j + 2)[k]; return .5 * (2 * q + (v - p) * t + (2 * p - 5 * q + 4 * v - w) * t * t + (3 * q - p - 3 * v + w) * t * t * t); });
    };
    const caps = (a, ix, m, n) => { const e = a.length / 3; a.push(...a.slice(0, 3 * m), ...a.slice(3 * m * n)); for (let i = 1; i < m - 1; i++) ix.push(e, e + i + 1, e + i, e + m, e + m + i, e + m + i + 1); };
    // sections from bottom to top: [height, half width, half depth, z, x]. sq above 2 makes them boxier
    const loft = (c, R, { sq = 2.2, m = lo ? 12 : 22, f = lo ? 2 : 3 } = {}) => {
      const rows = R.map(r => [r[0], r[1], r[2], r[3] || 0, r[4] || 0]), n = (rows.length - 1) * f, a = [], ix = [], pw = v => Math.sign(v) * Math.abs(v) ** (2 / sq);
      for (let j = 0; j <= n; j++) { const [y, w, d, z, x] = cr(rows, j / f); for (let i = 0; i < m; i++) { const t = i * 2 * Math.PI / m; a.push(x + w * pw(Math.sin(t)), y, z + d * pw(Math.cos(t))); if (j) { const k = j * m + i, l = j * m + (i + 1) % m; ix.push(k - m, l - m, k, k, l - m, l); } } }
      caps(a, ix, m, n); put(mesh(a, ix), c);
    };
    // a strand or a rope: points with a radius each. flat below 1 presses it to a ribbon
    const rope = (c, pts, flat = 1, m = lo ? 5 : 9, f = lo ? 3 : 6) => {
      const n = (pts.length - 1) * f, a = [], ix = [], Q = Array.from({ length: n + 1 }, (_, j) => cr(pts, j / f)); let u = null;
      Q.forEach((q, j) => {
        const h = Q[Math.min(n, j + 1)], l = Q[Math.max(0, j - 1)], d = V(h[0] - l[0], h[1] - l[1], h[2] - l[2]).normalize(); u ||= V(q[0], 0, q[2] || 1).normalize(); u.addScaledVector(d, -u.dot(d)); if (u.length() < .05) u.set(0, 1, .3).addScaledVector(d, -d.y - .3 * d.z); u.normalize();
        const v = d.clone().cross(u), r = Math.max(.4, q[3]); for (let i = 0; i < m; i++) { const t = i * 2 * Math.PI / m, x = Math.cos(t) * r * flat, y = Math.sin(t) * r; a.push(q[0] + u.x * x + v.x * y, q[1] + u.y * x + v.y * y, q[2] + u.z * x + v.z * y); if (j) { const k = j * m + i, o = j * m + (i + 1) % m; ix.push(k - m, o - m, k, k, o - m, o); } }
      });
      caps(a, ix, m, n); put(mesh(a, ix), c);
    };
    // round when k is 1, a soft block when it is small
    const lump = (c, x, y, z, a, b, d, { k = 1, rx = 0, ry = 0, rz = 0, m = 14 } = {}) => {
      const g = new T.SphereGeometry(1, lo ? Math.max(8, m * .6 | 0) : m * 1.4 | 0, lo ? Math.max(6, m * .45 | 0) : m), p = g.attributes.position, q = v => Math.sign(v) * Math.abs(v) ** k;
      for (let i = 0; i < p.count; i++) p.setXYZ(i, q(p.getX(i)) * a, q(p.getY(i)) * b, q(p.getZ(i)) * d); g.computeVertexNormals(); put(g, c, x, y, z, rx, ry, rz);
    };
    draw({ loft, rope, lump });
    let a = Infinity, b = -Infinity; for (let i = 1; i < P.length; i += 3) { a = Math.min(a, P[i]); b = Math.max(b, P[i]); }
    for (let i = 0; i < K.length; i += 3) { const s = .82 + .2 * (P[i + 1] - a) / (b - a || 1); K[i] *= s; K[i + 1] *= s; K[i + 2] *= s; }
    const g = new T.BufferGeometry(); for (const [k, v] of [['position', P], ['normal', N], ['color', K]]) g.setAttribute(k, new T.Float32BufferAttribute(v, 3)); g.setIndex(I); return g.scale(.001, .001, .001);
  }

  // me: the player's own look. Its parts are not shared, call drop() on the old one
  function person(w, lo, me) {
    w %= cast.length; const F = HEFACE, q = me ? window.HEPeople.clean(me) : cast[w], { h: H, n: nose, o: O, r: gear, b: beard, g: specs, z } = q, e = me ? 1 : q.e;
    const [skin, hair, top, trim, pants] = me ? [F.s[q.s], F.c[q.c], F.t[q.t], F.a[q.a], F.p[q.p]] : [q.skin, q.hair, q.top, q.trim, q.pants];
    const W = [.86, 1, 1.2][z], hip = [640, 690, 670][z], dark = tint(top, .62), lum = C(hair).getHSL({}).l, hi = lum > .75 ? tint(hair, .8) : mix(hair, 0xffffff, .012 + lum * .16), pale = Math.min(1, .08 + C(skin).g * 1.5), warm = mix(skin, 0xc8442e, .3 * pale), legs = O === 0 ? top : pants, X = 126 * W, K = [.92, 1, 1.12][z], fine = lo ? 5 : 12;
    const root = new T.Group(), parts = me ? {} : cache[lo ? w + 20 : w] ||= {}, u = root.userData = { w, mine: !!me, arms: [], legs: [], z, y: hip / 1000 }; root.scale.setScalar([.97, 1.03, 1.06][z]);
    const joint = (parent, key, x, y, z, draw) => { const m = new T.Mesh(parts[key] ||= bake(draw, lo), mat); m.position.set(x / 1000, y / 1000, z / 1000); parent.add(m); return m; };
    // the front of the body at a height, so buttons and straps sit on the cloth
    const D = z === 2 ? 1.16 : W, BODY = [[-62, 186, 150, 0], [40, 194, 160, 0], [150, 186, 156, 4], [270, 164, 140, 4], [380, 140, 120, 0], [452, 104, 94, 0], [492, 74, 72, 0], [512, 62, 62, 0]].map(r => [r[0], r[1] * W, r[2] * D, r[3]]);
    const at = (y, R = BODY) => { let j = 1; while (j < R.length - 1 && R[j][0] < y) j++; const a = R[j - 1], b = R[j], k = (y - a[0]) / (b[0] - a[0]); return a.map((v, i) => v + ((b[i] || 0) - v) * k); };
    const front = (y, x = 0, o = 0, R = BODY) => { const r = at(y, R), s = Math.min(.98, Math.abs(x) / r[1]); return r[3] + r[2] * (1 - s ** 2.2) ** (1 / 2.2) + o; };

    const body = u.body = joint(root, 'coat', 0, hip, 0, ({ loft, rope, lump }) => {
      const line = (c, r, pts, flat = 1) => rope(c, pts.map(p => [...p, r]), flat), ring = (c, y0, y1, k = 1.03) => loft(c, [y0, (y0 + y1) / 2, y1].map(y => { const r = at(y); return [y, r[1] * k, r[2] * k, r[3]]; }), { f: 2 }), flatBox = (c, x, y0, y1, w, d, z) => loft(c, [[y0, w * .92, d * .7, z, x], [y0 + 4, w, d, z, x], [y1 - 4, w, d, z, x], [y1, w * .92, d * .7, z, x]], { sq: 6, f: 1 });
      loft(skin, [[470, 62, 62], [560, 56, 56]], { f: 1 }); let puff = 8;
      if (O === 2) { // sweater: broad knitted stripes, a rolled collar and hem
        loft((x, y) => y > 60 && y < 420 && Math.floor((y - 60) / 60) % 2 ? trim : top, BODY, { f: fine });
        loft(dark, [[-84, 176 * W, 142 * D], [-74, 190 * W, 156 * D], [-42, 192 * W, 158 * D], [-34, 182 * W, 150 * D]], { f: 2 }); loft(dark, [[476, 84, 82], [494, 98, 94], [522, 94, 90], [534, 76, 74]], { f: 2 });
      } else if (O === 3) { // vest: puffed rows over a shirt
        puff = 26; loft(trim, BODY); const R = [-50, 34, 118, 202, 286, 370, 440];
        for (let j = 0; j < R.length - 1; j++) { const a = at(R[j]), b = at(R[j + 1]), m = at((R[j] + R[j + 1]) / 2); loft(j % 2 ? top : mix(top, 0xffffff, .05), [[R[j], a[1] * .98, a[2] * .98, a[3]], [(R[j] + R[j + 1]) / 2, m[1] * 1.15, m[2] * 1.17, m[3]], [R[j + 1], b[1] * .98, b[2] * .98, b[3]]], { f: 3 }); }
        loft(dark, [[430, 96 * W, 90 * D], [470, 104, 100], [520, 100, 96], [534, 88, 84]], { f: 2 }); for (const y of [-8, 76, 160, 244, 328]) lump(cream, 0, y, at(y)[2] * 1.17 + at(y)[3], 12, 12, 8, { m: 9 });
      } else if (O === 1) { // raincoat: bell shape down to the thighs, hood on the back, wooden toggles
        puff = 24; const R = [[-250, 262 * W, 226 * D, 0], [-232, 268 * W, 232 * D, 0], [-90, 232 * W, 200 * D, 0], [60, 208 * W, 174 * D, 0], [220, 180 * W, 152 * D, 3], [370, 146 * W, 126 * D, 0], [450, 110, 100, 0], [492, 86, 82, 0]];
        loft(top, R); loft(dark, [[-256, 256 * W, 220 * D], [-246, 270 * W, 234 * D], [-222, 270 * W, 234 * D], [-214, 262 * W, 226 * D]], { f: 1 }); rope(dark, [-236, -120, 0, 130, 250, 370, 440].map(y => [30, y, front(y, 30, 2, R), 7]));
        loft(top, [[404, 60, 34, -120], [440, 116, 62, -96], [492, 128, 84, -66], [540, 106, 74, -58], [560, 70, 44, -66]], { f: 3 }); loft(dark, [[528, 100, 62, -58], [552, 92, 54, -58], [562, 60, 30, -60]], { f: 2 });
        for (const y of [-60, 90, 230, 350]) { rope(cream, [[-34, y, front(y, 34, 6, R), 5], [34, y, front(y, 34, 8, R), 5]]); lump(trim, 0, y, front(y, 0, 12, R), 30, 10, 10, { m: 9 }); } for (const s of both) flatBox(dark, s * 132 * W, -92, -62, 52, 12, front(-76, 132 * W, 2, R));
      } else if (O === 4) { // dungarees: striped tee, bib with a pocket, crossed straps
        loft((x, y) => y > 214 && Math.floor(y / 34) % 2 ? cream : trim, BODY, { f: lo ? 5 : 14 }); loft(top, [-62, -20, 40, 110, 180, 232].map(y => { const r = at(y); return [y, r[1] * 1.035, r[2] * 1.035, r[3]]; }));
        loft(top, [[196, 100 * W, 22, front(200) - 4], [300, 92 * W, 22, front(300) - 2], [386, 84 * W, 20, front(386)], [396, 78 * W, 14, front(392) - 2]], { sq: 5 }); flatBox(dark, 0, 256, 334, 50, 12, front(300, 0, 16));
        for (const s of both) { line(top, 17, [[s * 68 * W, 380, front(380, 68 * W, 8)], [s * 88 * W, 446, 74 * D], [s * 78, 486, 4], [s * 40, 410, -114 * D], [-s * 60, 220, -152 * D]], .45); lump(0xe0b44a, s * 68 * W, 376, front(378, 68 * W, 18), 17, 14, 7, { k: .5, m: 9 }); }
      } else if (O === 5) { // bathrobe: thick shawl collar, a tied belt with loose ends
        puff = 20; const R = [[-290, 214 * W, 178 * D, 0], [-270, 222 * W, 186 * D, 0], [-60, 204 * W, 170 * D, 0], [70, 186 * W, 154 * D, 0], [150, 190 * W, 158 * D, 3], [270, 170 * W, 146 * D, 4], [380, 146 * W, 126 * D, 0], [452, 106, 96, 0], [490, 78, 76, 0]];
        loft((x, y, zz) => Math.floor((Math.atan2(x, zz) + 9) * 6) % 2 ? top : mix(top, 0xffffff, .12), R, { m: lo ? 20 : 60 }); loft(trim, [[-298, 208 * W, 172 * D], [-288, 224 * W, 188 * D], [-256, 224 * W, 188 * D], [-250, 216 * W, 180 * D]], { f: 1 });
        loft(cream, [[290, 6, 8, front(290, 0, -2, R)], [390, 42, 12, front(390, 0, -6, R)], [470, 60, 18, 70], [512, 58, 20, 46]], { f: 2 }); for (const s of both) rope(trim, [[-s * 6, 96, front(96, 0, 2, R), 26], [s * 18, 260, front(260, 18, 6, R), 30], [s * 60, 390, front(390, 60, 6, R), 32], [s * 92, 482, 26, 32], [s * 46, 516, -70, 30], [0, 520, -84, 28]], .55);
        ring(trim, 62, 100, 1.05); lump(trim, 26, 82, front(84, 0, 14, R), 24, 21, 17, { m: 10 }); for (const [x, y] of [[4, -100], [62, -64]]) rope(trim, [[28, 80, front(84, 0, 14, R), 11], [x + 14, 0, front(0, 0, 16, R), 10], [x, y, front(y, 0, 16, R), 10], [x, y - 24, front(y, 0, 16, R), 17]]);
      } else if (O === 6) { // suit: one button, wide lapels, a loud tie, a handkerchief
        const R = BODY.map(r => [r[0] < 0 ? -104 : r[0], r[1] * 1.03, r[2] * 1.03, r[3]]); loft((x, y, zz) => zz > 0 && y > 172 && Math.abs(x) < (y - 172) * .34 ? cream : top, R, { m: lo ? 24 : 72, f: lo ? 4 : 8 }); loft(cream, [[480, 74, 74], [500, 84, 82, 4], [532, 74, 72, 2]], { f: 2 });
        for (const s of both) rope(dark, [[s * 4, 168, front(168, 4, 8), 8], [s * 46, 262, front(262, 40, 11), 32], [s * 92, 372, front(372, 90, 8), 36], [s * 92, 462, 40, 26], [s * 62, 506, -40, 20], [0, 512, -72, 18]], .3);
        rope(trim, [[0, 488, 84, 17], [0, 466, 100, 21], [0, 440, front(440, 0, 8), 13], [4, 330, front(330, 0, 10), 24], [0, 214, front(214, 0, 8), 27], [0, 178, front(178, 0, 4), 2]], .3); lump(ink, 0, 118, front(118, 0, 6), 15, 15, 7, { m: 9 }); lump(trim, 100 * W, 330, front(330, 100 * W, 8), 27, 18, 7, { k: .6, rz: .2, m: 9 }); line(dark, 5, [[0, 160, front(160, 0, 5)], [6, 0, front(0, 0, 9)], [34, -100, front(-60, 0, 7)]]);
      } else if (O === 7) { // apron over a rolled shirt, a flour hand print, a cloth on the hip
        loft(top, BODY); const Z = (y, o = 0) => front(y, 0, o) - 26; loft(trim, [[-190, 176 * W, 32, Z(-20, 16)], [-170, 182 * W, 34, Z(-20, 18)], [40, 160 * W, 34, Z(40, 8)], [150, 142 * W, 34, Z(150, 8)], [270, 98 * W, 32, Z(270, 8)], [392, 78 * W, 30, Z(385, 8)]], { sq: 3 }); ring(tint(trim, .7), 118, 142, 1.05);
        for (const s of both) line(tint(trim, .7), 10, [[s * 70 * W, 386, front(386, 70 * W, 8)], [s * 90, 470, 44], [s * 60, 514, -48], [0, 516, -74]], .6); flatBox(tint(trim, .8), 0, -60, 44, 84, 12, front(0, 0, 14));
        for (let i = 0; i < 4; i++) lump(cream, 40 + i * 13, 262 + Math.sin(i * 1.1) * 10, front(262, 50, 11), 5, 17, 4, { m: 7, rz: .3 - i * .16 }); lump(cream, 56, 228, front(228, 56, 11), 24, 19, 5, { m: 8 }); rope(cream, [[-176 * W, 120, 84 * D, 20], [-200 * W, 20, 92 * D, 30], [-198 * W, -70, 96 * D, 26]], .3); loft(dark, [[482, 78, 76], [496, 90, 86], [516, 76, 74]], { f: 2 });
      } else { // coverall: one piece, zip, name patch, turned collar, tools in the pocket
        loft(top, BODY.map((r, i) => i ? r : [-80, r[1], r[2], r[3]])); ring(dark, 74, 104, 1.035); lump(0xe0b44a, 0, 89, front(89, 0, 8), 22, 17, 8, { k: .45, m: 9 }); line(0xc9ced1, 5, [112, 220, 330, 440].map(y => [0, y, front(y, 0, 2)])); lump(0xe0b44a, 0, 396, front(396, 0, 9), 7, 17, 5, { m: 7 });
        const p = 78 * W; for (const s of both) { rope(dark, [[s * 6, 420, front(420, 6, 8), 8], [s * 60, 446, 90 * D, 28], [s * 88, 492, 24, 26], [s * 58, 514, -50, 22], [0, 516, -72, 20]], .5); flatBox(dark, s * p, 284, 350, 43, 12, front(318, p, 4)); }
        flatBox(cream, p, 304, 338, 31, 6, front(318, p, 16)); line(0xe2574c, 4, [[p - 17, 319, front(318, p, 23)], [p, 324, front(318, p, 23)], [p + 17, 319, front(318, p, 23)]]); rope(trim, [[-p - 14, 340, front(340, p, 10), 9], [-p - 16, 398, front(380, p, 18), 12]]); rope(0xc9ced1, [[-p + 12, 340, front(340, p, 12), 5], [-p + 14, 390, front(380, p, 18), 5]]);
      }
      if (gear === 3) for (let i = 0; i < 4; i++) { const k = i * 15, o = puff + (i % 2 ? 12 : 3); rope(i % 2 ? 0xe0702a : 0xc85f22, [[-104 * W, 466 - k * .5, 10], [-74 * W, 420 - k * .7, front(400, 74 * W, o)], [0, 330 - k, front(330, 0, o)], [90 * W, 210 - k, front(210, 90 * W, o)], [186 * W + o, 100 - k, 10], [90 * W, 190 - k, -front(190, 90 * W, o)], [0, 320 - k, -front(320, 0, o - 6)], [-74 * W, 420 - k * .7, -front(400, 74 * W, o)], [-104 * W, 466 - k * .5, 10]].map(p => [...p, 11])); }
      if (gear === 4) { const d = puff > 15 ? 1.17 : 1.08, G = (y, x) => front(y, x) * d; ring(0x6b4327, 18, 58, d); lump(0xe0b44a, 0, 38, G(38, 0) + 4, 27, 22, 9, { k: .4, m: 9 }); for (const s of both) flatBoxIn(s); function flatBoxIn(s) { loft(s < 0 ? 0x7d5030 : 0x8a5a36, [[-78, 46, 24, G(0, 120 * W), s * 128 * W], [-70, 56, 34, G(0, 120 * W), s * 128 * W], [32, 60, 38, G(0, 120 * W), s * 128 * W], [40, 52, 30, G(0, 120 * W), s * 128 * W]], { sq: 4, f: 2 }); }
        rope(0xe2574c, [[142 * W, 20, G(0, 120 * W) + 4, 13], [146 * W, 104, G(0, 120 * W) + 8, 16]]); rope(0x5b9ed6, [[-108 * W, 20, G(0, 120 * W) + 4, 11], [-104 * W, 96, G(0, 120 * W) + 8, 13]]); rope(0xc9ced1, [[-150 * W, 20, G(0, 120 * W), 8], [-156 * W, 114, G(0, 120 * W), 9]]); }
    });

    // ---- long arms with mitten hands, short legs over heavy shoes
    const bare = O === 7 || O === 4, sleeve = O === 3 || O === 4 ? trim : top, floor = 330 - hip, tee = y => Math.floor((y + 408) / 34) % 2 ? cream : trim, knit = y => Math.floor((y + 700) / 60) % 2 ? trim : top;
    for (const s of both) {
      const leg = joint(root, 'thigh' + s, s * 88 * W, hip, 0, ({ loft }) => loft(O === 5 ? skin : legs, [[-352, 74 * W, 78 * D, 4], [-300, 80 * W, 86 * D, 4], [-160, 90 * W, 98 * D], [-40, 98 * W, 108 * D], [24, 84 * W, 92 * D]])); u.legs.push(leg);
      leg.userData.knee = joint(leg, 'shin' + s, 0, -330, 0, ({ loft, lump, rope }) => {
        if (O === 5) { // bare shins, striped socks, rabbit slippers
          loft(skin, [[floor + 60, 44, 46], [floor + 160, 54, 60, -8], [20, 62, 66, 2]]); loft((x, y) => Math.floor((y - floor) / 24) % 2 ? cream : trim, [[floor + 60, 52, 56], [floor + 164, 60, 66, -6], [floor + 174, 54, 60, -6]], { f: 8 }); loft(tint(cream, .7), [[floor, 80, 146, 50], [floor + 12, 88, 156, 50], [floor + 30, 86, 152, 50]], { f: 2 });
          loft(cream, [[floor + 26, 84, 100, 100], [floor + 76, 80, 90, 92], [floor + 112, 56, 60, 72]]); for (const x of both) { lump(ink, x * 27, floor + 84, 176, 8, 11, 6, { m: 7 }); rope(cream, [[x * 26, floor + 100, 84, 15], [x * 40, floor + 150, 64, 19], [x * 58, floor + 186, 30, 6]], .5); } lump(0xe2574c, 0, floor + 62, 194, 15, 12, 10, { m: 8 }); return;
        }
        const boot = O === 0 || O === 1 || z === 2, shoe = O === 1 ? trim : boot && O !== 6 ? 0x7a4c2a : O === 6 ? 0x3a2520 : trim;
        loft(legs, [[floor + 84, 88 * W, 98 * D, 4], [floor + 110, 90 * W, 100 * D, 2], [floor + 200, 78 * W, 86 * D, -2], [-60, 74 * W, 80 * D, 2], [24, 72 * W, 74 * D, 4]]); if (O !== 6) loft(O === 0 ? dark : mix(legs, 0xffffff, .16), [[floor + 74, 88 * W, 98 * D, 4], [floor + 82, 96 * W, 106 * D, 4], [floor + 112, 96 * W, 106 * D, 3], [floor + 120, 88 * W, 98 * D, 2]], { f: 2 });
        loft(boot || O === 6 ? 0x2b2622 : cream, [[floor, 82, 150, 54], [floor + 10, 92, 162, 54], [floor + 36, 92, 162, 54], [floor + 42, 84, 154, 54]], { f: 2 }); loft(shoe, [[floor + 34, 86, 154, 54], [floor + 74, 84, 142, 48], [floor + 104, 72, 98, 18], [floor + 128, 66, 76, 0]]); if (O !== 1) for (const y of [84, 100]) rope(O === 6 ? ink : boot ? 0xe0b44a : cream, [[-44, floor + y - 10, 206 - y, 7], [0, floor + y + 8, 214 - y, 7], [44, floor + y - 10, 206 - y, 7]]);
      });
      const arm = joint(body, 'arm' + s, s * X, 412, -4, ({ loft }) => { loft(O === 2 ? (x, y) => y < -30 ? knit(y) : top : O === 4 ? (x, y) => tee(y) : sleeve, [[-298, 56 * K, 58 * K], [-250, 62 * K, 64 * K], [-120, 68 * K, 70 * K], [-10, 66 * K, 72 * K], [44, 40 * K, 50 * K, 0, -s * 8]], { f: O === 2 || O === 4 ? fine : lo ? 2 : 4 }); if (bare) loft(O === 7 ? tint(top, .84) : cream, [[-300, 62 * K, 64 * K], [-290, 72 * K, 74 * K], [-256, 72 * K, 74 * K], [-248, 64 * K, 66 * K]], { f: 2 }); }); u.arms.push(arm);
      arm.userData.e = joint(arm, 'fore' + s, 0, -280, 0, ({ loft, lump, rope }) => {
        loft(O === 2 ? (x, y) => knit(y - 280) : bare ? skin : sleeve, [[-222, 48 * K, 52 * K], [-150, 53 * K, 57 * K], [-30, 58 * K, 62 * K], [34, 48 * K, 50 * K]], { f: O === 2 ? fine : lo ? 2 : 4 }); if (!bare) loft(O === 3 ? tint(trim, .8) : O === 5 ? trim : O === 6 ? cream : dark, [[-236, 50 * K, 54 * K], [-228, 58 * K, 62 * K], [-190, 60 * K, 64 * K], [-182, 52 * K, 56 * K]], { f: 2 });
        lump(skin, 0, -272, 6, 40, 58, 50, { k: .86 }); lump(skin, 0, -318, 12, 36, 34, 46, { k: .8 }); rope(skin, [[-s * 8, -246, 36, 20], [-s * 16, -274, 64, 21], [-s * 12, -300, 72, 17]]);
      });
    }

    // ---- head: a bean, wider at the jaw. Eyes are two dots close to the nose
    const FACE = [[-8, 54, 54, 2], [12, 98, 94, 10], [56, 134, 126, 13], [120, 142, 132, 9], [186, 136, 130, 2], [246, 118, 116, -6], [292, 80, 80, -10], [312, 30, 32, -10]], fz = (y, x = 0) => { const r = at(y, FACE), s = Math.min(.98, Math.abs(x) / r[1]); return r[3] + r[2] * Math.sqrt(1 - s * s); };
    const head = u.head = joint(body, 'head', 0, 528, 6, ({ loft, rope, lump }) => {
      const red = C(skin).lerp(C(0xe2503c), .36 * pale), S = C(skin); loft((x, y, zz) => { const d = Math.hypot(Math.abs(x) - 88, (y - 96) * 1.1), k = zz > 0 ? Math.max(0, 1 - d / 52) : 0; return S.clone().lerp(red, k * k * (3 - 2 * k)); }, FACE, { sq: 2.15, m: lo ? 16 : 40, f: lo ? 3 : 6 });
      for (const s of both) { lump(skin, s * 140, 122, -6, 24, 40, 30, { rz: -s * .16 }); lump(warm, s * 152, 122, 4, 12, 22, 18, { rz: -s * .16, m: 9 }); }
      const n = mix(skin, 0xd8452f, .24 * pale); if (nose === 1) rope(n, [[0, 182, fz(182) - 10, 12], [0, 146, fz(146) + 14, 19], [2, 104, fz(104) + 44, 27], [2, 84, fz(90) + 34, 14]]); else if (nose === 2) lump(n, 0, 122, fz(122) + 6, 21, 18, 20); else lump(n, 0, 122, fz(122) + 20, 37, 33, 36);
      // brows and mouth carry the mood and are never level
      const bc = tint(hair, .78), up = [4, 16, -2][e]; rope(bc, [[-82, 194, fz(194, 82) + 2, 8], [-56, 206 + up, fz(206, 56) + 7, 13], [-24, 198 + up * .5, fz(198, 24) + 6, 9]], .7); rope(bc, [[24, 194, fz(194, 24) + 6, 9], [56, 200 - up * .2, fz(200, 56) + 7, 13], [82, 188, fz(188, 82) + 2, 8]], .7);
      if (!beard) { const M = [[[-26, 58, 4], [4, 55, 6], [34, 59, 4]], [[-38, 66, 3], [-12, 53, 6], [22, 53, 7], [54, 72, 3]], [[-24, 60, 3], [18, 52, 7], [54, 66, 4]]][e]; rope(0x5a2722, M.map(([x, y, r]) => [x, y, fz(y, x) + 1, r]), .8); }
      else {
        const B = mix(hair, 0x000000, .06); loft(B, [[-62, 30, 34, 58], [-34, 82, 74, 40], [10, 126, 108, 24], [56, 145, 129, 13], [92, 147, 118, 2], [116, 143, 92, -12]], { f: lo ? 2 : 4 }); for (const s of both) { rope(hi, [[s * 4, 90, fz(90) + 18, 18], [s * 40, 82, fz(82, 40) + 20, 24], [s * 78, 58, fz(62, 78) + 18, 15], [s * 104, 66, fz(66, 104) + 14, 3]], .8); rope(B, [[s * 34, -10, 112, 24], [s * 30, -56, 104, 18], [s * 14, -92, 88, 3]]); } rope(hi, [[0, 6, 122, 26], [0, -56, 116, 20], [6, -106, 92, 3]]);
      }
      if (specs) for (const s of both) { const c = mix(ink, trim, .25), P = []; for (let i = 0; i <= 12; i++) { const a = i * Math.PI / 6, x = s * 57 + Math.cos(a) * 43; P.push([x, 148 + Math.sin(a) * 38, fz(148, 50) + 20 - Math.max(0, Math.abs(x) - 57) * .34, 7]); } rope(c, P, 1, lo ? 4 : 7, lo ? 1 : 3); rope(c, [[s * 98, 154, fz(150, 98) + 26, 6], [s * 142, 154, 40, 6], [s * 148, 146, -14, 6]]); if (s > 0) rope(c, [[-15, 152, fz(150) + 14, 6], [0, 158, fz(150) + 20, 6], [15, 152, fz(150) + 14, 6]]); }
      // ---- hair, cut from strands
      const shell = (k = 1) => lump(hair, 0, 188, -24, 150 * k, 138 * k, 146 * k, { m: 18 }), S7 = (pts, c = hair, f = .72) => rope(c, pts, f), back = c => { for (let i = 0; i < 9; i++) { const a = -1.9 + i * .475; S7(c(a), i % 3 === 1 ? hi : hair); } };
      if (H === 0) {
        shell(); for (const [x, y, zz, dx, dy, dz, r, c] of [[-70, 262, 72, -92, 6, 40, 44, 0], [-20, 288, 82, -34, 34, 62, 46, 1], [36, 284, 84, 48, 22, 58, 46, 0], [86, 252, 62, 76, -10, 42, 40, 0], [-96, 270, 0, -78, 44, -8, 50, 1], [0, 312, 10, -36, 72, 4, 54, 0], [70, 300, 0, 66, 52, 4, 50, 1], [-60, 284, -80, -58, 44, -62, 52, 0], [50, 284, -84, 60, 34, -62, 52, 0], [-104, 180, -80, -52, -42, -46, 50, 0], [104, 180, -80, 52, -42, -46, 50, 0], [0, 150, -140, 8, -62, -44, 60, 0]]) S7([[x * .72, y - 24, zz * .72, r], [x + dx * .45, y + dy * .7, zz + dz * .5, r * .7], [x + dx, y + dy * .8, zz + dz, 3]], c ? hi : hair);
        for (const s of both) S7([[s * 136, 206, 34, 26], [s * 146, 160, 40, 20], [s * 142, 122, 46, 3]]);
      } else if (H === 1) {
        shell(1.02); back(a => [[Math.sin(a) * 146, 196 - Math.abs(a) * 12, Math.cos(a) * 128 - 20, 15], [Math.sin(a) * 104, 288, Math.cos(a) * 92 - 26, 20], [Math.sin(a) * 34, 330, Math.cos(a) * 30 - 40, 14]]); lump(hair, 0, 372, -44, 66, 56, 64); const sp = []; for (let i = 0; i <= 14; i++) sp.push([Math.cos(i * .9) * (66 - i * 3.6), 346 + i * 5.6, Math.sin(i * .9) * (64 - i * 3.5) - 44, 15]); rope(hi, sp, 1, lo ? 5 : 7, lo ? 2 : 3);
        loft(trim, [[318, 48, 46, -44], [328, 56, 54, -44], [340, 48, 46, -44]], { f: 2 }); S7([[96, 236, 96, 14], [128, 180, 96, 11], [120, 110, 98, 2]]); S7([[-104, 232, 88, 12], [-134, 190, 82, 9], [-138, 140, 86, 2]]);
      } else if (H === 2) { shell(1.02); for (let i = 0; i < 40; i++) { const y = 1 - i / 39 * 1.28, r = Math.sqrt(1 - Math.min(1, y * y)), a = i * 2.4, x = Math.cos(a) * r, zz = Math.sin(a) * r; if (zz > .42 && y < .42) continue; const k = 42 + i * 7 % 15; lump(i % 4 ? hair : hi, x * 146, 210 + y * 140, zz * 142 - 30, k, k * .94, k, { m: 9 }); }
      } else if (H === 3) {
        shell(1.02); loft(hair, [[-250, 96, 30, -112], [-200, 138, 48, -112], [-60, 152, 66, -100], [80, 158, 84, -76], [200, 152, 104, -50], [270, 110, 84, -40]]); for (const s of both) { S7([[s * 24, 322, 26, 24], [s * 104, 282, 66, 34], [s * 148, 180, 62, 34], [s * 150, 40, 44, 32], [s * 136, -90, 42, 26], [s * 112, -170, 60, 3]]); S7([[s * 20, 326, 10, 18], [s * 122, 270, 24, 28], [s * 158, 130, 14, 30], [s * 156, -40, 0, 26], [s * 140, -180, -20, 4]], hi); }
        S7([[14, 322, 40, 20], [-46, 282, 104, 28], [-104, 218, 104, 20], [-128, 170, 88, 3]], hi); S7([[14, 322, 40, 20], [66, 270, 110, 26], [106, 214, 100, 18], [124, 176, 88, 3]]);
      } else if (H === 4) { loft((x, y, zz) => zz > 0 && Math.floor((x + 400) / 26) % 3 === 0 ? hi : hair, [[176, 128, 118, -8], [178, 156, 148, -6], [204, 164, 156, -7], [262, 156, 150, -10], [316, 116, 114, -14], [346, 58, 58, -16], [354, 14, 14, -16]], { m: lo ? 20 : 48 }); loft(hair, [[70, 96, 40, -92], [110, 140, 74, -70], [190, 154, 110, -44]]); S7([[-6, 346, -30, 16], [20, 392, -30, 12], [44, 402, -14, 2]]);
      } else if (H === 5) {
        const rib = (a, b) => (x, y, zz) => Math.floor((Math.atan2(x, zz) + 9) * 9) % 2 ? a : b; lump(hair, 0, 150, -34, 148, 96, 126); for (const [x, y, k] of [[-64, 206, -18], [-24, 200, -14], [26, 204, 16], [70, 208, 20]]) S7([[x, 236, fz(236, x) - 4, 22], [x + k * .5, 214, fz(214, x) + 8, 18], [x + k, y - 20, fz(200, x) + 8, 3]]);
        loft(rib(trim, tint(trim, .86)), [[250, 154, 150, -10], [310, 148, 144, -16], [366, 108, 106, -26], [396, 54, 54, -34], [404, 14, 14, -36]], { m: lo ? 20 : 56 }); loft(rib(tint(trim, .8), tint(trim, .92)), [[212, 150, 144, -8], [220, 166, 160, -8], [266, 168, 162, -9], [276, 154, 150, -9]], { m: lo ? 20 : 56, f: 2 }); lump(cream, 0, 420, -36, 40, 38, 40, { m: 9 });
      } else if (H === 6) { for (const s of both) { lump(hair, s * 126, 128, -44, 38, 62, 62); for (let i = 0; i < 3; i++) S7([[s * 136, 160 - i * 40, -20 - i * 22, 22], [s * 160, 168 - i * 44, -28 - i * 26, 14], [s * 172, 184 - i * 42, -34 - i * 28, 2]], i % 2 ? hi : hair); } lump(hair, 0, 104, -110, 110, 52, 40); for (const x of [-10, 12]) S7([[x, 300, -6, 5], [x * 2, 346, 6, 4], [x * 4 + 14, 366, 26, 1]]);
      } else {
        shell(1.02); back(a => [[Math.sin(a) * 148, 200 - Math.abs(a) * 10, Math.cos(a) * 126 - 20, 16], [Math.sin(a) * 120, 276, Math.cos(a) * 80 - 40, 22], [Math.sin(a) * 40, 286, -128, 16]]); loft(trim, [[258, 40, 20, -150], [276, 46, 26, -156], [300, 40, 20, -150]], { f: 2 }); S7([[0, 280, -146, 30], [10, 330, -206, 52], [26, 230, -262, 58], [40, 90, -246, 46], [20, -40, -214, 24], [44, -90, -226, 3]]); S7([[6, 286, -150, 20], [-20, 316, -214, 34], [-14, 200, -270, 38], [0, 60, -256, 26], [-14, -20, -240, 3]], hi); S7([[70, 268, 84, 24], [16, 244, 126, 26], [-52, 216, 122, 18], [-86, 176, 112, 3]]);
      }
      if (gear === 1) { const y = H === 5 ? 246 : 236, k = [1.12, 1.1, 1.32, 1.14, 1.22, 1.24, 1.04, 1.12][H]; loft(0x2f323b, [[y - 18, 134 * k, 130 * k, -10], [y - 14, 140 * k, 136 * k, -10], [y + 14, 138 * k, 134 * k, -12], [y + 18, 131 * k, 127 * k, -12]], { f: 1 }); lump(0x565d66, 0, y, 128 * k, 44, 34, 24, { k: .5 }); lump(0xfff2b0, 0, y, 128 * k + 20, 28, 25, 12); lump(0xe0702a, 40, y, 128 * k + 6, 9, 27, 20, { k: .5, m: 8 }); }
      if (gear === 2) { const y = [372, 344, 404, 356, 366, 410, 324, 350][H], b = H === 2 ? 196 : 172; rope(0x2f323b, [[-160, 128, -10, 13], [-b, 236, -14, 13], [-110, y - 28, -18, 15], [0, y, -18, 17], [110, y - 28, -18, 15], [b, 236, -14, 13], [160, 128, -10, 13]], .55); for (const s of both) { lump(trim, s * 166, 122, -6, 26, 56, 52, { k: .8 }); lump(0x2f323b, s * 146, 122, -4, 16, 50, 46, { k: .8 }); } }
    });
    head.scale.x = [.97, 1, 1.05][z]; const ex = nose === 0 ? 52 : 46;
    u.eyes = joint(head, 'eyes', 0, 146, 0, ({ lump }) => { for (const s of both) lump(ink, s * ex, 0, fz(146, ex) + 1, 12.5, 18, 8, { m: 11 }); });
    pose(root, 0, {}); return root;
  }

  // hold: something in the left hand, held up in front of the belly
  function pose(g, t, { walk = 0, carry = 0, wave = 0, look = 0, hold = 0 } = {}) {
    const u = g.userData, b = u.body, beat = t * 9, ph = t + u.w * 1.71, sway = Math.sin(ph * 1.3), idle = carry ? 0 : 1 - walk, out = [.27, .3, .34][u.z];
    // the weight rests on one leg and the head tips the other way
    b.rotation.z = idle * (.035 + .014 * sway) + walk * .05 * Math.sin(beat); b.rotation.x = walk * .07; b.position.x = idle * (.022 + .006 * sway); b.position.y = u.y + walk * .014 * Math.abs(Math.cos(beat)); b.scale.y = 1 + (carry ? 0 : .007 * Math.sin(ph * 2));
    u.head.rotation.set(.03 * Math.sin(ph * .9) - wave * .06, Math.max(-.9, Math.min(.9, look)), idle * (-.07 - .03 * sway) - wave * .06); u.eyes.scale.y = Math.min(1, .08 + Math.abs(ph % (3.4 + u.w * .11) - .71) * 13);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, st = s * Math.sin(beat) * walk, leg = u.legs[i], arm = u.arms[i], e = arm.userData.e; leg.rotation.set(st * .62, s * .16 * (1 - walk), idle * (i ? .06 : -.02)); leg.userData.knee.rotation.x = Math.max(0, s * Math.cos(beat)) * .7 * walk;
      if (carry) {
        if (u.carry) continue; // two-link reach to the lower side rails, elbow down and out
        const A = .28, B = .3, to = V(s * .45, .805, .42).divideScalar(g.scale.x).sub(b.position).sub(arm.position), len = to.length(), ax = to.normalize(), bend = V(s * .46, -1, 0).projectOnPlane(ax).normalize(), al = Math.min(A, (len * len + A * A - B * B) / (2 * len)), el = ax.clone().multiplyScalar(al).addScaledVector(bend, Math.sqrt(Math.max(0, A * A - al * al))), dn = V(0, -1, 0);
        arm.quaternion.setFromUnitVectors(dn, el.clone().normalize()); e.quaternion.setFromUnitVectors(dn, ax.multiplyScalar(len).sub(el).normalize().applyQuaternion(arm.quaternion.clone().invert())); arm.scale.y = Math.max(1, len / (A + B)); continue;
      }
      const up = i ? wave : 0, h = i ? 0 : hold; arm.scale.y = 1; arm.rotation.set(-st * .6 - .05 - up * .35 - h * .3, 0, s * (out + .02 * sway + up * 1.75 - h * .06)); e.rotation.set(-.2 - Math.abs(st) * .3 - up * .2 - h * 1.35, h * .5, s * (-.1 + up * (.62 + .36 * Math.sin(t * 10.5))));
    }
    u.carry = carry;
  }
  const drop = g => { if (g && g.userData.mine) g.traverse(o => { if (o.isMesh && o.material === mat) o.geometry.dispose(); }); };
  return { person, pose, drop, N: cast.length };
} };
