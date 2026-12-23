// What you see through the glass of the tower: a whole town far below, with roads, cars, clouds and the painted horizon.
(() => {
  const DOWN = -46, CELL = 14, ROAD = 4.2, FAR = 165;
  // per city: walls, roofs, blocks between the houses, trees, usual height, haze at night and by day
  const LOOK = [
    { wall: [0xb0664a, 0xd6b78c, 0x8f9d94, 0xc9b9a4, 0x8a93a0], roof: [0x7a4234, 0x566270, 0x8a4e3c], land: 0x7d8a72, leaf: 0x4f8a4a, tall: 1, night: 0x3a2a40, day: 0xe9dfcb },
    { wall: [0x8e6a5e, 0x7d93a3, 0xb7c4cc, 0x6f5a58, 0x9fb1bd], roof: [0xf2f7fa, 0xe6eff5, 0xfbfdff], land: 0xe9f1f6, leaf: 0x2f5a49, tall: .85, night: 0x1c3550, day: 0xe3edf3 },
    { wall: [0xf4d9b8, 0xffefcc, 0xf0b79a, 0x9fd0cc, 0xe9e4da], roof: [0x287e88, 0xd98a66, 0xe9e2d2], land: 0x9fb56f, leaf: 0x3d8a4f, tall: 1, night: 0x4d3350, day: 0xdcecec, sea: 1 },
    { wall: [0xd38450, 0xe7ae72, 0xc98a5e, 0xf0cf9c, 0xb8785a], roof: [0xe0b98a, 0xc99a68, 0xf0d9b0], land: 0xe2bd85, leaf: 0x6f8a4c, tall: .6, night: 0x4a2838, day: 0xf3dfb6 }];
  // the coast runs north to south on the right hand side
  const coast = z => 52 + Math.sin(z * .045) * 9 + Math.sin(z * .013 + 1) * 12, GCOAST = 'float coast(float z) { return 52. + sin(z * .045) * 9. + sin(z * .013 + 1.) * 12.; }';
  const NOISE = 'float h1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }';
  const TAIL = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';

  window.HEHeights = { DOWN, create(T, { city, night, noon, rng }) {
    const C = LOOK[city], G = new T.Group(), own = [], U = { uDay: { value: 0 }, uLow: { value: 0 }, uTime: { value: 0 }, uNight: { value: new T.Color(C.night) }, uNoon: { value: new T.Color(C.day) }, uSun: { value: new T.Vector3(.45, .7, .55).normalize() } };
    const HAZE = 'uniform float uDay, uLow, uTime; uniform vec3 uNight, uNoon, uSun; vec3 hazeC() { return mix(uNight, mix(uNoon, uNoon * vec3(1.05, .78, .6), uLow), uDay); } vec3 haze(vec3 c, float d) { return mix(c, hazeC(), pow(smoothstep(30., ' + FAR.toFixed(1) + ', d), 1.7) * .97); }\n';

    // ---- buildings: one mesh. Windows are drawn by the shader from positions in metres
    const pos = [], nor = [], col = [], cel = [], tc = new T.Color(), top = new T.Color(), lamps = [];
    const box = (x, z, w, d, y0, h, wall, roof, seed) => { const X0 = x - w / 2, X1 = x + w / 2, Z0 = z - d / 2, Z1 = z + d / 2, Y0 = DOWN + y0, Y1 = Y0 + h;
      const quad = (a, b, c2, d2, n, c, uv) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...[a, b, c2, d2][i]); nor.push(...n); col.push(c.r, c.g, c.b); cel.push(...uv[i], seed); } };
      tc.set(wall); top.set(roof); const s = (l, n, a, b) => quad([...a.slice(0, 1), Y0, a[1]], [b[0], Y0, b[1]], [b[0], Y1, b[1]], [a[0], Y1, a[1]], n, tc, [[0, 0], [l, 0], [l, h], [0, h]]);
      s(w, [0, 0, 1], [X0, Z1], [X1, Z1]); s(w, [0, 0, -1], [X1, Z0], [X0, Z0]); s(d, [1, 0, 0], [X1, Z1], [X1, Z0]); s(d, [-1, 0, 0], [X0, Z0], [X0, Z1]);
      quad([X0, Y1, Z1], [X1, Y1, Z1], [X1, Y1, Z0], [X0, Y1, Z0], [0, 1, 0], top, [[0, 0], [0, 0], [0, 0], [0, 0]]); };
    const pick = a => a[Math.floor(rng() * a.length)], trees = [], N = Math.ceil(150 / CELL);
    for (let i = -N; i <= N; i++) for (let j = -N; j <= 7; j++) { const x = i * CELL, z = j * CELL, r = Math.hypot(x, z); if (r > 148 || (Math.abs(x) < 20 && Math.abs(z) < 16)) continue; if (C.sea && x > coast(z) - 9) continue;
      const S = CELL - ROAD - .8, u = rng(), near = r < 34; if (u < .1) { for (let k = 0; k < 7; k++) trees.push([x + (rng() - .5) * S, z + (rng() - .5) * S, 1 + rng() * 1.2]); continue; }
      // a few towers of the same height as ours, the rest stays well below the windows
      const big = r > 36 && r < 118 && rng() < (C.tall > .7 ? .085 : .035), k = Math.max(.35, 1 - r / 260) * C.tall, H = big ? 40 + rng() * 26 : (6 + Math.pow(rng(), 1.6) * (near ? 18 : 25)) * k;
      if (big) { const w = S * (.72 + rng() * .2), wall = pick([0x5f7f95, 0x6d7f8c, 0x86959c, 0x4f6a7f]), sd = rng() * 90 + 100; box(x, z, w, w, 0, H * .72, wall, 0x59636b, sd); box(x, z, w * .76, w * .76, H * .72, H * .28, wall, C.roof[0], sd); box(x, z, .3, .3, H, 5, 0x59636b, 0x59636b, 0); lamps.push(x, DOWN + H + 5.2, z); }
      else if (u < .55) { const w = S * (.8 + rng() * .2), d = S * (.7 + rng() * .3), wall = pick(C.wall), roof = pick(C.roof); box(x, z, w, d, 0, H, wall, roof, rng() * 90 + 1); if (H > 12) box(x + w * .14, z - d * .1, w * .42, d * .4, H, 2.2, wall, roof, 0); }
      else { const q = S / 2; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { if (rng() < .1) { trees.push([x + a * q / 2, z + b * q / 2, 1.3 + rng()]); continue; } box(x + a * q / 2, z + b * q / 2, q - .5 - rng() * .8, q - .5 - rng() * .8, 0, H * (.45 + rng() * .5), pick(C.wall), pick(C.roof), rng() * 90 + 1); } } }
    const geo = new T.BufferGeometry(); for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['tint', col, 3], ['cell', cel, 3]]) geo.setAttribute(k, new T.Float32BufferAttribute(a, n));
    const town = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: U, vertexShader: 'attribute vec3 tint; attribute vec3 cell; varying vec3 vC, vN, vW, vP; void main() { vC = tint; vN = normal; vW = cell; vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: HAZE + NOISE + `varying vec3 vC, vN, vW, vP; void main() { float up = step(.5, vN.y), d = distance(vP, cameraPosition); vec3 dayL = vec3(.42, .47, .55) + vec3(1., .93, .8) * max(dot(vN, uSun), 0.) * .95; vec3 c = vC * mix(vec3(.05, .055, .09), dayL, uDay); c *= mix(.62, 1., smoothstep(${DOWN}., ${DOWN + 9}., vP.y));
        if (up < .5 && vW.z > .5) { float tower = step(95., vW.z); vec2 g = mix(vec2(1.7, 2.7), vec2(1.15, 2.3), tower), q = vW.xy / g, f = fract(q), id = floor(q), w = fwidth(q) * .75; vec2 lo = mix(vec2(.24, .28), vec2(.08, .14), tower), hi = 1. - lo; vec2 m = smoothstep(lo - w, lo + w, f) * (1. - smoothstep(hi - w, hi + w, f)); float seen = 1. - smoothstep(.35, 1.1, max(w.x, w.y)), area = (hi.x - lo.x) * (hi.y - lo.y), win = mix(area, m.x * m.y, seen), r = h1(id + vW.z * 7.3), on = mix(.42, step(.5, r), seen);
          vec3 lit = mix(vec3(1., .66, .3), vec3(.75, .88, 1.), step(.86, h1(id.yx + vW.z))) * (.55 + .9 * h1(id + 3.1)); c = mix(c, mix(vec3(.012, .016, .035) + lit * on * 1.25, mix(vec3(.10, .15, .2), hazeC() * .6, .35 + .4 * tower), uDay), win); }
        gl_FragColor = vec4(haze(c, d), 1.);` + TAIL })); G.add(town);

    // ---- streets with moving headlights, blocks, and the sea in the bay
    const land = new T.PlaneGeometry(FAR * 2 + 10, FAR * 2 + 10); land.rotateX(-Math.PI / 2); land.translate(0, DOWN, 0);
    const ground = new T.Mesh(land, new T.ShaderMaterial({ uniforms: { ...U, uLand: { value: new T.Color(C.land) }, uSea: { value: C.sea ? 1 : 0 } }, vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: HAZE + NOISE + GCOAST + `uniform vec3 uLand; uniform float uSea; varying vec3 vP;
        float cars(float a, float x, float dir, float k) { float s = a * .22 + dir * uTime * (.5 + .35 * h1(vec2(k, 3.))), i = floor(s), f = fract(s) - .5; return step(.52, h1(vec2(i, k + dir))) * smoothstep(.13, .02, length(vec2(f / .22 * .11, x))); }
        void main() { float d = distance(vP, cameraPosition), S = ${CELL.toFixed(1)}; vec2 p = vP.xz, c0 = floor(p / S + .5), f = (fract(p / S + .5) - .5) * S, e = S * .5 - abs(f); vec2 k = floor(p / S); float rd = ${(ROAD / 2).toFixed(2)}, ax = step(e.x, rd), az = step(e.y, rd), road = max(ax, az);
          vec3 c = mix(uLand * (.82 + .3 * h1(c0)), vec3(.16, .17, .19), road); c = mix(c, vec3(.6, .6, .58), (1. - road) * step(min(e.x, e.y), rd + .5)); c *= mix(vec3(.05, .055, .09), vec3(1.05, 1.02, .98), uDay);
          float dim = 1. - .8 * uDay; vec3 g = vec3(0.); float ex = p.x - (k.x + .5) * S, ez = p.y - (k.y + .5) * S; if (ax > .5) { g += vec3(1., .9, .68) * cars(p.y, (ex - .85) * .35, 1., k.x) + vec3(1., .12, .06) * cars(p.y, (ex + .85) * .35, -1., k.x); } if (az > .5) { g += vec3(1., .9, .68) * cars(p.x, (ez - .85) * .35, 1., k.y + 40.) + vec3(1., .12, .06) * cars(p.x, (ez + .85) * .35, -1., k.y + 40.); }
          c += g * 1.6 * dim; c += vec3(1., .55, .2) * road * .16 * (1. - uDay);
          if (uSea > .5) { float s = p.x - coast(p.y); vec3 w = mix(vec3(.02, .035, .08), mix(vec3(.18, .62, .66), vec3(.05, .34, .5), smoothstep(0., 60., s)), uDay); float r = sin(p.x * .7 + uTime * .8 + sin(p.y * .5)) * sin(p.y * .9 - uTime * .5); w += smoothstep(.75, 1., r) * mix(vec3(.12, .08, .08), vec3(.3), uDay); vec3 sand = vec3(.93, .8, .56) * mix(vec3(.09, .08, .1), vec3(1.), uDay); c = mix(c, sand, smoothstep(-7., -6., s)); c = mix(c, mix(vec3(1.) * mix(.12, .95, uDay), w, smoothstep(.2, 1.6, s + sin(p.y * .4 + uTime * .6) * .7)), smoothstep(0., .4, s)); }
          gl_FragColor = vec4(haze(c, d), 1.);` + TAIL })); G.add(ground);

    // ---- trees in the parks
    { const g = city === 1 ? new T.ConeGeometry(.8, 2.6, 7) : new T.IcosahedronGeometry(1, 0), m = new T.InstancedMesh(g, new T.ShaderMaterial({ uniforms: { ...U, uLeaf: { value: new T.Color(C.leaf) } }, vertexShader: 'varying vec3 vN, vP; void main() { vN = normal; vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: HAZE + 'uniform vec3 uLeaf; varying vec3 vN, vP; void main() { vec3 c = uLeaf * mix(vec3(.06, .07, .1), vec3(.5) + vec3(.8, .75, .65) * max(dot(normalize(vN), uSun), 0.), uDay); gl_FragColor = vec4(haze(c, distance(vP, cameraPosition)), 1.);' + TAIL }), Math.max(1, trees.length)), q = new T.Matrix4(); trees.forEach(([x, z, s], i) => m.setMatrixAt(i, q.makeScale(s, s, s).setPosition(x, DOWN + s * 1.1, z))); m.count = trees.length; m.frustumCulled = false; G.add(m); }

    // ---- the painted horizon, wrapped around and melting into the haze below and one plain colour above
    const topOf = t => { const d = t.image.getContext('2d').getImageData(4, 1, 1, 1).data; return new T.Color().setRGB(d[0] / 255, d[1] / 255, d[2] / 255, T.SRGBColorSpace); };
    const sky = new T.Mesh(new T.SphereGeometry(FAR, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { ...U, tN: { value: night }, tD: { value: noon }, cN: { value: topOf(night) }, cD: { value: topOf(noon) } }, vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: HAZE + `uniform sampler2D tN, tD; uniform vec3 cN, cD; varying vec3 vP; void main() { vec3 n = normalize(vP); float a = atan(n.x, -n.z) / 6.2831853 * 10. + .25, u = abs(fract(a * .5) * 2. - 1.), y = n.y / max(.05, length(n.xz)) * ${FAR.toFixed(1)}, v = (y + 35.) / 54.; vec2 q = vec2(u, clamp(v, .004, .985)); vec3 c = mix(texture2D(tN, q).rgb, texture2D(tD, q).rgb * mix(vec3(1.), vec3(1.1, .74, .56), uLow), uDay), t = mix(cN, cD * mix(vec3(1.), vec3(.95, .72, .68), uLow), uDay); c = mix(c, t, smoothstep(.62, .95, v)); c = mix(hazeC(), c, smoothstep(.02, .26, v)); gl_FragColor = vec4(c, 1.);` + TAIL })); sky.renderOrder = -5; sky.frustumCulled = false; G.add(sky);

    // ---- thin clouds that drift past below the windows, and red lights on the tall roofs
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; { const g = cv.getContext('2d'); for (let i = 0; i < 26; i++) { const x = 60 + rng() * 136, y = 46 + rng() * 36, r = 18 + rng() * 28, m = g.createRadialGradient(x, y, 1, x, y, r); m.addColorStop(0, 'rgba(255,255,255,.3)'); m.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = m; g.fillRect(0, 0, 256, 128); } } const ct = new T.CanvasTexture(cv); own.push(ct);
    const cm = new T.MeshBasicMaterial({ map: ct, transparent: true, opacity: .4, depthWrite: false, fog: false }), pg = new T.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2); const NC = 12, clouds = new T.InstancedMesh(pg, cm, NC), at = Array.from({ length: NC }, (_, i) => [(i / NC - .5) * 260, -11 - rng() * 11, -24 - rng() * 95, 44 + rng() * 40, .5 + rng() * .5]), mm = new T.Matrix4(); clouds.frustumCulled = false; G.add(clouds);
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lamps, 3)); const lm = new T.PointsMaterial({ color: 0xff3a2a, size: 2.4, map: ct, transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending }), red = new T.Points(lg, lm); red.frustumCulled = false; G.add(red);
    const day0 = new T.Color(0xffffff), dark = new T.Color(C.night).multiplyScalar(1.5);
    return { group: G, haze: U.uNight.value, dispose: () => own.forEach(x => x.dispose()), update(time, day) { U.uDay.value = day; U.uLow.value = 1 - Math.abs(day * 2 - 1); U.uTime.value = time % 3600; cm.color.copy(dark).lerp(day0, day); cm.opacity = .34 + .3 * day; lm.opacity = (Math.sin(time * 2.4) > -.2 ? .95 : .1) * (1 - .7 * day);
      at.forEach(([x, y, z, w, v], i) => clouds.setMatrixAt(i, mm.makeScale(w, 1, w * .5).setPosition((x + time * v + 130) % 260 - 130, y, z))); clouds.instanceMatrix.needsUpdate = true; } };
  } };
})();
