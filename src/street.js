// The street outside: your building, the neighbours, the card shop across the road and the delivery van.
// Your front door is at z 0 and faces +z. The shop counter is at z 13 and faces back at you. Its own scene, so the room is never drawn with it.
(() => {
  const HOME = 0, SHOP = 13, ENDX = 14.6, LANE = 6.9, CURB = 4.72;
  // walls of the neighbours, tree kind and ground per city
  // five colours a city, everything else is a lighter or darker step of them: two walls, trim, roof, accent, then shade and evening light
  const step = (c, k) => { const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return f(c >> 16) << 16 | f(c >> 8 & 255) << 8 | f(c & 255); };
  const LOOK = [
    { pal: [0xc88a52, 0x8c4636, 0xe7d8be, 0x3b464e, 0x2d6e64, 0x7d70a0, 0xffb85c], mat: ['brick', 'plast', 'brick', 'brick', 'plast'], tree: 'round', walk: 0xa39a8a, road: 0x6d665f, way: 'cobb', leaf: [0x4f7a45, 0x68924e, 0x3d6640] },
    { pal: [0xdce6ee, 0x4d6d8a, 0xf7fafc, 0x243a4a, 0xb8323a, 0x6f8cc4, 0xffd28a], mat: ['wood', 'wood', 'brick', 'wood'], tree: 'pine', walk: 0xe6eef3, road: 0x707c88, way: 'road', leaf: [0x2f5a49, 0x3b6b55, 0x28503f], snow: 1 },
    { pal: [0xfaf3e3, 0x78cfc8, 0xfffdf7, 0xe26d47, 0xf4b93b, 0x7f9fd0, 0xff9d72], mat: ['plast'], tree: 'palm', walk: 0xeadbb8, road: 0xb9ab92, way: 'slab', leaf: [0x3d8a4f, 0x58a35c, 0x2f7a4a] },
    { pal: [0xdfab66, 0xa94e32, 0xf2d9b1, 0x6e3829, 0x1f4f96, 0x9a6c94, 0xff8c42], mat: ['plast'], tree: 'cactus', walk: 0xd9b27e, road: 0xb08558, way: 'slab', leaf: [0x5c7d4a, 0x6f8f55, 0x4b6b40] }];
  for (const L of LOOK) { const [a, b, t, r, x, shade, dusk] = L.pal; Object.assign(L, { wall: [a, b, step(a, -.13), step(b, .16), step(a, .22), step(b, -.16)], trim: [t, step(t, -.07)], tile: [r, step(r, .13), step(r, -.14)], aw: [x, step(b, -.28), step(r, .06), step(x, -.3), step(b, -.42)], accent: x, shade, dusk }); }
  // the first four stand next to your building and the card shop, the next four one door further
  const NAMES = [['BOOKS', 'LAUNDRY', 'BAKERY', 'NOODLES', 'HARDWARE', 'TEA', 'WOOL', 'JUICE'], ['WOOL', 'SKI HIRE', 'COCOA', 'BOOKS', 'SOUP', 'HARDWARE', 'BAKERY', 'TEA'], ['KITES', 'ICE POPS', 'SURF', 'JUICE', 'DIVE SHOP', 'NOODLES', 'LAUNDRY', 'BOOKS'], ['LAMPS', 'RUGS', 'TEA', 'DATES', 'HARDWARE', 'BAKERY', 'SOUP', 'LAUNDRY']], SPOT = k => k % 4 < 2 ? k % 4 * 4 + (k >> 2) : k * 3 % 8;

  window.HEStreet = { ENDX, create(T, { Std, sky, city, stage, cat, people, day0 = .5 }) {
    const L = LOOK[city], sc = new T.Scene(), V = (x, y, z) => new T.Vector3(x, y, z), solid = [], hits = [], own = []; let sink = own, into = sc, Q = {}; const keep = x => (sink.push(x), x); // sink and into change while your own building is redrawn
    let sd = 40 + city * 7 + stage; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd % 10000) / 10000; };
    // everything still is collected per shape and surface and drawn as a few instanced meshes. put('box:brick', ...)
    const squeeze = (kx, kz) => { const g = new T.BoxGeometry(1, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * kx, .5, p.getZ(i) * kz); g.computeVertexNormals(); return g; };
    const SH = { box: new T.BoxGeometry(1, 1, 1), cyl: new T.CylinderGeometry(.5, .5, 1, 12), rim: new T.TorusGeometry(.31,.027,5,20), cone: new T.ConeGeometry(.5, 1, 9), ball: new T.IcosahedronGeometry(.5, 1), gab: squeeze(0, 1), mans: squeeze(.95, .74), arc: new T.CylinderGeometry(.5, .5, 1, 18, 1, false, Math.PI / 2, Math.PI), dome: new T.SphereGeometry(.5, 20, 9, 0, Math.PI * 2, 0, Math.PI / 2) }, F = HEFacade.create(T, { Std, keep }); for (const k in SH) keep(SH[k]);
    const raw = (k, m, c) => { (Q[k] ||= []).push([m, c]); }, put = (k, w, h, d, x, y, z, c, rx = 0, ry = 0, rz = 0) => { (Q[k] ||= []).push([new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(w, h, d)), c]); };
    const box = (...a) => put('box', ...a), glass = (...a) => put('box:pane', ...a), glow = (...a) => put('box:bulb', ...a), LIT = 0xffffff, DARK = 0x54606c, tone = (c, f) => f < 0 ? new T.Color(c).multiplyScalar(1 + f).getHex() : new T.Color(c).lerp(new T.Color(0xffffff), f).getHex();
    const packBoards = [];
    // peek: the picture hangs a little behind the glass. 2 means a second picture under the first holds the shape of the window
    const board = (w, h, draw, x, y, z, ry, basic, peek) => { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w) * (peek === 2 ? 2 : 1); const t = keep(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; draw(c.getContext('2d'), c.width, c.height, () => t.needsUpdate = true); const m = new T.Mesh(keep(new T.PlaneGeometry(w, h)), keep(basic ? new T.MeshBasicMaterial({ map: t, toneMapped: false }) : new Std({ map: t }))); if (peek) HEFacade.peek(m.material, w, h, peek === 2); m.position.set(x, y, z); m.rotation.y = ry; into.add(m); return m; };
    const words = (s, bg, fg, font = 'Bahnschrift, "Segoe UI", sans-serif') => (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); let k = h * .66; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; do g.font = '700 ' + k + 'px ' + font; while (g.measureText(s).width > w * .88 && (k *= .93)); g.fillText(s, w / 2, h * .54); };
    const picture = src => (g, w, h, done) => { g.fillStyle = '#26303a'; g.fillRect(0, 0, w, h); const i = new Image(); i.onload = () => { const k = Math.max(w / i.width, h / i.height); g.drawImage(i, (w - i.width * k) / 2, (h - i.height * k) / 2, i.width * k, i.height * k); done(); }; i.src = src; };

    // ground: paving, a one-way street with parking on both sides, the crossing straight to the shop
    const floor = (k, w, d, x, z, y, c) => put('box:' + k, w, .1, d, x, y - .05, z, c);
    floor('pave', 110, 3.2, 0, 1.6, .03, L.walk); floor(L.way, 110, 7, 0, 6.7, 0, L.road); floor('pave', 110, 14, 0, 17.2, .03, L.walk); floor('pave', 110, 14, 0, -7, .02, L.walk);
    for (const z of [3.16, 10.24]) { for (let i = -45; i < 45; i++) box(1.18, .09, .2, i * 1.2, .015, z, tone(L.walk, i % 2 ? .22 : .16)); box(108, .012, .34, 0, .001, z + (z < 5 ? .26 : -.26), tone(L.road, -.22)); }
    const PAINT = [0xe4d6b8, 0xe2ebf2, 0xfffaf0, 0xf4ddb4][city], line = (...a) => put('box:worn', ...a); for (const z of [5.78, 8.02]) for (let x = -50; x < 50; x += 1.6) if (Math.abs(x + .4) > 4) line(.8, .012, .08, x, .004, z, PAINT); for (const x of [-8, -14, -20, 8, 14, 20]) for (const z of [4.4, 9.4]) line(.09, .012, 1.9, x, .004, z, PAINT);
    for (let i = 0; i < 6; i++) line([.52, .46, .55, .5, .44, .53][i], .012, 6.3, -2.35 + i * .94, .007, 6.7 + (i % 2 ? .08 : -.05), PAINT, 0, [.012, -.016, .008, -.01, .02, -.012][i]); for (const x of [16, -8.5, 34]) { line(1.5, .012, .13, x, .005, 6.9, PAINT); for (const s of [-1, 1]) line(.62, .012, .13, x - .55, .005, 6.9 + s * .2, PAINT, 0, s * .72); }
    for (const [x, z] of [[4.9, 6.9], [-13, 6.6]]) { put('cyl', .78, .014, .78, x, .004, z, 0x4b4f52); for (let i = 0; i < 4; i++) box(.5, .016, .05, x, .005, z - .2 + i * .13, 0x36393c); } for (const x of [-5.2, 11.5]) for (let i = 0; i < 6; i++) box(.05, .014, .3, x + i * .09, .004, 3.43, 0x202326);

    // what the weather leaves on the road: ploughed snow and wheel tracks, or sand blown against the kerb
    if (L.snow) { for (const z of [3.75, 9.65]) for (let i = 0; i < 46; i++) { const x = i * 1.9 - 43 + rnd(); if (Math.abs(x) > 3.1) put('ball', 1.7 + rnd() * 1.4, .34 + rnd() * .5, .9 + rnd() * .5, x, .02, z + (z < 5 ? -.14 : .14), 0xf4f9fd, 0, rnd()); } for (const [z, d] of [[4.35, .5], [5.35, .62], [6.7, .95], [8.05, .62], [9.05, .5]]) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) line(8.4, .01, d + rnd() * .1, s * (7.9 + i * 8.4), .003, z, 0xdfe8ef); }
    if (city === 3) for (let i = 0; i < 40; i++) { const x = i * 2.2 - 44 + rnd(), z = i % 2 ? 3.7 : 9.7; if (Math.abs(x) > 3.2) put('ball', 2 + rnd() * 2, .12 + rnd() * .12, .9 + rnd() * .7, x, .01, z, 0xe6bf86, 0, rnd()); }
    // A contrasting soldier course and inset drain frames at the kerbs.
    for(const z of [2.91,10.49]) {
      for(let j=-40;j<=40;j++) box(.388,.018,.26,j*.4,.035,z,tone(L.walk,j%4===0?-.24:-.13));
      for(const x of [-12.2,-4.05,7.45,14.3]) {
        const a=z<5?3.44:9.96;
        box(.88,.018,.31,x,.009,a,0x242934);
        for(let j=-4;j<=4;j++) box(.036,.02,.3,x+.09*j,.014,a,0x63676b);
      }
    }
    // ---- house parts. dir is the way the front faces: 1 for our side, -1 across the road
    const snowOn = (w, d, x, y, z) => L.snow && box(w, .09, d, x, y, z, 0xf6fbff);
    const win = (x, y, w, h, front, dir, o = {}) => { const t = o.trim ?? 0xefe9dc, on = o.on ?? rnd() > .42, Z = d => front + dir * d; box(w + .24, h + .22, .1, x, y, Z(0), tone(t, -.5)); for (const s of [-1, 1]) box(.15, h + .24, .24, x + s * (w / 2 + .07), y, Z(.09), t); if (!o.arch) box(w + .29, .15, .24, x, y + h / 2 + .07, Z(.09), t); glass(w, h, .06, x, y, Z(.07), on ? LIT : DARK); box(.085, h, .1, x, y, Z(.08), t); box(w, .085, .1, x, y + h * .14, Z(.08), t); box(w, .14, .02, x, y + h / 2 - .07, Z(.105), tone(L.shade, -.45)); box(w + .5, .15, .42, x, y - h / 2 - .12, Z(.16), tone(t, -.08)); snowOn(w + .4, .3, x, y - h / 2 - .02, Z(.13));
      if (o.arch) { put('arc', w + .32, .22, w + .32, x, y + h / 2, Z(-.02), t, Math.PI / 2); put('arc:pane', w, .06, w, x, y + h / 2, Z(.07), on ? LIT : DARK, Math.PI / 2); box(w, .05, .08, x, y + h / 2, Z(.076), t); } else { box(w + .42, .16, .2, x, y + h / 2 + .16, Z(.07), tone(t, -.05)); if (o.key) box(.2, .26, .24, x, y + h / 2 + .18, Z(.08), t); }
      if (o.shut) for (const s of [-1, 1]) { const X = x + s * (w / 2 + .33); box(.4, h + .1, .08, X, y, Z(.05), o.shut); for (let i = 0; i < 7; i++) box(.3, .035, .1, X, y - h / 2 + .12 + i * (h - .2) / 6, Z(.06), tone(o.shut, -.25)); }
      if (o.bloom) { box(w + .3, .24, .3, x, y - h / 2 + .04, Z(.3), 0x7a4a30); for (let i = 0; i < 6; i++) put('ball', .24, .22, .24, x - w / 2 + i * w / 5, y - h / 2 + .2, Z(.3 + (i % 2) * .07), L.snow ? 0xf6fbff : i % 2 ? 0x4f8a4a : [0xe2556a, 0xf2bd3d, 0xf4f0e6, 0xe58ad0][(i + (x * 3 | 0)) & 3]); } };
    const winAt = win;
    const rail = (x, y, z, w, dir, c) => { box(w, .09, .1, x, y + .92, z, c); box(w, .07, .07, x, y + .12, z, c); for (let i = 0, n = Math.round(w / .3); i <= n; i++) box(.06, .82, .05, x - w / 2 + i * w / n, y + .5, z, c); for (const s of [-1, 1]) { box(.09, .09, .8, x + s * w / 2, y + .92, z - dir * .4, c); for (let i = 0; i < 3; i++) box(.05, .82, .05, x + s * w / 2, y + .5, z - dir * (.12 + i * .26), c); } };
    const balcony = (x, y, w, front, dir, c, r) => { box(w, .14, .95, x, y, front + dir * .47, c); for (const s of [-1, 1]) box(.12, .36, .5, x + s * (w / 2 - .25), y - .22, front + dir * .22, tone(c, -.15)); rail(x, y + .06, front + dir * .9, w - .1, dir, r); snowOn(w, .95, x, y + .11, front + dir * .47); };
    const awning = (x, w, y, front, dir, c) => { const n = Math.round(w / .36) | 1; for (let i = 0; i < n; i++) { const X = x + (i + .5) * w / n - w / 2, k = i % 2 ? 0xf6f0e2 : c; box(w / n, .04, 1.1, X, y, front + dir * .52, k, dir * .42); box(w / n, .2, .03, X, y - .32, front + dir * 1.02, k); put('cyl', w / n, .03, .14, X, y - .42, front + dir * 1.02, k, Math.PI / 2); } for (const s of [-1, 1]) box(.03, .03, 1, x + s * w / 2, y - .24, front + dir * .5, 0x3a3f42); };
    const lampOn = (x, y, front, dir) => { box(.12, .22, .06, x, y, front + dir * .03, 0x23282b); box(.04, .04, .22, x, y + .08, front + dir * .14, 0x23282b); put('cone', .24, .16, .24, x, y + .1, front + dir * .26, 0x23282b); glow(.12, .16, .12, x, y - .04, front + dir * .26, 0xffe2a8); };
    const planter = (x, z) => { box(.46, .42, .46, x, .23, z, 0x8a5a3c); box(.52, .06, .52, x, .44, z, 0x6f452c); if (L.snow) { put('cone', .46, .9, .46, x, .9, z, L.leaf[0]); put('cone', .3, .34, .3, x, 1.24, z, 0xf6fbff); } else for (const [a, y, b, r] of [[0, .72, 0, .54], [.1, .95, .04, .36], [-.1, .84, -.06, .34]]) put('ball', r, r, r, x + a, y, z + b, L.leaf[r > .5 ? 0 : 1]); solid.push([x, z, .24, .24]); };
    const ac = (x, y, front, dir) => { box(.8, .52, .34, x, y, front + dir * .2, 0xdfe3e2); put('cyl', .4, .02, .4, x - .12, y, front + dir * .38, 0x4b535a, Math.PI / 2); for (let i = 0; i < 4; i++) box(.36, .015, .03, x - .12, y - .13 + i * .09, front + dir * .385, 0xaeb5b7); box(.5, .05, .3, x, y - .3, front + dir * .17, 0x7b8286); };
    const pipe = (x, h, front, dir, c) => { put('cyl', .1, h, .1, x, h / 2, front + dir * .09, c); for (let y = 1.4; y < h; y += 2.2) box(.18, .06, .14, x, y, front + dir * .07, c); };
    const cornice = (x, w, y, front, dir, t, deep = 1) => { box(w + .16, .18, .34 * deep, x, y - .42, front + dir * .1, tone(t, -.12)); for (let i = 0, n = Math.round(w / .7); i < n; i++) box(.3, .26, .34 * deep, x - w / 2 + (i + .5) * w / n, y - .24, front + dir * .14 * deep, t); box(w + .3, .16, .62 * deep, x, y - .06, front + dir * .14, t); box(w + .4, .08, .74 * deep, x, y + .05, front + dir * .14, tone(t, .2)); snowOn(w + .4, .74 * deep, x, y + .13, front + dir * .14); };
    const gableRoof = (x, w, y, gh, zc, dir, wallK, c, tile, trim) => { put('gab:' + wallK, w, gh, 6, x, y + gh / 2, zc, c); const a = Math.atan2(gh, w / 2), l = Math.hypot(gh, w / 2) + .42;
      for (const s of [-1, 1]) { const X = x + s * (w / 4 + .19 * Math.cos(a)), Y = y + gh / 2 - .19 * Math.sin(a), n = o => [X + s * Math.sin(a) * o, Y + Math.cos(a) * o]; let [p, q] = n(.08); put('box:roof', l, .16, 6.7, p, q, zc + dir * .16, tile, 0, 0, -s * a); [p, q] = n(0); box(l, .22, .12, p, q, zc + dir * 3.5, trim, 0, 0, -s * a); if (L.snow) { [p, q] = n(.2); box(l - .04, .12, 6.74, p, q, zc + dir * .16, 0xf6fbff, 0, 0, -s * a); } }
      box(.24, .14, 6.7, x, y + gh + .2, zc + dir * .16, L.snow ? 0xf6fbff : tone(tile, -.2)); if (L.snow) for (let i = 0; i < 9; i++) { const u = (i + .5) / 9 * 2 - 1, r = .2 + rnd() * .3; put('cone', .07, r, .07, x + u * w / 2, y + gh * (1 - Math.abs(u)) - .06 - r / 2, zc + dir * 3.53, 0xe4f3fb, Math.PI); } };
    const chimney = (x, y, z, h) => { put('box:brick', .8, h, .7, x, y + h / 2, z, 0x93523c); box(.96, .14, .86, x, y + h, z, 0x6d3f30); for (const s of [-.2, .2]) put('cyl', .2, .34, .2, x + s, y + h + .2, z, 0xb4694a); snowOn(.96, .86, x, y + h + .11, z); };
    const shopM = [];
    const INK = 0x2b2f38, WOOD = 0x8a5f3e, CLOTH = [L.wall[0], L.trim[0], L.tile[0], L.wall[3]], bird = (x, y, z, s = 1) => { put('ball', .3, .2, .19, x, y + .15, z, 0x8d93a3, 0, 0, s * .3); put('ball', .13, .14, .13, x + s * .13, y + .29, z, 0x6b7284); put('cone', .05, .09, .05, x + s * .22, y + .28, z, 0xe0a34a, 0, 0, -s * 1.57); box(.16, .05, .12, x - s * .17, y + .13, z, 0x6b7284, 0, 0, s * .35); };
    const puss = (x, y, z, s, c = INK) => { put('ball', .42, .5, .34, x, y + .24, z, c); put('ball', .3, .27, .28, x + s * .1, y + .56, z, c); for (const q of [-.09, .09]) put('cone', .1, .15, .08, x + s * .1 + q, y + .72, z, c); put('cyl', .08, .6, .08, x - s * .34, y + .12, z, c, 0, 0, 1.2 * s); };
    const ROOF = [
      (x, y, z, d) => { for (const a of [-.62, .62]) for (const b of [-.62, .62]) box(.13, 1.5, .13, x + a, y + .75, z + b, INK, 0, 0, a * .16); for (const s of [-1, 1]) box(1.7, .07, .07, x, y + .8, z + d * .66, INK, 0, 0, s * .75); box(1.8, .12, 1.8, x, y + 1.5, z, INK); put('cyl:wood', 1.85, 1.9, 1.85, x, y + 2.5, z, WOOD); for (const q of [1.85, 2.5, 3.15]) put('cyl', 1.92, .07, 1.92, x, y + q, z, INK); put('cone', 2.25, .95, 2.25, x, y + 3.9, z, L.tile[0]); snowOn(1.2, 1.2, x, y + 4, z); for (let i = 0; i < 9; i++) box(.34, .04, .04, x + .5, y + .3 + i * .33, z + d * .98, INK); for (const s of [-.17, .17]) box(.04, 2.2, .04, x + .5 + s, y + 1.5, z + d * .98, INK); bird(x - .3, y + 3.72, z + d * .75); },
      (x, y, z, d) => { box(2.4, .16, 1.8, x, y + .55, z, INK); for (const s of [-1, 1]) box(.12, .6, 1.5, x + s * .95, y + .3, z, INK); put('box:wood', 2.1, 1.25, 1.4, x, y + 1.25, z, L.wall[1]); put('gab:roof', 2.7, .95, 1.9, x, y + 2.35, z, L.tile[1 % L.tile.length]); for (let i = 0; i < 3; i++) { box(.44, .5, .05, x - .62 + i * .62, y + 1.35, z + d * .71, INK); box(.5, .05, .24, x - .62 + i * .62, y + 1.06, z + d * .8, L.trim[0]); } bird(x - .62, y + 1.08, z + d * .84, -1); bird(x + .2, y + 2.78, z + d * .2); bird(x + 1.5, y + .02, z + d * .5, -1); },
      (x, y, z, d) => { for (const s of [-1, 1]) { box(.1, 1.9, .1, x + s * 1.9, y + .95, z, WOOD, 0, 0, s * -.09); box(.7, .08, .08, x + s * 1.86, y + 1.8, z, WOOD); } for (let i = 0; i < 6; i++) { const u = i / 5 * 2 - 1, q = y + 1.55 + u * u * .22, h = [.75, .5, .95, .62, .8, .45][i]; box(.62, .025, .025, x + u * 1.55, q + .02, z, 0xf4efe2, 0, 0, u * .22); box([.5, .3, .56, .44, .34, .5][i], h, .035, x + u * 1.5, q - h / 2, z + d * .02 * i, CLOTH[i % 4], d * .14, 0, u * .1); } },
      (x, y, z, d) => { box(.07, 3.6, .07, x, y + 1.8, z, INK, 0, 0, .07); for (let i = 0; i < 5; i++) box(1.5 - i * .22, .045, .045, x - .13 - i * .02, y + 2.1 + i * .3, z, INK, 0, 0, .07); put('dome', .95, .7, .95, x + .95, y + .75, z, 0xd9d6cc, 0, 0, -d * .2 - 1); box(.08, .8, .08, x + .95, y + .4, z, INK); puss(x - .95, y, z + d * .3, 1); },
      (x, y, z, d) => { put('box:wood', 2, .5, 1, x, y + .25, z, WOOD); for (let i = 0; i < 6; i++) put('ball', .5, .62 + i % 3 * .22, .5, x - .8 + i * .32, y + .72, z, L.snow ? 0xf6fbff : L.leaf[i % 3]); box(.09, 2, .09, x + 1.6, y + 1, z, WOOD); put('cone', 2.1, .6, 2.1, x + 1.6, y + 2.2, z, CLOTH[2], 0, 0, .12); box(.62, .06, .5, x + 1.5, y + .5, z + d * .2, WOOD); box(.62, .6, .06, x + 1.5, y + .8, z - d * .1, WOOD, d * -.25); }];
    // flat roofs get one big thing and a small one, steep ones a weather vane or somebody on the ridge
    const attic = (x, w, H, zc, dir, k, flat, ridge, trim) => { const z = zc + dir * 1.55; if (flat) { const side = k % 2 ? 1 : -1; ROOF[(k * 2 + city) % 5](x + side * w * .23, H + .1, z, dir); if (k % 2) ROOF[3](x - side * w * .27, H + .1, z - dir * .5, dir); else { box(.62, .8, .62, x - side * w * .3, H + .4, z, trim); put('cone', .9, .4, .9, x - side * w * .3, H + 1.05, z, INK); } }
      else if (ridge) { const y = H + ridge + .26, f = zc + dir * 3.2; if (k % 2) { box(.07, 1.5, .07, x, y + .7, f, INK); box(1.15, .06, .06, x, y + 1.05, f, INK); put('cone', .3, .4, .1, x + .68, y + 1.05, f, 0xe0ae62, 0, 0, -1.57); box(.3, .3, .05, x - .52, y + 1.05, f, 0xe0ae62, 0, 0, .785); bird(x + .02, y + 1.42, f); } else puss(x, y - .02, f - dir * .6, k % 4 ? -1 : 1); }
      else { box(.07, 2.1, .07, x - w * .2, H + 3.6, zc, INK, 0, 0, -.08); for (let i = 0; i < 4; i++) box(1.1 - i * .2, .045, .045, x - w * .2 + .1, H + 3.8 + i * .22, zc, INK); bird(x + w * .08, H + 2.92, zc + dir * 1.9, -1); } };
    // src/shops.js can draw the shop fronts and the card shop with the same helpers
    const shops = window.HEShops && window.HEShops.create({ T, sc, L, city, SHOP, HOME, rnd, put, box, glass, glow, LIT, DARK, tone, board, words, picture, snowOn, win, rail, awning, lampOn, planter, cornice, chimney, solid, own, keep, cat, shopM });

    // a neighbour: a shop at street level and flats above, built the way each city builds
    const house = (x, w, fl, side, c, name, k) => {
      const dir = side < 0 ? 1 : -1, setback = [.12, .58, .24, .88, .35][k % 5],
        front = (side < 0 ? HOME : SHOP) - dir * setback, FH = Array.from({ length: fl }, (_, i) => [2.95, 2.62, 2.35, 2.2][i] + (k * 7 % 5 - 2) * .06), up = 3.5, FY = j => FH.slice(0, j).reduce((a, b) => a + b, up), H = FY(fl), zc = front - dir * 3, mat = L.mat[k % L.mat.length], trim = L.trim[k % L.trim.length], aw = L.aw[k % 5], deep = tone(aw, -.42), Z = d => front + dir * d, style = k % 3;
      put('box:' + mat, w, H, 6, x, H / 2, zc, c);
      const gx = x - w * .15, gw = w * .52, dx = x + w * .32;
      let crown = null; if (shops && shops.front) crown = shops.front({ name, x, w, dir, side, front, Z, aw, deep, trim, k, style });
      else {
      // shop front: posts, a board with the name, a low wall, glass with the goods behind it, and the door
      box(w - .1, .62, .22, x, 3.06, Z(.08), aw); box(w, .1, .42, x, 3.42, Z(.14), tone(aw, .25)); box(w, .06, .32, x, 2.72, Z(.12), deep); snowOn(w, .42, x, 3.5, Z(.14)); for (const X of [x - w / 2 + .19, gx + gw / 2 + .16, x + w / 2 - .19]) { box(.26, 2.74, .2, X, 1.37, Z(.08), aw); box(.32, .3, .26, X, .15, Z(.09), deep); box(.16, 1.7, .03, X, 1.5, Z(.19), tone(aw, .14)); }
      box(gw + .1, .52, .14, gx, .27, Z(.05), deep); for (let i = 0; i < 3; i++) box(gw / 3 - .18, .3, .03, gx - gw / 3 + i * gw / 3, .28, Z(.13), aw); box(gw + .1, .08, .26, gx, .56, Z(.1), tone(aw, .25)); shopM.push(board(gw, 2.1, HEFacade.inside(name, 91 + k * 37), gx, 1.64, Z(.05), dir > 0 ? 0 : Math.PI, true, 1).material); for (let i = 1; i < 3; i++) box(.05, 2.1, .1, gx - gw / 2 + gw * i / 3, 1.64, Z(.07), aw); box(gw, .05, .1, gx, 2.24, Z(.07), aw);
      box(1.3, 2.7, .1, dx, 1.35, Z(0), deep); box(.98, 2.16, .08, dx, 1.1, Z(.06), tone(aw, .08)); glass(.62, 1.15, .05, dx, 1.42, Z(.09), LIT); box(.62, .4, .04, dx, .42, Z(.11), deep); glass(.98, .3, .05, dx, 2.42, Z(.06), LIT); put('ball', .09, .09, .09, dx - .38, 1.08, Z(.15), 0xe8d9a8); box(1.4, .1, .5, dx, .06, Z(.26), tone(L.walk, -.2)); box(.34, .2, .02, dx, 1.7, Z(.125), 0xf6f0e2);
      board(Math.min(w - 1, 3.6), .5, words(name, '#' + new T.Color(aw).getHexString(), '#fff3dc'), gx, 3.06, Z(.2), side < 0 ? 0 : Math.PI); if (style === 1 || city === 2) awning(gx, gw + .4, 2.62, front, dir, aw); else for (const s of [-.3, .3]) lampOn(gx + s * gw, 3.5, Z(.12), dir);
      { const X = x + w / 2 - .5; box(.05, .05, .95, X, 4.15, Z(.5), 0x23282b); box(.07, .6, .7, X, 3.78, Z(.62), deep); for (const s of [-1, 1]) box(.02, .44, .52, X + s * .04, 3.78, Z(.62), 0xf0dfb4); put('ball', .2, .2, .2, X, 3.78, Z(.62), aw); }
      }
      if (k % 2) planter(dx - .95, Z(.5 + setback));
      pipe(x - w / 2 + .12, H, front, dir, tone(c, -.35)); if (mat !== 'wood') for (let y = up + .3, i = 0; y < H - .5; y += .42, i++) for (const s of [-1, 1]) box(i % 2 ? .3 : .44, .34, .1, x + s * (w / 2 - (i % 2 ? .15 : .22)), y, Z(0), trim); else for (const s of [-1, 1]) box(.2, H - up, .1, x + s * (w / 2 - .1), (H + up) / 2, Z(.01), trim);
      // Recessed entrances and the characteristic joinery of each district.
      if (setback > .4) {
        box(1.72,.065,.85,dx,.064,Z(.44),tone(L.walk,-.14));
        box(1.55,.1,.53,dx,.13,Z(.28),trim);
      }
      if (city === 1) {
        for (let j=0;j<=fl;j++) box(w,.18,.22,x,FY(j),Z(.08),0x633e32);
        for (const u of [-1,1]) for (let j=0;j<fl;j++)
          box(.14,FH[j]*1.05,.16,x+u*(w/2-.58),FY(j)+FH[j]/2,Z(.09),0x744739,0,0,u*.32);
      } else if (city === 2) {
        for (let j=0;j<3;j++) box(w+.12,.075,.32,x,H-.2-j*.14,Z(.12),j===1?aw:trim);
        if (style===2) for (const u of [-1,0,1]) box(.21,1.55-Math.abs(u)*.46,.24,x+u*.29,H+.88,Z(.17),trim);
      } else if (city === 3) {
        for (let j=0;j<2;j++) box(w,.095,.2,x,3.56+j*.19,Z(.12),j?L.accent:trim);
        for(let j=0;j<13;j++) box(.17,.17,.08,x+(j-6)*w/14,3.67,Z(.23),j%2?0xe4a251:0xffe6af,0,0,.785);
      } else if (style!==1) balcony(x,3.63,w-.86,front,dir,trim,0x304448);
      if ((city===0 || city===2) && Math.abs(x)<18) {
        for(let j=0;j<5;j++) for(let i=0;i<9-j%3*3;i++) {
          const a=x-w/2+.18+j*.14+.09*Math.sin(i+j);
          put('ball',.34,.39,.23,a,3.64-i*.21,Z(.32),L.leaf[(i+j)%3]);
          if ((i+j)%4===1) put('ball',.14,.14,.13,a+.08,3.68-i*.21,Z(.44),city===2?0xe64b87:0xffcd7c);
        }
      }
      // flats
      const n = Math.max(2, Math.round((w - 1) / (city === 2 ? 2.3 : 2))), shut = [L.accent, L.tile[0], L.aw[1], L.aw[3]][k % 4], X = i => x + (i + .5) * (w - .9) / n - (w - .9) / 2;
      for (let f = 0; f < fl; f++) { const b0 = FY(f), hh = FH[f], z0 = [1, .88, 1.13, .94][(k + f) % 4], y = b0 + hh * .53, win = (X, Y, W, G, ...r) => k % 8 === 4 && f === 1 - (fl < 2) && X < x - w / 5 ? (put('box:brick', W + .16, G + .1, .1, X, Y, Z(.02), tone(c, -.3)), box(W + .5, .16, .3, X, Y - G / 2 - .1, Z(.1), tone(trim, -.2))) : crown && X + W / 2 > crown.x0 && X - W / 2 < crown.x1 && Y - G / 2 < crown.top ? 0 : winAt(X, Y, W * z0, G * hh / 2.75, ...r); if (f) box(w + .06, .12, .12, x, b0, Z(.02), trim);
        if (city === 2 && style !== 2) { for (let i = 0; i < n; i++) win(X(i), y - .18, .95, 1.9, front, dir, { trim, shut: style ? shut : 0 }); if (style) for (let i = 0; i < n; i++) balcony(X(i), b0 + .06, 1.75, front, dir, trim, 0xf6f4ec); else balcony(x, b0 + .06, w - .6, front, dir, trim, shut); }
        else if (city === 3) { for (let i = 0; i < n; i++) if (style === 1 && i === (n >> 1) && f === fl - 1) { const q = X(i); box(1.5, 1.95, .7, q, y, Z(.35), 0x7a4a2c); glass(1.24, 1.5, .04, q, y, Z(.71), LIT); for (let a = 0; a < 7; a++) { box(.04, 1.5, .05, q - .6 + a * .2, y, Z(.73), 0x5f3820); box(1.24, .04, .05, q, y - .7 + a * .23, Z(.73), 0x5f3820); } box(1.7, .12, .86, q, y + 1.02, Z(.38), 0x5f3820); box(1.7, .12, .86, q, y - 1.02, Z(.38), 0x5f3820); } else win(X(i), y - .1, .86, 1.15, front, dir, { trim, arch: 1, bloom: !f && i === 0 }); }
        else for (let i = 0; i < n; i++) { if (city === 1 && style === 1 && i === 0 && f === 0) { balcony(X(i), up + .06, 1.9, front, dir, 0x8a5a36, 0x7a4a2c); win(X(i), y - .18, .95, 1.9, front, dir, { trim }); } else win(X(i), y, .92, 1.45, front, dir, { trim, key: city === 0 && mat === 'brick', shut: style === 0 ? shut : 0, bloom: (i + f + k) % 3 === 0 }); } }
      if (city > 1 && w > 7.2) ac(x + w / 2 - 1.1, up + .7, front, dir);
      // roofs
      const tile = L.tile[k % L.tile.length];
      if (city === 0) {
        if (style === 0) { cornice(x, w, H, front, dir, trim); put('mans:roof', w + .5, 2.7, 6.5, x, H + 1.45, zc, tile); box(w * .95 + .5, .18, 4.9, x, H + 2.84, zc, tone(tile, -.3)); for (let i = 0; i < n; i++) { const q = X(i); box(1.12, 1.35, 1, q, H + .95, Z(-.42), trim); glass(.72, .95, .05, q, H + .95, Z(.1), rnd() > .5 ? LIT : DARK); box(.04, .95, .07, q, H + .95, Z(.11), trim); put('gab', 1.4, .45, 1.2, q, H + 1.84, Z(-.4), tone(tile, -.2)); } chimney(x + w * .3, H + 2.2, zc, 1.9); }
        else if (style === 1) { cornice(x, w, H, front, dir, trim, 1.2); box(w, .6, .3, x, H + .35, Z(-.15), c); box(w + .1, .1, .42, x, H + .68, Z(-.15), trim); box(w * .34, .7, .34, x, H + .9, Z(-.15), c); put('gab', w * .4, .5, .42, x, H + 1.5, Z(-.15), trim); chimney(x - w * .3, H, zc, 1.9); }
        else { gableRoof(x, w, H, w * .5, zc, dir, mat, c, tile, trim); winAt(x, H + w * .17, .8, 1, front, dir, { trim, arch: 1 }); chimney(x + w * .28, H + .3, zc, 2.4); } }
      else if (city === 1) { if (style === 2) { cornice(x, w, H, front, dir, trim); snowOn(w, 6, x, H + .1, zc); chimney(x + w * .3, H, zc, 1.8); } else { gableRoof(x, w, H, w * .62, zc, dir, mat, c, tile, trim); winAt(x, H + w * .2, .9, 1.1, front, dir, { trim, shut: style ? 0 : shut, on: 1 }); chimney(x + w * .27, H + 1, zc, 3.4); } }
      else if (city === 2) { if (style === 1) { put('mans:roof', w + 1.1, 1.9, 7.4, x, H + 1, zc, tile); box(w + .74, .12, 7.04, x, H + .02, zc, trim); } else { box(w + .3, .2, .7, x, H - .02, Z(.12), trim); box(w, .34, .24, x, H + .22, Z(-.1), c); for (let i = 0, m = Math.round(w / .5); i < m; i++) put('cyl', .16, .5, .16, x - w / 2 + (i + .5) * w / m, H + .62, Z(-.1), trim); box(w + .1, .12, .34, x, H + .9, Z(-.1), trim); if (style === 2) put('cyl', 2.4, .3, 2.4, x, H + .9, Z(-.12), c, Math.PI / 2); box(1.7, 1.2, 1.4, x + w * .2, H + .6, zc, tone(c, .2)); } }
      else { box(w + .1, .7, .4, x, H + .28, Z(-.16), c); box(w + .16, .1, .5, x, H + .66, Z(-.16), tone(c, .25)); for (let i = 0, m = Math.round(w / .9); i < m; i++) put('cyl', .17, .75, .17, x - w / 2 + (i + .5) * w / m, H - .35, Z(.22), 0x6b4327, Math.PI / 2);
        if (style === 0) { put('cyl', 3.2, .7, 3.2, x, H + .5, zc, tone(c, .2)); put('dome', 3.2, 3.2, 3.2, x, H + .85, zc, L.tile[1]); put('cyl', .06, .7, .06, x, H + 2.7, zc, 0xe8c04a); put('ball', .2, .2, .2, x, H + 2.75, zc, 0xe8c04a); } else if (style === 1) { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(.7 - i * .2, .24, .4, x + s * (w / 2 - .35 + i * .1), H + .8 + i * .24, Z(-.16), c); box(2, 1.5, 2, x + w * .2, H + .75, zc, tone(c, .15)); } else { put('cyl', 1.3, 1.5, 1.3, x - w * .25, H + 1.5, zc, 0x8a5a3c); put('cone', 1.6, .6, 1.6, x - w * .25, H + 2.55, zc, 0x6b4327); for (const [a, b] of [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]]) box(.1, .8, .1, x - w * .25 + a, H + .4, zc + b, 0x5a3a24); } }
      attic(x, w, H, zc, dir, k, city === 0 ? style === 1 : city === 1 ? style === 2 : city === 2 ? style !== 1 : true, city === 0 && style === 2 ? w * .5 : city === 1 && style !== 2 ? w * .62 : 0, trim); };

    // your own building
    const wide = [9, 11, 15, 13][stage];
    if (stage === 0) {
      const c = [0xe2c79a, 0xa9c3d3, 0xf3d9ac, 0xd08a58][city], tile = L.tile[0], t = 0xf6f1e4, mat = city === 3 ? 'plast' : 'wood'; put('box:' + mat, wide, 3.1, 6, 0, 1.55, -3, c); put('box:brick', wide + .1, .5, 6.1, 0, .25, -3, L.snow ? 0x7b858c : 0x8d7f72); gableRoof(0, wide, 3.1, 1.9, -3, 1, mat, c, tile, t); for (const s of [-1, 1]) { box(.24, 3.1, .12, s * (wide / 2 - .1), 1.55, .03, t); pipe(s * (wide / 2 - .3), 3, 0, 1, 0xdad5c8); } box(wide + .1, .14, .14, 0, 3.08, .05, t);
      put('cyl', .98, .1, .98, 0, 4.05, .04, t, Math.PI / 2); put('cyl:pane', .76, .06, .76, 0, 4.05, .09, LIT, Math.PI / 2); box(.05, .76, .05, 0, 4.05, .12, t); box(.76, .05, .05, 0, 4.05, .12, t);
      box(3.1, 2.68, .14, 0, 1.34, .03, t); box(2.7, 2.42, .1, 0, 1.21, .06, 0x5c4032); for (let i = 0; i < 4; i++) { box(2.56, .56, .08, 0, .33 + i * .59, .11, 0x3f6f78); for (let q = 0; q < 4; q++) if (i === 3) glass(.48, .34, .04, -.93 + q * .62, .33 + i * .59, .145, LIT); else { box(.52, .4, .03, -.93 + q * .62, .33 + i * .59, .15, 0x35606a); box(.42, .3, .03, -.93 + q * .62, .33 + i * .59, .165, 0x4a7f89); } } box(.34, .06, .08, 0, .56, .2, 0xe8d9a8);
      for (const s of [-1, 1]) { win(s * 3.05, 1.85, 1.05, 1.25, 0, 1, { trim: t, shut: 0x3f6f78, bloom: 1, on: s > 0 }); lampOn(s * 1.86, 2.2, .02, 1); planter(s * 1.95, .5); } box(1, .34, .05, 0, 2.86, .13, 0x23282b); board(.9, .26, words('No. 12', '#23282b', '#ffd98a'), 0, 2.86, .16, 0); chimney(-3, 3.5, -4, 1.9);
      const a = Math.atan2(1.9, wide / 2), up = L.snow ? .36 : .24; for (let i = 0; i < 6; i++) { const u = 1.1 + (i % 3) * 1.12, z = -1.3 - (i / 3 | 0) * 1.8; box(1.02, .06, 1.6, u, 5 - u * Math.tan(a) + up, z, 0x1d3350, 0, 0, -a); box(.03, .08, 1.6, u, 5 - u * Math.tan(a) + up, z, 0x6f8ba6, 0, 0, -a); }
    } else if (stage === 1) {
      const c = [0xa9503a, 0xb03038, step(0xf4b93b, .3), step(0xf2d9b1, .1)][city], t = city === 3 ? L.accent : L.trim[0], h = 13.4, M = ['box:brick', 'box:wood', 'box:plast', 'box:plast'][city]; put(M, wide, h, 6, 0, h / 2, -3, c); put('box:brick', wide + .1, .7, 6.1, 0, .35, -3, tone(c, -.35)); box(wide + .2, .34, .3, 0, 3.92, .08, t);
      if (city === 0) { cornice(0, wide, h + .3, 0, 1, t, 1.5); for (const X of [-5.3, -2.6, 0, 2.6, 5.3]) { put(M, .42, h - 4, .22, X, (h + 4) / 2 - .2, .08, tone(c, -.12)); box(.52, .22, .32, X, h - .55, .1, t); } }
      else if (city === 1) { gableRoof(0, wide, h, 6.2, -3, 1, M.slice(4), c, L.tile[0], t); for (const X of [-5.35, 5.35]) box(.3, h - 4, .2, X, (h + 4) / 2, .06, t); for (const y of [7.05, 10.05, 13.2]) box(wide + .2, .26, .24, 0, y, .08, t); for (const s of [-1, 1]) box(.24, 5.6, .16, s * 1.55, h + 2.3, .12, t, 0, 0, s * .55); win(0, h + 2, 1.3, 1.7, 0, 1, { trim: t, on: 1 }); }
      else if (city === 2) { box(wide + .2, .8, .4, 0, h + .3, -.12, c); for (const [w, q] of [[7.6, 1.1], [5, 1.8], [2.4, 2.5]]) box(w, .8, .36, 0, h + q, -.12, c); for (const [w, q] of [[wide + .4, .72], [7.9, 1.53], [5.3, 2.23], [2.7, 2.93]]) box(w, .16, .56, 0, h + q, -.1, t); put('cyl:pane', 1.1, .1, 1.1, 0, h + 1.5, .1, LIT, Math.PI / 2); put('cyl', 1.4, .2, 1.4, 0, h + 1.5, .02, t, Math.PI / 2); }
      else { box(wide + .1, .5, .5, 0, h + .2, -.1, c); for (let i = 0; i < 8; i++) { box(.85, .8 + i % 2 * .25, .46, -5 + i * 1.43, h + .8, -.1, c); box(1, .14, .6, -5 + i * 1.43, h + 1.27 + i % 2 * .25, -.1, t); } for (let i = 0; i < 9; i++) put('cyl', .2, 1.1, .2, -5 + i * 1.25, h - .7, .3, WOOD, Math.PI / 2); put('box:plast', 2, 4.6, 2, -3.6, h + 2.3, -3, c); for (let i = -1; i < 2; i++) box(.36, 1.9, 2.1, -3.6 + i * .6, h + 3.2, -3, INK); box(2.4, .3, 2.4, -3.6, h + 4.6, -3, t); }
      for (let f = 0; f < 3; f++) for (let i = 0; i < 4; i++) { const x = -3.95 + i * 2.63, y = 5.5 + f * 3, on = (i * 5 + f * 3) % 7 > 1, H = city > 1 ? 1.8 : 2.2; if (city === 3 && f === 1 && i === 2) { box(2.3, 2.5, .9, x, y, .45, WOOD); glass(2, 2, .04, x, y, .91, LIT); for (let a = 0; a < 7; a++) { box(.07, 2, .06, x - .9 + a * .3, y, .94, 0x4a2d1c); box(2, .07, .06, x, y - .9 + a * .3, .94, 0x4a2d1c); } box(2.6, .2, 1.1, x, y + 1.3, .5, 0x4a2d1c); box(2.6, .2, 1.1, x, y - 1.3, .5, 0x4a2d1c); continue; }
        box(2, H + .14, .1, x, y, -.02, 0x1d2226); glass(1.72, H - .1, .05, x, y, .05, on ? LIT : DARK); for (const s of [-1, 1]) box(.17, H + .2, .26, x + s * .94, y, .09, 0x2a3035); for (const s of [-.29, .29]) box(.1, H, .1, x + s, y, .09, 0x2a3035); for (const s of [-.35, .35]) box(1.8, .1, .1, x, y + s, .09, 0x2a3035);
        if (city > 1) { put('arc', 2.5, .2, 2.5, x, y + H / 2, -.02, t, Math.PI / 2); put('arc', 2.06, .24, 2.06, x, y + H / 2, .02, 0x2a3035, Math.PI / 2); put('arc:pane', 1.74, .06, 1.74, x, y + H / 2, .12, on ? LIT : DARK, Math.PI / 2); box(1.9, .13, .14, x, y + H / 2, .12, 0x2a3035); for (const a of [-1, 0, 1]) box(.08, .84, .08, x - Math.sin(a * .8) * .42, y + H / 2 + Math.cos(a * .8) * .42, .13, 0x2a3035, 0, 0, a * .8); } else { box(1.95, .17, .28, x, y + H / 2 + .02, .09, 0x2a3035); if (!city) for (let q = -3; q <= 3; q++) box(.28, .42, .16, x + q * .31, y + 1.33, .05, q ? tone(c, q % 2 ? -.2 : -.08) : t, 0, 0, -q * .06); else for (const s of [-1, 1]) box(.42, H, .1, x + s * 1.2, y, .06, t); }
        box(2.25, .2, .5, x, y - H / 2 - .1, .16, t); snowOn(2.25, .5, x, y - H / 2 + .03, .16);
        if ((i + f) % 3 === 1) { box(1.7, .28, .34, x, y - H / 2 + .1, .32, 0x6f452c); for (let q = 0; q < 6; q++) put('ball', .34, .34, .32, x - .7 + q * .28, y - H / 2 + .32, .34, L.snow ? 0xf6fbff : L.leaf[q % 3]); } }
      box(3.9, 3.5, .16, 0, 1.75, .02, t); box(3.5, 3.24, .12, 0, 1.62, .06, 0x23282b); for (const s of [-1, 1]) { box(1.62, 2.66, .1, s * .84, 1.36, .11, 0x7a5236); for (const y of [.62, 1.62]) box(1.24, .74, .04, s * .84, y, .165, 0x65422b); glass(1.24, .42, .04, s * .84, 2.36, .165, LIT); box(.05, .6, .1, s * .16, 1.3, .2, 0xe8d9a8); } box(4.4, .12, 1.3, 0, 3.6, .62, 0x23282b); glow(4.2, .03, .05, 0, 3.52, 1.22, 0xffd98a); snowOn(4.4, 1.3, 0, 3.7, .62);
      for (const s of [-1, 1]) { win(s * 3.75, 1.95, 1.7, 1.7, 0, 1, { trim: 0x23282b, on: 1 }); lampOn(s * 2.35, 2.5, .1, 1); planter(s * 2.5, .55); }
      if (city === 1 || city === 2) balcony(0, 7.12, city === 1 ? wide - .4 : 5.2, 0, 1, city === 1 ? WOOD : t, city === 1 ? 0x5a3d2b : L.accent); if (!city) { const X = 4.35; for (let f = 0; f < 3; f++) { const y = 4.35 + f * 3; box(2, .07, 1, X, y, .62, 0x2b3136); rail(X, y, 1.1, 2, 1, 0x2b3136); if (f < 2) { for (let i = 0; i < 10; i++) box(.5, .04, .18, X - .6 + i * .13, y + .3 + i * .28, .62, 0x3a4146); for (const s of [-.27, .27]) box(.05, 3.3, .05, X - .02, y + 1.55, .62 + s, 0x2b3136, 0, 0, -.43); } } }
      box(.16, 3.6, .9, -5.2, 7, .6, 0x1b1f22); for (const s of [-1, 1]) [...'HASH'].forEach((l, i) => board(.72, .8, words(l, '#1b1f22', '#ffd24a'), -5.2 + s * .09, 8.3 - i * .86, .6, s * Math.PI / 2, true)); glow(.05, 3.6, .04, -5.2, 7, 1.07, 0xffd24a);
    } else if (stage === 2) {
      const c = [0x5c6a76, 0x7f97a8, 0x7fb4b6, 0xb98a64][city], h = 8.6, d = 0x2b343d; put('box:metal', wide, h, 6, 0, h / 2, -3, c); put('box:plast', wide + .1, 1.1, 6.1, 0, .55, -3, 0x8b9196); box(wide + .3, .5, 6.3, 0, h + .1, -2.9, d); snowOn(wide + .3, 6.3, 0, h + .4, -2.9); glow(wide - .4, .1, .06, 0, 6, .1, 0x7df9ff); for (const X of [-7.4, -2.95, 2.95, 7.4]) box(.24, h, .22, X, h / 2, .06, d);
      box(7.9, 1.5, .24, 0, 7.15, .06, 0x10161b); for (const [w2, h2, x2, y2] of [[7.9, .05, 0, 7.92], [7.9, .05, 0, 6.38], [.05, 1.58, 3.95, 7.15], [.05, 1.58, -3.95, 7.15]]) glow(w2, h2, .05, x2, y2, .2, 0x7df9ff);
      box(5, 4.4, .12, 0, 2.2, .06, d); for (let i = 0; i < 12; i++) box(4.4, .3, .08, 0, .22 + i * .345, .13, i % 2 ? 0xaab4bc : 0x98a3ac); for (let i = 0; i < 6; i++) glass(.5, .2, .03, -1.75 + i * .7, 2.98, .18, LIT); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) box(.24, .4, .12, s * 2.36, .24 + i * .42, .14, i % 2 ? 0x23282b : 0xf2bd3d); box(5.4, .16, 1.5, 0, 4.6, .7, d); glow(5, .03, .08, 0, 4.5, 1.36, 0xeafcff); snowOn(5.4, 1.5, 0, 4.72, .7); for (const s of [-1, 1]) { put('cyl', .24, 1, .24, s * 2.9, .5, 1.1, 0xf2bd3d); put('cyl', .25, .16, .25, s * 2.9, .62, 1.1, 0x23282b); solid.push([s * 2.9, 1.1, .14, .14]); }
      for (const s of [-1, 1]) for (let i = 0; i < 2; i++) win(s * (4.3 + i * 2), 4, 1.5, 1.1, 0, 1, { trim: d, on: i ^ (s > 0) }); { const X = 5.2; box(1.2, 2.3, .12, X, 1.15, .08, d); box(.98, 2.1, .08, X, 1.05, .13, 0x3f6f78); glass(.4, .5, .04, X, 1.6, .18, LIT); box(.1, .1, .1, X + .38, 1, .2, 0xc6ccd0); lampOn(X, 2.6, .1, 1); box(.26, .36, .06, X + .85, 1.3, .1, 0x23282b); glow(.1, .06, .03, X + .85, 1.38, .14, 0x7dff9a); }
      for (const X of [-6.4, -5, -3.7]) { box(1.1, 1.1, .16, X, 1.9, .08, d); put('cyl', .96, .1, .96, X, 1.9, .14, 0x14181b, Math.PI / 2); for (let i = 0; i < 4; i++) box(.86, .12, .03, X, 1.9, .2, 0x8a949b, 0, 0, i * .785); put('cyl', .22, .05, .22, X, 1.9, .22, 0xc6ccd0, Math.PI / 2); for (let i = 0; i < 4; i++) put('cyl', .16, 1.3, .16, X - .3 + i * .2, .65, .2, [0x4b6f9a, 0xb5653a][i % 2]); }
      for (const X of [-5.5, -2.6, 2.4, 5.4]) { box(2, 1.1, 2, X, h + .9, -1.6, 0xaab4bc); for (let i = 0; i < 5; i++) box(1.8, .07, .04, X, h + .55 + i * .17, -.58, 0x5b656d); put('cyl', 1.2, .14, 1.2, X, h + 1.5, -1.6, 0x4b535a); } put('cyl', .1, 3.6, .1, 0, h + 1.9, -2, 0xc6ccd0); for (let i = 0; i < 3; i++) box(1.1 - i * .3, .05, .05, 0, h + 2.4 + i * .5, -2, 0xc6ccd0); glow(.14, .14, .14, 0, h + 3.75, -2, 0xff4a3a);
    } else { // the tower: a tall lobby, twelve floors of glass and your floor on top, lit all around
      const c = [0x4c5d6b, 0x64788a, 0xe9e2d2, 0xc79a72][city], d = 0x20262b, fl = 12, lob = 5.4, st = 3, h = lob + fl * st, top = h + 3.6; box(wide, h, 6, 0, h / 2, -3.12, d); box(wide + .5, .5, 6.5, 0, lob, -2.9, c); box(wide + .3, .32, 6.3, 0, h, -2.95, c);
      for (let f = 0; f < fl; f++) { const y = lob + .3 + (f + .5) * st - .05; box(wide + .1, .3, .3, 0, lob + .2 + f * st, .02, c); for (let i = 0; i < 8; i++) glass(1.44, st - .5, .06, -5.46 + i * 1.56, y + .05, .02, (i * 5 + f * 7) % 9 > 3 ? LIT : DARK); } for (let i = 0; i <= 8; i++) box(.14, fl * st, .34, -6.24 + i * 1.56, lob + fl * st / 2, .06, i % 8 ? 0x39444c : c);
      for (let i = 0; i < 8; i++) glass(1.5, 3, .06, -5.46 + i * 1.56, h + 1.75, .02, LIT); box(wide - .1, 3.4, 5.8, 0, h + 1.8, -3.1, d); for (let i = 0; i <= 8; i++) box(.08, 3.2, .16, -6.24 + i * 1.56, h + 1.75, .05, d); box(wide + .6, .4, 6.6, 0, top, -2.95, c); glow(wide + .5, .07, .06, 0, top - .24, .36, 0xffd98a); glow(wide + .2, .07, .06, 0, h + .2, .22, 0xffd98a); snowOn(wide + .6, 6.6, 0, top + .25, -2.95);
      box(3, 1.8, 2.4, 2, top + 1.1, -3, d); put('cyl', .16, 8, .16, -2.5, top + 4.2, -3, 0xc6ccd0); for (let i = 0; i < 3; i++) box(1.3 - i * .35, .06, .06, -2.5, top + 4 + i * 1.2, -3, 0xc6ccd0); glow(.24, .24, .24, -2.5, top + 8.3, -3, 0xff4a3a);
      for (const s of [-1, 1]) { glass(3.5, 3.5, .08, s * 4.45, 2.45, .02, LIT); box(3.7, .5, .3, s * 4.45, .4, .06, c); for (const q of [-1.75, 0, 1.75]) box(.1, 3.7, .18, s * 4.45 + q, 2.45, .08, 0xc08a35); put('ball', .5, .5, .5, s * 4.45, 3.5, -.3, 0xffd98a); planter(s * 2.75, .6); put('cyl', .22, 4.6, .22, s * 2.35, 2.3, 1.5, 0xc08a35); solid.push([s * 2.35, 1.5, .16, .16]); lampOn(s * 2.5, 3, .1, 1); }
      box(4.3, 3.4, .1, 0, 1.75, .04, 0xc08a35); for (const s of [-1, 1]) { glass(1.02, 2.8, .06, s * .55, 1.45, .1, LIT); glass(.78, 2.8, .06, s * 1.62, 1.45, .1, LIT); box(.06, 1.1, .12, s * .14, 1.4, .17, 0x20262b); } box(5.4, .22, 2, 0, 3.75, .95, d); glow(5.2, .04, .06, 0, 3.62, 1.92, 0xffe2a8); snowOn(5.4, 2, 0, 3.92, .95); box(4.75, .76, .1, 0, 4.28, 1.91, d);
    }
    box(1.8, .03, .9, 0, .045, .85, 0x54483c); box(1.6, .032, .7, 0, .046, .85, 0x7a6a58);

    if (stage < 2) { if (!stage || city !== 1) attic(0, wide, [3.1, 13.4][stage], -3, 1, stage ? 2 + (city === 3) : 1, stage === 1, stage ? 0 : 1.9, 0xd8cdb8); }
    // the rig blows its heat out here, and somebody found out
    { const X = wide / 2 - [.42, .75, 1.1, 1][stage]; box(.78, .6, .1, X, .62, .05, INK); glow(.62, .44, .04, X, .62, .1, 0xff9a4a); for (let i = 0; i < 4; i++) box(.7, .07, .12, X, .46 + i * .12, .13, 0x7d868c, .5); if (L.snow) for (const [w, d, c, y] of [[2.3, 1.7, 0x8c8f92, .034], [1.8, 1.25, 0x6f7376, .037]]) put('cyl', w, .012, d, X, y, .62, c);
      const Y = .05, Z = .72, c = [0xd8843a, 0xf2efe6, 0x8d8f96, 0x2b2a30][city]; put('ball', .62, .3, .44, X, Y + .14, Z, c); put('ball', .26, .23, .24, X + .27, Y + .15, Z + .13, c); for (const q of [-.06, .07]) put('cone', .09, .12, .07, X + .27 + q, Y + .28, Z + .12, c); put('cyl', .08, .5, .08, X - .05, Y + .06, Z + .24, c, 0, .35, 1.57);
      if (!L.snow) { put('cyl', .34, .3, .34, X - .85, .2, .34, 0xb5653a); for (let i = 0; i < 3; i++) { put('cyl', .03, .8, .03, X - .95 + i * .1, .7, .34, L.leaf[2], 0, 0, .08 - i * .08); put('ball', .26, .2, .24, X - .97 + i * .12, .62 + i * .22, .38, L.leaf[1]); put('ball', .13, .13, .13, X - .9 + i * .08, .56 + i * .2, .5, 0xd8402e); } } }

    // neighbours on both sides
    let k = 0; for (const s of [-1, 1]) { let x = s * wide / 2; for (const [w, f] of [[7, 2], [8.5, 1], [7.5, 3], [9, 2]]) { house(x + s * w / 2, w - .04, f, -1, L.wall[(k * 2 + 1) % 6], NAMES[city][SPOT(k)], k); x += s * (w + (w===8 || w===8.5 ? 4.5 : 0)); k++; } }
    for (const s of [-1, 1]) { let x = s * 4.4; for (const [w, f] of [[6.6, 2], [8, 3], [7, 1], [9, 2]]) { house(x + s * w / 2, w - .04, Math.max(1,f + (s>0 && w===6.6 ? 1 : city===2 ? -1 : 0)), 1, L.wall[(k + 2) % 6], NAMES[city][SPOT(k)], k + 1); x += s * (w + (w===8 || w===8.5 ? 4.5 : 0)); k++; } }

    const LM = [
      (x, z, y, s) => { put('cone', s * 3, 2.4, s * 3, x, y + 1.2, z, L.trim[0], Math.PI); put('cyl:brick', s * 3, 7, s * 3, x, y + 5.9, z, L.wall[1]); for (const q of [2.5, 5.7, 9.3]) put('cyl', s * 3.25, .28, s * 3.25, x, y + q, z, L.trim[0]); for (let i = 0; i < 8; i++) for (const q of [4.1, 7.5]) { const a = i * .785 + .2; put('box:pane', s * .7, 1.6, .1, x + Math.sin(a) * s * 1.5, y + q, z + Math.cos(a) * s * 1.5, (i * 3 + q | 0) % 3 ? LIT : DARK, 0, a); } put('cone:roof', s * 3.9, 5.4, s * 3.9, x, y + 12, z, L.tile[0], 0, 0, .04); put('ball', .34, .34, .34, x - .1, y + 14.8, z, 0xe0ae62); },
      (x, z, y, s) => { for (let i = 0; i < 3; i++) { const w = s * [4.4, 3.2, 2.1][i], q = y + i * 3.1; put('box:wood', w, 3, w, x, q + 1.5, z, L.tile[i % 2]); for (const a of [0, 1]) put('gab', w + 1.5, 1.35, w + 1.5, x, q + 3.3, z, 0xf4f9fd, 0, a * Math.PI / 2); glass(w * .3, 1, w + .06, x, q + 1.5, z, LIT); } for (const a of [-1, 1]) for (const b of [-1, 1]) put('cyl', .2, 1.7, .2, x + a * .6 * s, y + 10.4, z + b * .6 * s, L.accent); glow(.6, .7, .6, x, y + 10.3, z, 0xffd28a); put('cone:roof', 2.4 * s, 4.2, 2.4 * s, x, y + 13.2, z, L.accent, 0, 0, -.05); put('cone', 1.3 * s, 2, 1.3 * s, x, y + 14.4, z, 0xf4f9fd, 0, 0, -.05); },
      (x, z, y, s) => { for (let i = 0; i < 7; i++) put('cyl', s * (3.1 - i * .2), 2, s * (3.1 - i * .2), x, y + 1 + i * 1.95, z, i % 2 ? L.tile[0] : L.trim[0]); put('cyl', s * 2.9, .3, s * 2.9, x, y + 14, z, L.trim[1]); for (let i = 0; i < 10; i++) box(.09, .8, .09, x + Math.sin(i * .628) * s * 1.35, y + 14.5, z + Math.cos(i * .628) * s * 1.35, L.accent); put('cyl:bulb', s * 1.4, 1.6, s * 1.4, x, y + 15, z, 0xfff0b8); put('cone', s * 2.7, 1.4, s * 2.7, x, y + 16.5, z, L.tile[0], 0, 0, .05); },
      (x, z, y, s) => { put('box:plast', s * 6, 5, s * 5, x, y + 2.5, z, L.wall[0]); put('cyl:plast', s * 3.6, 2.2, s * 3.6, x - s * .8, y + 6, z, L.wall[4]); put('dome', s * 4, 5.4, s * 4, x - s * .8, y + 7, z, L.accent); put('ball', .3, .9, .3, x - s * .8, y + 10, z, 0xe0ae62); const X = x + s * 2, w = s * 1.9; put('box:plast', w, 11, w, X, y + 5.5, z, L.wall[1]); for (let i = -1; i <= 1; i++) for (const a of [0, 1]) box(a ? w + .1 : w * .17, 2.4, a ? w * .17 : w + .1, X + (a ? 0 : i * w * .28), y + 9.2, z + (a ? i * w * .28 : 0), INK); for (const q of [7.7, 10.7]) box(w + .4, .3, w + .4, X, y + q, z, L.trim[0]); for (const a of [-1, 1]) put('cyl', .12, w + 1.4, .12, X + a * w * .3, y + 11.3, z, WOOD, Math.PI / 2); }][city];
    // Cross streets, return facades and a railway arcade beyond the traffic.
    sc.fog = new T.Fog(0xcddde5,15,80);
    const accent=L.accent;
    for (const s of [-1,1]) {
      const end=s*41;
      for (const side of [-1,1]) {
        const z=6.7+side*8;
        box(6,12,9,end,6,z,L.wall[side+2]);
        for(let j=0;j<4;j++) for(let i=-1;i<=1;i++) {
          const y=1.7+j*2.8, a=z+i*2.36;
          box(.27,2,1.47,end-s*3,y,a,L.trim[0]);
          glass(.09,1.7,1.17,end-s*3.15,y,a,(i+j)%3?DARK:LIT);
        }
        for(let j=0;j<4;j++) {
          const h=10+((j*7+city*3+side*s+2)%7), X=s*(6+j*10), z=6+side*20, c=L.wall[(j+city)%6], m=L.mat[j%L.mat.length];
          if(j===1 && s*side>0) { const q=city===3?8.5:j?7:5; LM(X,z,q,1.25); put('box:'+m,8,q,6,X,q/2,z,c); continue; }
          put('box:'+m,8,h,6,X,h/2,z,c);
          if(city<2) { put('gab:'+m,8,4.6,6,X,h+2.3,z,c); const a=Math.atan2(4.6,4); for(const u of [-1,1]) { put('box:roof',6.5,.24,6.8,X+u*2.05,h+2.2,z,L.tile[j%3],0,0,-u*a); if(L.snow) box(6.4,.16,6.7,X+u*2.1,h+2.42,z,0xf4f9fd,0,0,-u*a); } chimney(X+2,h+1,z,3.4); }
          else { box(8.4,.6,6.4,X,h,z,L.trim[0]); if(city===2) put('mans:roof',9,2.2,7,X,h+1.4,z,L.tile[j%3]); else { put('box:plast',3.4,2.2,3.4,X+1.4,h+1.3,z,step(c,.12)); put(j%2?'dome':'cyl',2.4,2.4,2.4,X-2,h+(j%2?.2:1.2),z,j%2?L.accent:L.wall[0]); } }
          for(let a=-1;a<=1;a++) for(let b=0;b<4;b++) if((a*3+b+j*2)%5) glass(b%2?1.1:1.3,b%2?1.3:1.8,.16,X+a*2.3,2.6+b*2.5,z-side*3,(a+j+b)%3?DARK:LIT);
        }
      }
      // Stepped masonry spandrels outline the tunnel mouth.
      for(const u of [-1,1]) for(let j=0;j<5;j++) {
        const h=1.9-Math.sqrt(j+.1)*.85;
        box(6,h,.41,end,5-h/2,6.7+u*(3.31-.4*j),L.trim[0]);
      }
      box(6,6.6,9,end,8.25,6.7,L.wall[city]);
      box(6.6,.38,27,end,11.65,6.7,L.trim[0]);
      box(6.5,.28,26,end,5.1,6.7,accent);
      box(.3,5,7,s*48,2.5,6.7,0x242c3a);
      for(let j=-3;j<=3;j++) {
        const a=6.7+j*2.26;
        box(.24,2.98,1.57,end-s*3,8,a,L.trim[0]);
        glass(.13,2.62,1.22,end-s*3.14,8,a,j%3?LIT:DARK);
        box(.15,.12,1.26,end-s*3.2,8.45,a,accent);
        box(.15,2.68,.09,end-s*3.2,8,a,accent);
      }
      for(let j=0;j<4;j++) glow(.15,.09,1.7,end+s*(j-1.5)*1.45,4.91,6.7,0xffd59a);
      LM(end,6.7+s*5,10.5,1);
    }

    // card shop: a hatch in the wall with a counter, shelves behind it and the owner on top
    if (shops && shops.corner) shops.corner(); else {
    { const Z = SHOP, c = 0x4a3585, d = 0x2a1d50, t = 0xf2bd3d, C = window.HECards; for (const s of [-1, 1]) { put('box:brick', 2.1, 6.1, 6, s * 3.35, 3.05, Z + 3, c); box(.3, 6.1, .16, s * 4.2, 3.05, Z - .05, d); box(.4, .3, .24, s * 4.2, .15, Z - .07, t); for (const q of [0, 1]) box([1.5, 1.3][q], .62 - q * .16, .06, s * 3.3, .6, Z - .03 - q * .02, q ? 0x4d3a86 : 0x3a2a6b); }
      put('box:brick', 4.6, 3.5, 6, 0, 4.35, Z + 3, c); box(4.6, .98, 6, 0, .49, Z + 3, d); box(8.84, .14, 6.1, 0, 3.02, Z + 2.96, t); cornice(0, 8.8, 6.3, Z, -1, t, 1.1); box(8.8, .5, .3, 0, 6.55, Z + .2, d);
      for (const [x, id, a] of [[-1.15, 6, .2], [0, 18, 0], [1.15, 12, -.2]]) { const y = 8 - Math.abs(x) * .22, z = Z + .2 + Math.abs(x) * .12; box(1.5, 2.1, .1, x, y, z, x ? 0xfffaf0 : t, 0, 0, a); const m = board(1.28, 1.42, picture(C.art(id)), x - Math.sin(a) * .16, y + .16, z - .06, Math.PI, true); m.rotation.z = -a; for (const s of [-.4, .4]) box(.06, 1.2, .06, x * .8 + s, 6.8, z + .1, 0x23282b); }
      box(4.6, .02, 2.2, 0, .99, Z + 1.1, 0x8a5a36); put('box:bulb', 4.6, 1.64, .06, 0, 1.8, Z + 1.9, 0xb98a5c); for (const s of [-1, 1]) put('box:bulb', .05, 1.64, 1.9, s * 2.28, 1.8, Z + .95, 0x9c6f48); put('box:bulb', 4.6, .05, 1.9, 0, 2.58, Z + .95, 0xffe6b4);
      box(4.9, .1, 1, 0, 1.03, Z - .1, 0x8a5a36); box(4.9, .05, .06, 0, 1, Z - .6, t); for (let i = 0; i < 9; i++) box(.48, .8, .05, -2.12 + i * .53, .5, Z - .04, i % 2 ? 0x4d3a86 : 0x44327a);
      for (const y of [1.42, 2.02]) { put('box:bulb', 4.4, .05, .3, 0, y - .24, Z + 1.7, 0x6b4327); for (let i = 0; i < 11; i++) if (Math.abs(i - 5) > 1 || y > 1.6) { packBoards.push([-2+i*.4,y,Z+1.62,(rnd()-.5)*.06]); } }
      const pack = board(.3,.41,picture(C.pack),0,0,0,0,true);
      sc.remove(pack);
      const rack = new T.InstancedMesh(pack.geometry,pack.material,packBoards.length);
      packBoards.forEach(([x,y,z,a],i)=>{
        pack.position.set(x,y,z); pack.rotation.set(0,Math.PI,a); pack.updateMatrix();
        rack.setMatrixAt(i,pack.matrix);
      });
      sc.add(rack); keep(rack);
      [[-1.86, 6], [-1.3, 12], [1.3, 18], [1.86, 24]].forEach(([x, id]) => { const m = board(.44, .33, picture(C.art(id)), x, 1.29, Z - .3, Math.PI, true); m.rotation.x = .22; box(.5, .39, .02, x, 1.29, Z - .285, 0xfffaf0, .22); box(.3, .05, .16, x, 1.1, Z - .24, 0x23282b); });
      awning(0, 5.2, 3.02, Z, -1, 0xe0573f); board(6.4, 1.1, words('CARD CORNER', '#21163f', '#ffd24a'), 0, 4.15, Z - .1, Math.PI, true); for (const y of [3.5, 4.8]) glow(6.9, .06, .06, 0, y, Z - .1, 0xff7ab8); for (const x of [-3.45, 3.45]) glow(.06, 1.36, .06, x, 4.15, Z - .1, 0xff7ab8);
      [[-3.35, 11], [3.35, 23]].forEach(([x, id]) => { box(1.6, 1.24, .06, x, 1.95, Z - .03, 0xfffaf0); board(1.46, 1.1, picture(C.art(id)), x, 1.95, Z - .07, Math.PI, true); });
      if (cat) { const g = cat([0, 3, 2, 1][city]); g.scale.setScalar(1.55); g.position.set(0, 1.08, Z + .28); g.rotation.y = Math.PI; for (const n of ['up', 'nap']) if (g.userData[n]) g.userData[n].visible = n === 'up'; { const u = g.userData; u.body.rotation.x = -.78; u.body.position.set(0, .153, -.02); u.head.position.set(0, .347, .085); u.legs.forEach((l, i) => { const b = i > 1; l.rotation.x = b ? -1.25 : 0; l.position.y = .142 - (b ? .095 : 0); l.position.z = b ? -.08 : .075; }); u.tail.position.y = .065; u.tail.rotation.x = -.95; } sc.add(g); own.cat = g; }
      solid.push([0, Z - .1, 2.6, .55]); }

    // Chasing bulbs and enamel stars around the marquee.
    for(const s of [-1,1]) {
      for(let i=0;i<19;i++) glow(.07,.07,.07,(i-9)*.36,4.15+s*.79,12.81,0xffdf92);
      for(let i=0;i<3;i++) box(.35,.35,.1,s*(2.9+i*.43),5.43-.18*i,12.87,i===1?0xff7ab8:0xffcd56,0,0,.785);
    }
    }
    // trees, lamps and small things on the pavement
    const tree = (x, z) => { solid.push([x, z, .25, .25]); const g = L.leaf; if (L.tree === 'round') { const s = x > 0 ? 1 : -1; for (let i = 0; i < 4; i++) put('cyl', .34 - i * .05, .66, .32 - i * .05, x + s * [0, .05, .16, .2][i], .3 + i * .56, z, 0x6b4a33, 0, 0, -s * [.02, .16, .2, -.1][i]); for (const [a, b, q, w, h, d, c, r] of [[.1, 2.35, 0, 2.5, .8, 2.1, 2, .1], [-.55, 2.8, .2, 1.9, .85, 1.7, 0, -.22], [.75, 2.95, -.15, 1.8, .8, 1.6, 0, .25], [.05, 3.4, .05, 2, .8, 1.7, 1, .05], [.35, 3.85, 0, 1.15, .6, 1.1, 1, -.15]]) put('ball', w, h, d, x + s * (a + .2), b, z + q, g[c], 0, a * 3, s * r); }
      else if (L.tree === 'pine') { const s = x > 0 ? 1 : -1; put('cyl', .26, .8, .26, x, .4, z, 0x5a3d2b); for (let i = 0; i < 4; i++) { const w = [2.05, 1.6, 1.25, .8][i], X = x + s * [0, .06, .02, .14][i], Y = [1.1, 1.85, 2.55, 3.2][i], r = s * [.05, -.07, .1, -.16][i]; put('cone', w, 1.15, w * .94, X, Y, z, g[i % 3], 0, i, r); put('cone', w * .8, .8, w * .74, X - s * .04, Y + .24, z, 0xf4fafd, 0, i * 2, r * 1.3); for (let q = 0; q < 4; q++) put('ball', .34, .2, .3, X + Math.sin(q * 1.57 + i) * w * .4, Y - .5, z + Math.cos(q * 1.57 + i) * w * .4, 0xf4fafd); } }
      else if (L.tree === 'palm') { for (let i = 0; i < 7; i++) put('cyl', .2 - i * .008, .6, .2 - i * .008, x + i * i * .012, .3 + i * .55, z, i % 2 ? 0x8a6a48 : 0x7a5b3c, 0, 0, -.03 * i); const X = x + .5, Y = 4.05; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, lift=.23*Math.sin(i*4+x);
          for(let j=0;j<4;j++) {
            const r=.23+j*.44, y=Y+[.14,.26,.18,-.1][j]+lift*r;
            put('box',.57,.055,[.26,.48,.4,.16][j],X+Math.cos(a)*r,y,z+Math.sin(a)*r,g[i%3],0,-a,[.54,.03,-.35,-.8][j]+lift);
          } } for (const a of [0, 2, 4]) put('ball', .22, .22, .22, X + Math.cos(a) * .16, Y - .1, z + Math.sin(a) * .16, 0x6b4327); }
      else { for (let i = 0; i < 8; i++) { const a = i * .785; put('cyl', .09, 2.15, .09, x + Math.cos(a) * .22, 1.08, z + Math.sin(a) * .22, g[1]); } put('cyl', .46, 2.1, .46, x, 1.05, z, g[0]); put('ball', .46, .46, .46, x, 2.1, z, g[0]); for (const [s, y] of [[1, 1.15], [-1, .85]]) { put('cyl', .26, .5, .26, x + s * .4, y, z, g[1], 0, 0, Math.PI / 2); put('cyl', .26, .7, .26, x + s * .62, y + .32, z, g[1]); put('ball', .27, .27, .27, x + s * .62, y, z, g[1]); put('ball', .26, .26, .26, x + s * .62, y + .67, z, g[1]); } put('ball', .16, .16, .16, x, 2.36, z, 0xe2556a); }
      box(1.2,.05,1.2,x,.035,z,L.snow?0xffffff:0x5c4a38);
      for (const s of [-1,1]) {
        box(1.28,.12,.09,x,.08,z+s*.59,L.trim[0]);
        box(.09,.12,1.1,x+s*.59,.08,z,L.trim[0]);
      }
      for(let j=0;j<9;j++) {
        const a=j*2.4+x, f=Math.sin(a), b=Math.cos(a);
                if (city===1) put('ball',.54,.34,.56,x+.4*f,.14,z+.4*b,0xf6fbff);
        if (city>1) put('ball',.14,.58,.19,x+.4*f,.24,z+.4*b,g[j%3],b*.69,0,-f*.69);
      } };
    // trees stand between two shops, so that every sign can be read
    for (const x of [-26.5, -21.6, -12.4, 12.4, 19.4, 25]) tree(x, 2.4); for (const x of [-25, -20.4, -13, 10.9, 19.6, 29]) tree(x, 11.1);
    const lamps = [[-5.4, 2.75, 1], [5.4, 2.75, 1], [-9.6, 10.7, -1], [9.6, 10.7, -1], [-20, 2.75, 1], [20, 2.75, 1]]; for (const [x, z, s] of lamps) { put('cyl', .12, 3.9, .12, x, 1.95, z, 0x2b3136); put('cyl', .26, .3, .26, x, .15, z, 0x2b3136); box(.07, .07, .8, x, 3.86, z + s * .34, 0x2b3136); box(.24, .1, .44, x, 3.86, z + s * .72, 0x2b3136); glow(.18, .04, .36, x, 3.8, z + s * .72, 0xffe2a8); solid.push([x, z, .1, .1]); }
    for(const [x,z,s] of lamps) {
      const a=z+s*.72;
      put('cyl',.19,.55,.19,x,.63,z,accent);
      for(const y of [.34,.94,3.65]) put('cyl',.21,.07,.21,x,y,z,0xe0ae62);
      if(city===2) put('ball:bulb',.49,.49,.49,x,3.61,a,0xfff0c2);
      else {
        glow(.32,.46,.32,x,3.6,a,city===3?0xffb662:0xffe1a4);
        for(const i of [-.16,.16]) for(const j of [-.16,.16]) box(.035,.5,.035,x+i,3.6,a+j,0x313840);
        box(.41,.07,.41,x,3.35,a,accent);
        put('cone',.68,.29,.68,x,4.02,a,L.snow?0xffffff:accent);
      }
      if(city===1) box(.56,1.06,.06,x+.31,2.86,z,accent);
      if(city===3) put('cone',.43,.38,.43,x,3.13,a,0xb07942,Math.PI);
    }
    // Festoon wires anchored to the upper floors, above vehicle clearance.
    for(const s of [-1,1]) {
      const X=s*10.9, Y=t=>5.32+1.47*t*t;
      for(let i=0;i<20;i++) {
        const t=i/10-1, y=Y(t), dy=Y(t+.1)-y, z=6.5+t*7.5;
        box(.029,.029,Math.hypot(.75,dy)+.01,X,y+dy/2,z+.375,0x303438,-Math.atan2(dy,.75));
        box(.046,.14,.046,X,y-.07,z,0x333436);
        put('ball:bulb',.135,.18,.135,X,y-.19,z,i%3?0xffe197:0xffac75);
        if(city>1) put('gab',.035,.42,.37,X,y-.23,z+.33,i%2?accent:0xe46e4c,0,Math.PI/2,Math.PI);
      }
    }
    const bench = (x, z, s) => { for (let i = 0; i < 3; i++) box(1.7, .05, .13, x, .46, z - .16 + i * .16, [0x9a6438,0x803e2b,0x299994,0xc27149][city]); for (let i = 0; i < 2; i++) box(1.7, .13, .05, x, .66 + i * .18, z - s * .26, [0x9a6438,0x803e2b,0x299994,0xc27149][city], s * .14); for (const k of [-.7, .7]) box(.06, .46, .42, x + k, .23, z, 0x2b3136); solid.push([x, z, .9, .3]); };
    bench(7.2, .75, 1); bench(-10.4, 11.9, -1);
    if (city === 0) { put('cyl', .3, .62, .3, -7.2, .31, 2.8, 0xb8402e, 0, 0, .05); put('ball', .32, .26, .32, -7.22, .66, 2.8, 0xb8402e); put('cyl', .42, .1, .42, -7.2, .05, 2.8, 0x8c3024); put('cyl', .16, .46, .16, -7.2, .42, 2.8, 0xe0ae62, 0, 0, Math.PI / 2); put('cyl:brick', .62, 1.25, .62, 3.8, .63, 2.6, 0xb8402e); put('dome', .78, .4, .78, 3.8, 1.25, 2.6, 0x8c3024); box(.34, .06, .04, 3.8, 1.02, 2.28, INK); box(.36, .26, .03, 3.8, .74, 2.28, 0xf4efe2, 0, 0, .06); }
    else if (city === 1) { for (const s of [-.2, .2]) box(1.3, .05, .06, -7.2, .1, 2.8 + s, L.accent, 0, 0, 0); for (const u of [-.4, 0, .4]) box(.07, .2, .46, -7.2 + u, .2, 2.8, WOOD); for (const u of [-.13, 0, .13]) box(1.2, .05, .11, -7.2, .32, 2.8 + u, 0xb98656); put('ball', .5, .24, .4, -7.1, .4, 2.8, 0xf6fbff); box(.1, 1.1, .1, 3.8, .55, 2.6, 0x5a3d2b, 0, 0, .07); put('box:wood', .56, .44, .5, 3.74, 1.2, 2.6, L.accent, 0, 0, .07); put('gab:roof', .78, .3, .66, 3.72, 1.56, 2.6, L.tile[0], 0, 0, .07); put('gab', .84, .22, .7, 3.71, 1.68, 2.6, 0xf6fbff, 0, 0, .07); box(.3, .05, .03, 3.74, 1.24, 2.34, INK, 0, 0, .07); }
    else if (city === 2) { box(1, .62, .56, -7.2, .36, 2.8, 0x78cfc8); box(1.06, .12, .62, -7.2, .72, 2.8, 0xfffdf7, 0, 0, .04); for (let i = 0; i < 3; i++) put('ball', .2, .2, .2, -7.45 + i * .24, .84, 2.8, [0xe26d47, 0xf4b93b, 0xfffdf7][i]); put('cyl', .34, .5, .34, 3.8, .28, 2.6, L.tile[0]); put('ball', .56, .62, .56, 3.8, .74, 2.6, L.tile[0]); put('cyl', .58, .14, .58, 3.8, .74, 2.6, 0xfffdf7); put('cyl', .05, .5, .05, 3.82, 1.2, 2.6, INK, 0, 0, -.12); put('gab', .3, .3, .04, 3.98, 1.34, 2.6, L.accent, 0, 0, -1.6); }
    else { for (const [x, z, s, c] of [[-7.2, 2.8, 1, L.wall[1]], [-6.72, 2.86, .66, L.wall[0]], [3.8, 2.6, 1.1, L.accent]]) { put('ball', .56 * s, .74 * s, .56 * s, x, .37 * s, z, c); put('cyl', .22 * s, .26 * s, .22 * s, x, .78 * s, z, c); put('cyl', .34 * s, .07, .34 * s, x, .92 * s, z, tone(c, .2)); put('cyl', .58 * s, .05, .58 * s, x, .46 * s, z, L.trim[0]); } }
    solid.push([-7.2, 2.8, city === 1 || city === 2 ? .55 : .25, .25], [3.8, 2.6, .28, .28]);
    put('cyl', .52, .86, .52, -4.2, .43, 11.9, L.aw[1], 0, 0, .03); put('cyl', .6, .08, .6, -4.2, .9, 11.9, INK, 0, 0, -.1); solid.push([-4.2, 11.9, .26, .26]);
    // Parked bicycle against the shop wall.
    {
      const x=5.53,z=12.46, iron=0x283440;
      for(const u of [-.54,.54]) {
        put('rim',1,1,1,x+u,.36,z,iron);
        for(let j=0;j<6;j++) box(.012,.61,.012,x+u,.36,z,0xabb6b6,0,0,j*Math.PI/6);
      }
      const bar=(a,b,c,d,col=accent)=>box(Math.hypot(c-a,d-b),.052,.052,x+(a+c)/2,(b+d)/2,z,col,0,0,Math.atan2(d-b,c-a));
      bar(-.54,.36,-.08,.32); bar(-.54,.36,-.2,.78); bar(-.2,.78,-.08,.32);
      bar(-.08,.32,.34,.74); bar(-.2,.74,.34,.74); bar(.54,.36,.26,.97,iron);
      bar(-.32,.8,-.1,.8,iron); bar(.14,.97,.35,.97,iron);
      box(.31,.19,.28,x+.49,.84,z,0xb57b48);
    }
    // parked cars, different ones in every city, and one that drives past now and then
    const cars = HECars.create(T, { Std, keep }), P2 = [
      [['sedan', 0xe9b52c, { taxi: 1 }], ['hatch', 0x3a7f86], ['hatch', 0xb23a2e, { round: 1 }], ['suv', 0x46566a, { rack: 'box' }], ['sedan', 0xe6e0d0], ['bus', 0x4f8f84, { two: 0xf4efe0 }]],
      [['suv', 0xb8392e, { rack: 'ski', snow: 1 }], ['hatch', 0x2f6f9a, { snow: 1 }], ['pickup', 0x4a5b4c, { load: 1 }], ['sedan', 0xdfe5e8, { snow: 1 }], ['suv', 0x32414e, { snow: 1 }], ['hatch', 0xe0a02c, { round: 1 }]],
      [['bus', 0x3fa7a3, { two: 0xf7f2e4, rack: 'surf' }], ['hatch', 0xf08a7a, { round: 1 }], ['hatch', 0xf3cf5a, { round: 1 }], ['sedan', 0xf4f1e8], ['suv', 0x4fa0c4, { rack: 'surf' }], ['pickup', 0xe07a50]],
      [['pickup', 0xb5562f, { load: 1 }], ['suv', 0xd9c39a, { rack: 'box' }], ['sedan', 0x2f7a78, { round: 1 }], ['hatch', 0xe8dfca], ['bus', 0xc98a3a, { two: 0xf6ecd6 }], ['sedan', 0x8a3a34]]][city];
    [[-10.4, 4.4, 0], [11, 9.1, 1], [-11.4, 9.05, 2], [-17.4, 4.4, 3], [24, 4.4, 4], [17.6, 9.1, 5], [-24, 9.1, 0], [31, 9.1, 1]].forEach(([x, z, i]) => { const v = cars.car(P2[i][0], P2[i][1], false, P2[i][2]); v.g.position.set(x, 0, z); sc.add(v.g); solid.push([x, z, v.len / 2 + .1, .95]); });
    const drive = [P2[1], P2[5]].map((q, i) => { const v = cars.moving(q[0], [0x7a4a86, 0x2f8f6a][i], q[2]); v.g.visible = false; v.g.position.set(60, 0, LANE); sc.add(v.g); return v; });
    // the pavement is closed at both ends, so nobody walks out of the picture
    for (const s of [-1, 1]) for (const z of [1.45, 11.75]) { box(.06, .26, 2.2, s * 15.3, .95, z, 0xf4efe2); for (let q = 0; q < 4; q++) box(.07, .26, .24, s * 15.3, .95, z - .8 + q * .53, 0xe0573f, .5); for (const q of [-.8, .8]) { box(.5, .06, .1, s * 15.3, .04, z + q, 0x2b3136); box(.06, .85, .06, s * 15.3, .45, z + q, 0x2b3136); } glow(.12, .12, .12, s * 15.3, 1.16, z, 0xffa53a); }

    // Soft contact under parked vehicles and furniture, including on low shadow settings.
    {
      const c=document.createElement('canvas'); c.width=c.height=64;
      const g=c.getContext('2d'), grad=g.createRadialGradient(32,32,0,32,32,32);
      grad.addColorStop(0,'rgba(25,16,28,.62)'); grad.addColorStop(.56,'rgba(25,16,28,.38)');
      grad.addColorStop(1,'rgba(25,16,28,0)'); g.fillStyle=grad; g.fillRect(0,0,64,64);
      const map=keep(new T.CanvasTexture(c));
      const mat=keep(new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
      const pads=keep(new T.InstancedMesh(keep(new T.PlaneGeometry().rotateX(-Math.PI/2)),mat,solid.length));
      solid.forEach(([x,z,w,d],i)=>{
        const road=z>3.2 && z<10.2;
        pads.setMatrixAt(i,new T.Matrix4().makeScale(2.6*w+.54,1,2.5*d+.55).setPosition(x,road ? .016 : .046,z));
      });
      sc.add(pads);
    }

    let pool; { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#ffffff'); q.addColorStop(.45, '#5a5a5a'); q.addColorStop(1, '#000000'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); pool = keep(new T.MeshBasicMaterial({ map: keep(new T.CanvasTexture(c)), color: L.dusk, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
      const A = lamps.map(([x, z, s]) => [x, z + s * .72, 5.4, 4.6]).concat([-30, -23, -14.5, -9, 9, 14.5, 23, 30].flatMap(x => [[x, 1.3, 6.5, 2.8], [x, 11.7, 6.5, 2.8]]), [[0, 11.6, 9, 4]]), m = new T.InstancedMesh(keep(new T.PlaneGeometry().rotateX(-Math.PI / 2)), pool, A.length); A.forEach(([x, z, w, d], i) => m.setMatrixAt(i, new T.Matrix4().makeScale(w, 1, d).setPosition(x, .052, z))); m.frustumCulled = false; m.renderOrder = 1; keep(m); sc.add(m); }

    // build the instanced meshes
    const cc = new T.Color(), bake = () => { for (const n in Q) { const [g0, s] = n.split(':'), L0 = Q[n], lit = s === 'pane' || s === 'bulb', g = keep(new T.BufferGeometry()); g.index = SH[g0].index; for (const a in SH[g0].attributes) g.setAttribute(a, SH[g0].attributes[a]);
      const m = new T.InstancedMesh(g, s === 'bulb' ? F.bulb : F.mat(s || 'plain'), L0.length); L0.forEach(([M, c], i) => { m.setMatrixAt(i, M); m.setColorAt(i, cc.set(c)); }); m.frustumCulled = false; if (!lit) { m.castShadow = m.receiveShadow = true; } keep({ dispose: () => m.dispose() }); into.add(m); } Q = {}; }; bake();
    // your building again on top of the shell, as big as the rig is now
    const mine = HEMine.create({ T, put, raw, box, glass, glow, board, keep, group: () => into, L, city, stage, wide, tone, snowOn }); let mineG = null, mineOwn = [], live = null;
    const grow = i => { if (mineG) { sc.remove(mineG); mineOwn.forEach(x => x.dispose && x.dispose()); } sink = mineOwn = []; into = mineG = new T.Group(); sc.add(mineG); live = mine.build(i); bake(); sink = own; into = sc; };

    // the van pulls out of the lane to the kerb, and back into it when it leaves
    const vn = cars.van(), van = vn.g; van.position.set(60, 0, LANE); van.visible = false; sc.add(van); let tr = null, trT = 5, trN = 0, vv = 0;
    const ease = (x, a, b) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); }, inZ = x => CURB + (LANE - CURB) * ease(x, 6.2, 15), outZ = x => LANE + (CURB - LANE) * ease(x, -4.4, 4.6), place = f => { const x = van.position.x; van.position.z = f(x); van.rotation.y = -Math.atan((f(x + .1) - f(x - .1)) / .2); };
    const ahead = (x, z0, z1, p) => p && p.z > z0 && p.z < z1 && p.x < x - 1 && p.x > x - 8; // somebody is crossing: wait for them

    // sky: the same painted skyline as in the windows, wrapped around
    const dome = (noon, r) => { const src = sky(noon), I = src.image, px = I.getContext('2d').getImageData(4, 1, 1, 1).data, cv = document.createElement('canvas'); cv.width = I.width; cv.height = I.height;
      { const g = cv.getContext('2d'), q = g.createLinearGradient(0, 0, 0, I.height * .34), k = px[0] + ',' + px[1] + ',' + px[2]; g.drawImage(I, 0, 0); q.addColorStop(0, `rgba(${k},1)`); q.addColorStop(.25, `rgba(${k},.8)`); q.addColorStop(1, `rgba(${k},0)`); g.fillStyle = q; g.fillRect(0, 0, cv.width, cv.height); } // melts into the plain colour above, no seam
      const t = keep(new T.CanvasTexture(cv)); t.colorSpace = src.colorSpace; t.wrapS = T.MirroredRepeatWrapping; t.wrapT = T.ClampToEdgeWrapping; t.repeat.set(6, 1); t.needsUpdate = true; const m = keep(new T.MeshBasicMaterial({ map: t, side: T.BackSide, fog: false, transparent: noon, depthWrite: false })), o = new T.Mesh(keep(new T.CylinderGeometry(r, r, 34, 48, 1, true)), m); o.position.y = 15; o.renderOrder = noon ? -1 : -2; const top = keep(new T.MeshBasicMaterial({ color: new T.Color(`rgb(${px[0]},${px[1]},${px[2]})`), side: T.BackSide, fog: false, transparent: noon, depthWrite: false })), h = new T.Mesh(keep(new T.SphereGeometry(r, 48, 10, 0, Math.PI * 2, 0, Math.PI / 2)), top); h.scale.y = .5; h.position.y = 32; h.renderOrder = o.renderOrder - .5; sc.add(o, h); return [m, top]; };
    const night = dome(false, 62), noon = dome(true, 60);
    const hemi = new T.HemisphereLight(0xffffff, 0x8a7f70, 1), sun = new T.DirectionalLight(0xffffff, 2); sun.position.set(-12, 20, -6 + 20); sun.target.position.set(0, 0, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 18, bottom: -18, near: 1, far: 60 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .04; sc.add(hemi, sun, sun.target);
    const P1 = [[-5.4, 3.5, 3.4], [5.4, 3.5, 3.4], [0, 2.9, SHOP - 1.4]].map(([x, y, z], i) => { const l = new T.PointLight(i > 1 ? 0xffc98a : 0xffd9a0, 0, 15, 1.6); l.position.set(x, y, z); sc.add(l); return l; });
    // snow in the cold city
    const dot = () => { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(8, 8, 7, 0, 7); g.fill(); return keep(new T.CanvasTexture(c)); };
    let flakes = null; if (L.snow) { const n = 700, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i += 3) { p[i] = (rnd() - .5) * 34; p[i + 1] = rnd() * 9; p[i + 2] = rnd() * 13; } const g = keep(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(p, 3)); const o = new T.Points(g, keep(new T.PointsMaterial({ color: 0xffffff, size: .06, transparent: true, opacity: .9, depthWrite: false, map: dot() }))); o.frustumCulled = false; sc.add(o); flakes = { p, g }; }

    const hit = (w, h, d, x, y, z, o) => { const m = new T.Mesh(keep(new T.BoxGeometry(w, h, d)), keep(new T.MeshBasicMaterial({ visible: false }))); m.position.set(x, y, z); m.userData = o; sc.add(m); m.updateMatrixWorld(true); hits.push(m); };
    hit([2.6, 3.4, 4.6, 4.2][stage], [2.4, 2.8, 4.2, 3][stage], .4, 0, [1.2, 1.4, 2.1, 1.5][stage], .1, { k: 'home', st: { x: 0, z: 1.3 }, at: V(0, 1.4, 0) }); hit(4.8, 1.7, .7, 0, 1.75, SHOP - .1, { k: 'shop', st: { x: 0, z: SHOP - 1.6 }, at: V(0, 1.55, SHOP - .6) });

    // people on the pavements. Lanes are [x, z] points around the trees, benches and barriers
    const LANES = [
      [[-41, 1.5], [-17.2, 1.5], [-16, 2.9], [-14.6, 2.9], [-13.4, 1.6], [-12.4, 1.6], [-11.6, 1.95], [-10, 1.95], [-9, 1.4], [6, 1.45], [6.4, 1.6], [8.2, 1.5], [13.4, 1.5], [14.6, 2.9], [16, 2.9], [17.2, 1.5], [41, 1.5]],
      [[-41, 12.1], [-17.4, 12.1], [-16.2, 10.35], [-14.4, 10.35], [-12.2, 10.9], [-9.4, 11.25], [-8, 12.15], [-5.4, 12.15], [-4.4, 11.2], [-2.2, 10.75], [2.4, 10.75], [4.2, 11.4], [5.6, 11.95], [7.6, 12.05], [9.4, 11.8], [13, 11.6], [14.4, 10.35], [16.2, 10.35], [17.4, 12.1], [41, 12.1]]];
    const laneZ = (n, x) => { const l = LANES[n]; for (let i = 1; i < l.length; i++) if (x <= l[i][0]) { const [a, b] = [l[i - 1], l[i]], u = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * u; } return l[l.length - 1][1]; };
    // still: [x, z, turn], otherwise lane, start, direction and speed
    const cast = people ? [{ still: [1.75, 11.75, .25] }, { still: [-11.5, .95, 1.75] }, { still: [-10.75, .95, -1.6] }, { lane: 0, x: -5.5, dir: 1, v: 1.05 }, { lane: 1, x: 10, dir: -1, v: 1.2 }, { lane: 0, x: 24, dir: -1, v: .95 }, { lane: 1, x: -22, dir: 1, v: 1.12 }].map((c, i) => { const w = (i * 3 + city * 2 + 1) % 8, g = people.person(w); if (people.blob) g.add(people.blob(.8)); if (c.still) { g.position.set(c.still[0], .03, c.still[1]); g.rotation.y = c.still[2]; } else { g.position.set(c.x, .03, laneZ(c.lane, c.x)); g.rotation.y = c.dir * Math.PI / 2; } sc.add(g); return { ...c, i, w, g, wave: 0, hi: 0, wait: 0, go: 1 }; }) : [];
    for (const c of cast) { hit(.62, 1.75, .62, c.g.position.x, .9, c.g.position.z, { k: 'walker', w: c.w, st: { x: 0, z: 0 }, at: V(0, 1.45, 0) }); c.hit = hits[hits.length - 1]; }
    const turn = (g, a, k) => { g.rotation.y += Math.atan2(Math.sin(a - g.rotation.y), Math.cos(a - g.rotation.y)) * Math.min(1, k); };
    const stroll = (time, dt, day, at, busy) => { for (const c of cast) { const p = c.g.position, on = c.w !== busy && (day > .3 || c.i % 3 === 0 || c.i === 4); c.g.visible = on; c.hit.visible = on; if (!on) { c.hit.position.y = -9; continue; }
        const dx = at.x - p.x, dz = at.z - p.z, d = Math.hypot(dx, dz), face = Math.atan2(dx, dz); let walk = 0, look = 0; if (c.hi > 0) c.hi -= dt; c.wave += ((c.hi > 1 ? 1 : 0) - c.wave) * Math.min(1, dt * 7);
        if (c.still) { turn(c.g, c.hi > 0 ? face : c.still[2] + (c.i ? 0 : Math.sin(time * .23) * .3), dt * 4); if (c.i && c.hi <= 0) look = Math.sin(time * .5 + c.i * 2) * .25; }
        else { const ax = p.x + c.dir * .5, ahead = c.dir * dx > -.2 && Math.abs(dx) < 1.15 && Math.abs(dz) < .75, other = cast.some(o => o !== c && !o.still && o.g.visible && o.lane === c.lane && o.dir === c.dir && c.dir * (o.g.position.x - p.x) > 0 && Math.abs(o.g.position.x - p.x) < 1); c.go += ((ahead || other || c.hi > 0 ? 0 : 1) - c.go) * Math.min(1, dt * 6); walk = c.go < .05 ? 0 : c.go; const side = c.dir * .2, z1 = laneZ(c.lane, ax) + side, a = Math.atan2(ax - p.x, z1 - p.z); p.x += Math.sin(a) * c.v * walk * dt; p.z += Math.cos(a) * c.v * walk * dt; turn(c.g, c.hi > 0 ? face : a, dt * 5);
          if (Math.abs(p.x) > 40.5) { c.dir = -c.dir; c.lane = 1 - c.lane; p.x = Math.sign(p.x) * 40.4; p.z = laneZ(c.lane, p.x); c.g.rotation.y = c.dir * Math.PI / 2; } }
        if (d < 3.2 && c.hi <= 0) { const r = Math.atan2(Math.sin(face - c.g.rotation.y), Math.cos(face - c.g.rotation.y)); if (Math.abs(r) < 1.7) look = Math.max(-.85, Math.min(.85, r)); }
        c.look = (c.look || 0) + (look - (c.look || 0)) * Math.min(1, dt * 4); if (d < 30 || (Math.floor(time * 30) + c.i) % 3 === 0) people.pose(c.g, time * (c.still ? 1 : c.v * .82), { walk, wave: c.wave, look: c.look });
        c.hit.position.set(p.x, .9, p.z); const o = c.hit.userData; o.at.set(p.x, 1.45, p.z); o.st.x = p.x - dx / (d || 1) * -1.1; o.st.z = p.z - dz / (d || 1) * -1.1; } };

    const cD = new T.Color(0xfff3dc), cN = new T.Color(0xa9bafa), cW = new T.Color(); let park = 0, had = 0; const at0 = { x: 0, z: 0 };
    const me = { sc, hits, van, grow, spawn: { x: 0, z: 1.5, yaw: Math.PI },
      solid: (x, z, r = .3) => Math.abs(x) > ENDX - r || z < HOME + r + .1 || z > SHOP - r - .1 || (van.visible && Math.abs(x - van.position.x) < 2.4 + r && Math.abs(z - van.position.z) < 1 + r) || (tr && Math.abs(x - tr.g.position.x) < tr.len / 2 + r && Math.abs(z - LANE) < .9 + r) || solid.some(b => Math.abs(x - b[0]) < b[2] + r && Math.abs(z - b[1]) < b[3] + r) || cast.some(c => c.g.visible && Math.hypot(x - c.g.position.x, z - c.g.position.z) < .26 + r && Math.hypot(at0.x - c.g.position.x, at0.z - c.g.position.z) >= .26 + r), cast,
      greet(w) { const c = cast.find(q => q.w === w); if (c) c.hi = 2.6; },
      // eta: seconds until the van is at the door, 0 when nothing is on its way
      update(time, dt, { day, eta, at, busy, hour = 13, on = 1 }) {
        if (at) { at0.x = at.x; at0.z = at.z; } stroll(time, dt, day, at0, busy); if (live) live(time, day, on);
        const dk = 1 - day, low = 1 - Math.abs(day * 2 - 1);
        sc.fog.color.setHex(0x263353).lerp(cW.setHex([0xd1dce7,0xd4e6f5,0xb8e2ef,0xf2ceb0][city]),day).lerp(cW.setHex(0xfaa078),low*.45);
        // the sun runs along the street: mornings light the shops across, afternoons your side. Shade is never grey
        const h = Math.max(6.5, Math.min(18.5, hour)), u = (h - 12.5) / 6, side = Math.tanh((h - 12.6) * 2.2); sun.position.set(-(4 * Math.sign(u || 1) * Math.min(1, Math.abs(u) * 8) + 14 * u), 17 - 9 * u * u, 6 + 9 * side); if (day < .25) sun.position.set(-12, 18, 15);
        hemi.intensity = .5 + day * 1.25; hemi.color.copy(cN).lerp(cW.setHex(0xe9ecff), day); hemi.groundColor.setHex(0x3a3f55).lerp(cW.setHex(L.shade), day); sun.intensity = .42 + day * 2.8; sun.color.copy(cN).lerp(cW.setHex(L.dusk).lerp(cD, 1 - low), day); noon.forEach(m => m.opacity = day); pool.opacity = dk * .55; pool.visible = dk > .05; const lit = Math.max(0, Math.min(1, (day - .4) * 2.4)); F.day(lit); cars.light(day); shopM.forEach(m => m.color.setScalar(1 - lit * .24)); P1.forEach((l, i) => l.intensity = dk * (i > 1 ? 16 : 22) + (i > 1 ? 4 : 0));
        if (eta > 0 && eta < 7) { const u = eta / 7; van.visible = true; van.position.x = 5.2 + 48 * u * u; van.position.y = Math.abs(Math.sin(time * 22)) * .012 * Math.min(1, u * 5); place(inZ); had = 1; park = 4; vv = 0; for (const w of vn.wheels) w.rotation.z += dt * u * 36; }
        else if (had) { park -= dt; if (park < 0) { const stop = ahead(van.position.x - 1, 3.4, 8.3, at) || (van.position.x > 5 && tr && tr.g.position.x > -4 && tr.g.position.x < 34); vv = stop ? Math.max(0, vv - dt * 14) : Math.min(11, vv + dt * 3.2); van.position.x -= vv * dt; van.position.y = 0; place(outZ); for (const w of vn.wheels) w.rotation.z += vv * dt * 2.7; } if (van.position.x < -54) { had = 0; van.visible = false; } }
        if (tr) { const p = tr.g.position, stop = ahead(p.x - 1, 5, 8.8, at) || (van.visible && van.position.z > 5.2 && van.position.x < p.x && van.position.x > p.x - 8.5); tr.v = stop ? Math.max(0, tr.v - dt * 13) : Math.min(8.5, tr.v + dt * 4); p.x -= tr.v * dt; for (const w of tr.wheels) w.rotation.z += tr.v * dt * 3; if (p.x < -54) { tr.g.visible = false; tr = null; trT = 7 + Math.random() * 9; } }
        else if ((trT -= dt) < 0 && !(eta > 0 && eta < 10)) { tr = drive[trN++ % 2]; tr.g.position.x = 54; tr.g.visible = true; tr.v = 8.5; }
        if (flakes) { const { p, g } = flakes; for (let i = 0; i < p.length; i += 3) { p[i + 1] -= dt * (.7 + (i % 7) * .08); p[i] += Math.sin(time + i) * dt * .15; if (p[i + 1] < 0) p[i + 1] = 9; } g.attributes.position.needsUpdate = true; }
        if (own.cat) { const u = own.cat.userData; if (u.head) u.head.rotation.y = Math.sin(time * .7) * .3; own.cat.scale.y = 1.55 + Math.sin(time * 2.2) * .012; } },
      dispose() { mineOwn.forEach(x => x.dispose && x.dispose()); own.forEach(x => x.dispose && x.dispose()); sun.shadow.map && sun.shadow.map.dispose(); sc.clear(); } };
    return me;
  } };
})();
