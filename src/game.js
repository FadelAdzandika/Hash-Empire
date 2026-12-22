(() => {
const $ = i => document.getElementById(i), T3 = THREE, V = (x, y, z) => new T3.Vector3(x, y, z), R = (a = 1) => (Math.random() - .5) * 2 * a, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DEMO = window.HE_DEMO || null, KEY = 'hash-empire-1', TC = [0, '#8fd16a', '#38bdf8', '#ff7a2f', '#e858c8', '#7df9ff'], GOLD = '#ffd24a', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const num = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }), fmt = n => { const a = Math.abs(n); return '$' + (a >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : a >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : a >= 1e5 ? num(Math.floor(n / 1e3)) + 'K' : a < 10 && a % 1 ? n.toFixed(1) : num(Math.floor(n))); };

// ---------- DOM
const app = $('app');
const line = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>', met = (id, n) => `<div class="m" id="${id}"><span class="n">${n}</span><span class="bar"><i></i></span><span class="v"></span></div>`;
if (window.top === window) document.body.classList.add('solo');
app.insertAdjacentHTML('beforeend', `<div id="bar"><div id="top"><div id="cash"></div><div id="rate"></div></div>
<div id="market"><div class="c"><div id="coins"></div><div id="price"></div></div><canvas id="chart" width="220" height="60"></canvas><button id="sell" data-key="Q">Sell</button></div>
<div id="meters">${met('mPow', 'Power')}${met('mHeat', 'Heat')}</div>
<div id="sys"><button id="snd" title="Sound" aria-label="Sound"></button><button id="full" title="Full screen" aria-label="Full screen"></button><button id="rst" title="Start over" aria-label="Start over"></button></div></div>
<div id="goal"><span class="t"></span><span class="r"></span></div>
<div id="cross"></div><div id="hint"></div><div id="msg" role="status"></div>
<div id="keys"></div><div id="fps"></div><div id="stick"><i></i></div>
<div id="acts"><button id="oc" data-key="Hold Space" aria-label="Hold to overclock">Overclock<i></i></button><button id="pcb" data-key="B">Computer</button></div><div id="fade"></div>`);
const SPK = 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z', sndIc = () => { $('snd').innerHTML = line(SPK + (muted ? 'M16 9.5l5 5M21 9.5l-5 5' : 'M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11')); };
$('full').innerHTML = line('M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'); $('rst').innerHTML = line('M5 5v5h5M5.6 10A7.5 7.5 0 1 1 4.6 14');
let msgT = 0; const say = (m, t = 2.2) => { if (pc) toast(m); $('msg').textContent = m; $('msg').classList.add('show'); msgT = t; };
const pops = [], pop = (m, x = .5, y = .45) => { if (pops.length > 7) pops.shift().e.remove(); const e = document.createElement('div'); e.className = 'pop'; e.textContent = m; app.append(e); pops.push({ e, x, y, l: 1 }); };

// ---------- suara
let AC, mas, hum, hg, muted = false; sndIc();
const audio = () => {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  if (DEMO) return;
  try { AC = new AudioContext(); mas = AC.createGain(); mas.gain.value = .8; mas.connect(AC.destination); hum = AC.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 58; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 170; hg = AC.createGain(); hg.gain.value = 0; hum.connect(f).connect(hg).connect(mas); hum.start(); } catch (e) { AC = null; }
};
const tone = (f, d, v = .06, w = 'triangle', dl = 0, to) => { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + dl; o.type = w; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(g).connect(mas); o.start(t); o.stop(t + d); };
const noise = (d, v, fq) => { if (!AC) return; const n = AC.sampleRate * d | 0, b = AC.createBuffer(1, n, AC.sampleRate), q = b.getChannelData(0); for (let i = 0; i < n; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = fq; g.gain.value = v; s.connect(f).connect(g).connect(mas); s.start(); };
const chord = (a, v = .06) => a.forEach((f, i) => tone(f, .45, v, 'triangle', i * .07));

// ---------- dasar 3D
const ren = new T3.WebGLRenderer({ antialias: !window.HE_NOAA, preserveDrawingBuffer: !!window.HE_STILL, powerPreference: 'high-performance' });
const LITE = window.HE_LITE ?? true; let pr = 1, scale = 1; const setPr = () => { const w = app.clientWidth || 800, h = app.clientHeight || 500; pr = Math.min(devicePixelRatio, 1.5, Math.sqrt(1.6e6 / (w * h))) * scale; ren.setPixelRatio(pr); }; ren.shadowMap.enabled = true; ren.shadowMap.type = T3.PCFSoftShadowMap; ren.toneMapping = T3.ACESFilmicToneMapping; ren.toneMappingExposure = 1.1; app.prepend(ren.domElement);
const cv = ren.domElement, sc = new T3.Scene(), cam = new T3.PerspectiveCamera(70, 1.6, .05, 200); cam.rotation.order = 'YXZ'; sc.add(cam);
const fit = () => { const w = app.clientWidth, h = app.clientHeight; if (!w || !h) return; setPr(); ren.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 82 : 70; cam.updateProjectionMatrix(); };
new ResizeObserver(fit).observe(app); fit();
// bahan lebih ringan: Lambert menggantikan PBR untuk ruangan dan perangkat
class Lite extends T3.MeshLambertMaterial { constructor(o = {}) { const q = { ...o }; for (const k of ['roughness', 'metalness', 'roughnessMap', 'metalnessMap', 'envMapIntensity', 'clearcoat', 'clearcoatRoughness', 'transmission', 'thickness', 'ior', 'reflectivity', 'sheen']) delete q[k]; super(q); this.roughness = o.roughness ?? 1; this.metalness = o.metalness ?? 0; if (this.metalness > .3) this.color.multiplyScalar(1 - this.metalness * .25); } }
const TL = LITE ? { ...T3, MeshStandardMaterial: Lite, MeshPhysicalMaterial: Lite } : T3; ren.shadowMap.autoUpdate = false;
const models = HEModels.create(TL), world = HEWorld.create(TL, { scene: sc, renderer: ren });
let saved = null; if (!DEMO) try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
const ev = {}, sim = HESim.create(saved, (e, ...a) => ev[e] && ev[e](...a)), S = sim.S; let L = HELayout[S.stage];
const save = () => { if (!DEMO) try { localStorage.setItem(KEY, JSON.stringify(S, (k, v) => k[0] === '_' ? undefined : v)); } catch (e) {} };

// ---------- grafik harga (HUD, monitor, layar dinding)
const sc2 = document.createElement('canvas'); sc2.width = 512; sc2.height = 288;
const stx = new T3.CanvasTexture(sc2); stx.colorSpace = T3.SRGBColorSpace; const scrM = new T3.MeshBasicMaterial({ map: stx, toneMapped: false });
function chart(c, big) {
  const g = c.getContext('2d'), w = c.width, h = c.height, H = sim.hist, lo = Math.min(...H, 12) * .9, hi = Math.max(...H, 30) * 1.08, col = S.price >= 20 ? '#43d9a3' : '#ff6a55', t = big ? h * .34 : 6;
  g.clearRect(0, 0, w, h);
  if (big) { g.fillStyle = '#0d1418'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1d2a31'; g.lineWidth = 1; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(i * w / 8, t); g.lineTo(i * w / 8, h); g.stroke(); } }
  const X = i => i / (H.length - 1) * (w - (big ? 14 : 6)), Y = v => t + (h - t - 6) * (1 - (v - lo) / (hi - lo));
  g.beginPath(); H.forEach((v, i) => i ? g.lineTo(X(i), Y(v)) : g.moveTo(0, Y(v))); g.strokeStyle = col; g.lineWidth = big ? 5 : 3; g.lineJoin = 'round'; g.stroke();
  if (!big) return; g.lineTo(X(H.length - 1), h); g.lineTo(0, h); g.globalAlpha = .18; g.fillStyle = col; g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(X(H.length - 1), Y(H[H.length - 1]), big ? 8 : 4, 0, 7); g.fill();
  if (big) { g.fillStyle = '#ffc93c'; g.font = '800 58px system-ui'; g.fillText(fmt(S.price), 18, 62); g.fillStyle = '#d7e3e8'; g.font = '700 25px system-ui'; g.textAlign = 'right'; g.fillText(fmt(sim.rate()) + '/s', w - 18, 38); g.fillText(sim.cards() + ' cards', w - 18, 70); g.textAlign = 'left'; }
}

// grafik bursa: skala harga, garis, harga terakhir
function tradeChart(c) {
  const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  const g = c.getContext('2d'), H = sim.hist, hi0 = Math.max(...H, 30), st = [5, 10, 20, 25, 50, 100, 200].find(v => hi0 / v <= 6) || 500, hi = Math.ceil(hi0 * 1.04 / st) * st, R0 = w - 56, B = h - 24, Y = v => B - v / hi * (B - 12), X = i => i / (H.length - 1) * R0, last = H[H.length - 1], col = last >= 20 ? '#5cc998' : '#f0806c';
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.font = '13px Bahnschrift, system-ui'; g.textBaseline = 'middle'; g.lineWidth = 1;
  for (let v = 0; v <= hi; v += st) { const y = Math.round(Y(v)) + .5; g.strokeStyle = '#262c30'; g.beginPath(); g.moveTo(0, y); g.lineTo(R0, y); g.stroke(); if (Math.abs(Y(v) - Y(last)) > 16) { g.fillStyle = '#a5abaf'; g.fillText('$' + v, R0 + 10, y); } }
  g.fillStyle = '#a5abaf'; g.fillText('45 seconds ago', 0, h - 9); g.textAlign = 'right'; g.fillText('now', R0, h - 9); g.textAlign = 'left';
  g.beginPath(); H.forEach((v, i) => i ? g.lineTo(X(i), Y(v)) : g.moveTo(0, Y(v))); g.strokeStyle = col; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke();
  const y = Y(last); g.fillStyle = col; g.fillRect(R0 + 3, y - 11, 46, 22); g.fillStyle = '#121619'; g.fillText(fmt(last), R0 + 10, y + 1);
}

// ---------- isi ruangan
const props = new T3.Group(); sc.add(props);
const hits = [], HM = new T3.MeshBasicMaterial({ visible: false }), rackG = []; let desk, brk, cool, robo, pad, grid;
const hit = (w, h, d, x, y, z, ry, o) => { const m = new T3.Mesh(new T3.BoxGeometry(w, h, d), HM); m.position.set(x, y, z); m.rotation.y = ry; m.userData = o; props.add(m); m.updateMatrixWorld(true); hits.push(m); };
const front = (o, d) => ({ x: o.x + Math.sin(o.ry) * d, z: o.z + Math.cos(o.ry) * d });
const shadow = g => g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
const padC = document.createElement('canvas'); padC.width = 256; padC.height = 128; const padT = new T3.CanvasTexture(padC); padT.colorSpace = T3.SRGBColorSpace;
function furnish() {
  props.clear(); hits.length = 0; rackG.length = 0; opening.length = 0; padS = '';
  S.racks.forEach((r, i) => { const p = L.racks[i], g = models.rack(S.rackLv); g.position.set(p.x, 0, p.z); g.rotation.y = p.ry; props.add(g); g.updateMatrixWorld(true); rackG.push(g); g.traverse(o => { if (o.isMesh) o.receiveShadow = true; }); const f = front(p, .1); hit(1.5, 2.1, .75, f.x, 1.05, f.z, p.ry, { k: 'rack', i, st: front(p, 1.25), at: V(p.x, 1.2, p.z) }); });
  pad = null; const n = S.racks.length;
  if (n < sim.slots()) {
    const p = L.racks[n], w = new T3.LineSegments(new T3.EdgesGeometry(new T3.BoxGeometry(1.44, 2.05, .56)), new T3.LineBasicMaterial({ color: '#ffc93c', transparent: true, opacity: .55 })), s = new T3.Mesh(new T3.PlaneGeometry(1.1, .55), new T3.MeshBasicMaterial({ map: padT, transparent: true, toneMapped: false }));
    pad = new T3.Group(); w.position.y = 1.04; s.position.set(0, 1.35, .3); pad.add(w, s); pad.position.set(p.x, 0, p.z); pad.rotation.y = p.ry; props.add(pad);
    const f = front(p, .1); hit(1.5, 2.1, .7, f.x, 1.05, f.z, p.ry, { k: 'pad', st: front(p, 1.3), at: V(p.x, 1.2, p.z) });
  }
  desk = models.desk(S.desk); desk.position.set(L.desk.x, 0, L.desk.z); desk.rotation.y = L.desk.ry; shadow(desk); const scr = desk.userData.screen; if (scr) { scr.material = scrM; scr.castShadow = false; } props.add(desk);
  hit(1.5, 1.6, .8, L.desk.x, .8, L.desk.z, L.desk.ry, { k: 'desk', st: front(L.desk, 1.05), at: V(L.desk.x, 1.05, L.desk.z) });
  const b = L.breaker; brk = models.breaker(); brk.position.set(b.x, b.y, b.z); brk.rotation.y = b.ry; props.add(brk); hit(.65, .9, .35, b.x, b.y, b.z, b.ry, { k: 'breaker', st: front(b, .95), at: V(b.x, b.y, b.z) });
  cool = null; if (S.cool) { const lv = S.stage ? clamp(S.cool, 2, 4) : Math.min(4, S.cool); cool = models.cooler(lv); if (lv === 1) { cool.position.set(-3, 0, -1.05); cool.rotation.y = 1.9; } else { cool.position.set(L.ac.x, L.ac.y, L.ac.z); cool.rotation.y = L.ac.ry; } props.add(cool); }
  robo = null; if (S.robot) { robo = models.robot(); robo.position.set(L.delivery.x + .9, 0, L.delivery.z - .3); robo.userData.to = robo.position.clone(); robo.add(blob(1)); props.add(robo); }
  S.boxes.forEach(b => b._m = null); syncBoxes(true); mkGrid(); ren.shadowMap.needsUpdate = true;
}
const boxPos = i => V(L.delivery.x + (i % 2 ? .3 : -.3), (i >> 2) * .37, L.delivery.z + ((i >> 1) % 2 ? .26 : -.22));
function syncBoxes(quiet) {
  for (let i = hits.length; i--;) if (hits[i].userData.k === 'box') { props.remove(hits[i]); hits.splice(i, 1); }
  S.boxes.forEach((b, i) => { const p = boxPos(i); if (!b._m) { b._m = models.box(b.k); b._m.rotation.y = R(.25); b._m.position.copy(p); b._v = 0; if (!quiet) b._m.position.y = 2.3 + i * .1; b._m.add(blob(.8)); if (!quiet) b._hold = 1; props.add(b._m); } b._m.visible = !b._hold; if (b._hold) { b._p = p; return; } b._p = p; hit(.62, .5, .52, p.x, p.y + .22, p.z, 0, { k: 'box', i, st: { x: L.delivery.x + .1, z: L.delivery.z - 1.05 }, at: p.clone().setY(p.y + .2) }); });
}
const opening = []; const blobM = new T3.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .5, depthWrite: false }), blob = s => { blobM.map = puffT; const m = new T3.Mesh(new T3.PlaneGeometry(s, s), blobM); m.rotation.x = -Math.PI / 2; m.position.y = .012; return m; };

// jalan kaki: petak 0.25 m
const GS = .25;
const solid = (x, z) => { const r = .3; if (Math.abs(x) > L.x - r || Math.abs(z) > L.z - r) return true; for (const b of grid.blk) if (Math.abs(x - b[0]) < b[2] + r && Math.abs(z - b[1]) < b[3] + r) return true; return false; };
function mkGrid() {
  const W = Math.round(L.x * 2 / GS), D = Math.round(L.z * 2 / GS), a = new Uint8Array(W * D), blk = [], rect = (o, w, d) => blk.push(Math.abs(Math.sin(o.ry)) > .5 ? [o.x, o.z, d / 2, w / 2] : [o.x, o.z, w / 2, d / 2]);
  S.racks.forEach((r, i) => rect(L.racks[i], 1.5, .62)); rect(L.desk, 1.5, .75); grid = { W, D, a, blk };
  for (let i = 0; i < W * D; i++) a[i] = solid(-L.x + (i % W + .5) * GS, -L.z + ((i / W | 0) + .5) * GS) ? 1 : 0;
}
function route(tx, tz) {
  const { W, D, a } = grid, c = (x, z) => clamp((z + L.z) / GS | 0, 0, D - 1) * W + clamp((x + L.x) / GS | 0, 0, W - 1), s = c(P.x, P.z), e = c(tx, tz), pv = new Int32Array(W * D).fill(-1), q = [s], ex = e % W, ez = e / W | 0; pv[s] = s; let best = s, bd = 1e9;
  for (let h = 0; h < q.length; h++) {
    const n = q[h], x = n % W, z = n / W | 0, d = Math.hypot(x - ex, z - ez); if (d < bd) { bd = d; best = n; if (d < .5) break; }
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const A = x + i, B = z + j, m = B * W + A; if (A < 0 || B < 0 || A >= W || B >= D || pv[m] >= 0 || a[m] || (i && j && (a[z * W + A] || a[B * W + x]))) continue; pv[m] = n; q.push(m); }
  }
  const o = []; for (let n = best; n !== s; n = pv[n]) o.unshift({ x: -L.x + (n % W + .5) * GS, z: -L.z + ((n / W | 0) + .5) * GS }); return o;
}

// ---------- pemain
const P = { x: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vz: 0, bob: 0, path: null, goal: null, look: null }, keys = {};
const spawn = () => { P.x = L.spawn.x; P.z = L.spawn.z; P.yaw = L.spawn.ry; P.pitch = -.06; P.path = P.goal = P.look = null; };
const reach = o => Math.hypot(o.at.x - P.x, o.at.z - P.z) < 2.15;

// ---------- kartu (instanced)
const pools = {}, dm = new T3.Object3D(), mA = new T3.Matrix4(), mB = new T3.Matrix4(), cc = new T3.Color(), NC = 144, ledM = new T3.MeshBasicMaterial({ toneMapped: false }), glowG = new T3.PlaneGeometry(.78, .62);
function pool(t, g) {
  const k = t + (g ? 'g' : ''); if (pools[k]) return pools[k];
  const p = models.cardParts(t, !!g), mk = (geo, mat, n) => { const m = new T3.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; sc.add(m); return m; };
  const o = { p, n: 0, body: mk(p.body.geometry, p.body.material, NC), led: mk(p.led.geometry, ledM, NC), fan: mk(p.fan.geometry, p.fan.material, NC * p.pivots.length), col: g ? GOLD : TC[t] }; o.glow = mk(glowG, glowM, NC); o.glow.renderOrder = 3; o.glow.setColorAt(0, cc.set('#fff')); o.led.setColorAt(0, cc.set('#fff')); return pools[k] = o;
}
const gc = document.createElement('canvas'); gc.width = gc.height = 64; { const g = gc.getContext('2d'), q = g.createRadialGradient(32, 32, 1, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.62)'); q.addColorStop(.45, 'rgba(255,255,255,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
const glowM = new T3.MeshBasicMaterial({ map: new T3.CanvasTexture(gc), transparent: true, blending: T3.AdditiveBlending, depthWrite: false, toneMapped: false });
let spin = 0;
function drawCards(t, dt) {
  const i = sim.info(), on = !i.trip; spin += dt * (on ? (i.ocOn ? 34 : 17) : 0); for (const k in pools) pools[k].n = 0;
  rackG.forEach((g, ri) => { const r = S.racks[ri]; if (!r) return; r.c.forEach((c, j) => {
    if (!c) return; const q = pool(c.t, c.g), s = g.userData.slots[j], n = q.n; if (n >= NC) return; q.n++;
    c._in = Math.max(0, (c._in || 0) - dt * 3.2); const u = c._in * c._in; dm.position.set(s.x, s.y + u * .05, s.z + u * .7); dm.rotation.set(0, 0, 0); dm.updateMatrix(); mA.multiplyMatrices(g.matrixWorld, dm.matrix); q.body.setMatrixAt(n, mA); q.led.setMatrixAt(n, mA);
    const ph = ri * 1.7 + j * 2.3, fl = !on ? .02 : r.smoke ? (Math.sin(t * 14) > 0 ? 1 : .1) : i.ocOn ? 1.5 + Math.sin(t * 22 + ph) * .5 : .82 + Math.sin(t * 2.2 + ph) * .14 + (Math.sin(t * 9.1 + ph * 3) > .93 ? .5 : 0);
    q.led.setColorAt(n, cc.set(r.smoke && on ? '#ff3322' : q.col).multiplyScalar(fl)); q.glow.setColorAt(n, cc.multiplyScalar(.6)); dm.position.set(0, .02, .13); dm.rotation.set(0, 0, 0); dm.updateMatrix(); q.glow.setMatrixAt(n, mB.multiplyMatrices(mA, dm.matrix));
    q.p.pivots.forEach((v, f) => { dm.position.set(v.x, v.y, v.z); dm.rotation.set(0, 0, r.smoke ? ph : spin * (f % 2 ? 1 : -1) + ph); dm.updateMatrix(); mB.multiplyMatrices(mA, dm.matrix); q.fan.setMatrixAt(n * q.p.pivots.length + f, mB); });
  }); });
  for (const k in pools) { const q = pools[k]; q.body.count = q.led.count = q.glow.count = q.n; q.glow.visible = q.n > 0; if (q.n) q.glow.instanceMatrix.needsUpdate = q.glow.instanceColor.needsUpdate = true; q.fan.count = q.n * q.p.pivots.length; q.body.visible = q.led.visible = q.fan.visible = q.n > 0; if (q.n) q.body.instanceMatrix.needsUpdate = q.led.instanceMatrix.needsUpdate = q.fan.instanceMatrix.needsUpdate = q.led.instanceColor.needsUpdate = true; }
}

// ---------- partikel
const tc = document.createElement('canvas'); tc.width = tc.height = 64; { const g = tc.getContext('2d'), q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.5, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
const puffT = new T3.CanvasTexture(tc), puffs = Array.from({ length: 90 }, () => { const s = new T3.Sprite(new T3.SpriteMaterial({ map: puffT, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; sc.add(s); return { s, l: 0 }; }); let pi = 0;
const puff = (x, y, z, vx, vy, vz, c, r, l, o = .5, g = 0, add) => { const p = puffs[pi++ % puffs.length]; Object.assign(p, { vx, vy, vz, r, l, d: l, o, g }); p.s.visible = true; p.s.position.set(x, y, z); p.s.material.color.set(c); p.s.material.blending = add ? T3.AdditiveBlending : T3.NormalBlending; };
const coins = Array.from({ length: 26 }, () => { const m = models.coin(); m.visible = false; sc.add(m); return { m, l: 0 }; }); let ci = 0;
function coinBurst(n) { const f = V(0, 0, -1).applyEuler(cam.rotation); for (let i = 0; i < n; i++) { const c = coins[ci++ % coins.length]; c.l = 1.5; c.m.visible = true; c.m.position.set(P.x + f.x * 1.1 + R(.3), 1.15 + R(.15), P.z + f.z * 1.1 + R(.3)); c.vx = R(.9); c.vy = 2 + Math.random() * 1.8; c.vz = R(.9); c.w = R(9); } }
const sparks = (p, c, n = 10) => { for (let i = 0; i < n; i++) puff(p.x + R(.2), p.y + R(.1), p.z + R(.1), R(1.3), .4 + Math.random() * 1.5, R(1.3), c, .035 + Math.random() * .03, .5 + Math.random() * .3, 1, 3.5, true); };

// ---------- tangan
let held = null, hk = '', sprT = 0, sprI = -1, kick = 0; const sprayG = models.spray(); cam.add(sprayG); sprayG.visible = false;
function syncHand() { const h = S.hand.length ? S.hand.reduce((a, b) => sim.hashOf(b) > sim.hashOf(a) ? b : a) : null, k = h ? h.t + (h.g ? 'g' : '') : ''; if (k !== hk) { if (held) cam.remove(held); held = h ? models.held(h.t, !!h.g) : null; if (held) { cam.add(held); held.position.y = -.4; } hk = k; } }

// ---------- kejadian
let inst = null, shakeV = 0, wonT = 0;
const slotW = (i, j) => { const s = rackG[i].userData.slots[j]; return V(s.x, s.y, s.z).applyMatrix4(rackG[i].matrixWorld); };
const doneTx = { rack: 'New rack installed', power: 'Power limit raised', cooler: 'Better cooling installed', racklv: 'All racks upgraded, +25% output', desk: 'New desk, coins sell for 15% more', robot: 'Technician robot is on duty', autosell: 'Auto-sell is on' };
Object.assign(ev, {
  no: () => { tone(160, .18, .06, 'square'); say('Not enough money', 1.2); }, full: () => say('Too many boxes, open some first', 1.6), handfull: () => say('Hands full, install those cards first', 1.6),
  buy: k => {
    tone(520, .1, .05); tone(780, .14, .05, 'triangle', .07);
    if (k.startsWith('card') || k === 'mystery') syncBoxes();
    else if (k === 'move') { closePC(); moveStage(); } else { furnish(); say(doneTx[k]); if (k === 'rack') noise(.25, .5, 400); if (k === 'robot' || k === 'racklv') chord([523, 659, 784, 1047]); } save();
  },
  open: b => { noise(.16, .5, 900); if (b.k !== 'mystery') return; const c = sim.CARD[b.t]; say((b.g ? 'Gold ' + c.n + ', 4x the output' : 'You got a ' + c.n), 2.4); chord(b.g ? [523, 659, 784, 1047, 1319, 1568] : b.t >= sim.best() ? [523, 659, 880] : [392, 330]); if (b._m) sparks(b._m.position.clone().setY(.5), b.g ? GOLD : TC[b.t], b.g ? 40 : 18); },
  install: (i, j, c) => { c._in = 1; tone(300 + c.t * 60 + S.racks[i].c.filter(Boolean).length * 45, .09, .07, 'square'); noise(.05, .4, 2400); tone(900 + c.t * 120, .25, .04, 'sine', .08); if (rackG[i]) sparks(slotW(i, j), c.g ? GOLD : TC[c.t], 7); kick = 1; },
  swap: (i, j, v) => pop('+' + fmt(v), .5 + R(.08), .42),
  robot: (i, j, c, b) => { c._in = 1; if (robo) { const f = front(L.racks[i], .95); robo.userData.to.set(f.x, 0, f.z); } if (b.n <= 0 && b._m) opening.push({ m: b._m, t: 0 }); syncBoxes(true); tone(700, .05, .02, 'square'); if (b.g) say('The robot installed a gold card'); },
  sell: v => { pop('+' + fmt(v), .5, .4); const n = clamp(3 + Math.log10(v + 1) * 4 | 0, 4, 24); if (!S.auto || S.price > 40) coinBurst(n); for (let i = 0; i < Math.min(8, n); i++) tone(880 * Math.pow(1.06, i * 2), .13, .04, 'sine', i * .045); save(); },
  power: on => { if (on) { noise(.12, .7, 300); tone(60, .7, .1, 'sawtooth', 0, 180); say('Power is back'); } else { noise(.3, .9, 500); tone(300, .9, .14, 'sawtooth', 0, 30); shakeV = calm ? 0 : .6; say('Breaker tripped. Reset it at the breaker box', 4); } },
  smoke: i => { say('Rack ' + (i + 1) + ' is smoking. Click it to cool it down', 3); tone(620, .16, .06, 'square'); tone(470, .2, .06, 'square', .18); }, cooled: (i, v) => { pop('+' + fmt(v), .5, .42); chord([659, 880], .05); },
  boom: () => { shakeV = calm ? 0 : 1; noise(.6, 1, 140); say('Overheated. You held the overclock too long', 2.6); }, moon: () => { say('Hash is rallying. Hold, then sell near the top', 4); chord([523, 659, 784, 1047, 1319], .08); }, crash: () => { say('Price crash. Hold your coins for now', 3); tone(420, .7, .09, 'sawtooth', 0, 110); },
  goal: (g, last) => { if (last) { say('$5 million earned. The empire is yours', 9); wonT = 7; chord([262, 330, 392, 523, 659, 784, 1047, 1319], .08); } else { say('Goal done, +' + fmt(g[2]), 2); chord([523, 659, 784]); } save(); },
});
let mov = 0, wall = null, padS = '';
function build() { L = HELayout[S.stage]; const o = world.stage(S.stage) || {}; wall = o.screen || null; if (wall) wall.material = scrM; furnish(); spawn(); }
function moveStage() { const go2 = () => { build(); $('fade').classList.remove('on'); mov = 0; say('Welcome to the ' + L.name.toLowerCase(), 3); chord([392, 523, 659, 784, 1047]); }; if (DEMO) return go2(); mov = 1; $('fade').classList.add('on'); tone(110, .8, .08, 'sine', 0, 330); setTimeout(go2, 650); }
function aimRack() { const c = S.hand[0]; if (!c) return; const v = sim.hashOf(c); let i = S.racks.findIndex(r => r.c.some(x => !x)); if (i < 0) i = S.racks.findIndex(r => r.c.some(x => sim.hashOf(x) < v)); if (i >= 0 && touch) P.look = V(L.racks[i].x, 1.2, L.racks[i].z); if (S.goal < 2) say('Now click the rack', 3); }
function act(o) {
  if (mov) return; P.path = P.goal = null;
  if (o.k === 'box') { const b = S.boxes[o.i], m = b && b._m; if (!b || !sim.open(o.i)) return; if (m) opening.push({ m, t: 0, keep: b.n > 0 }); syncBoxes(true); syncHand(); aimRack(); }
  else if (o.k === 'rack') { const r = S.racks[o.i]; if (r.smoke) { if (sprI < 0) { sprI = o.i; sprT = .75; noise(.7, .35, 5200); } } else if (S.hand.length) inst = { i: o.i, t: 0, n: 0 }; else say(r.c.some(x => !x) ? 'Order cards on the computer, then install them here' : 'This rack is full and mining', 1.4); }
  else if (o.k === 'pad') goPC('alat'); else if (o.k === 'desk') openPC(); else if (o.k === 'breaker') { if (sim.info().trip) sim.reset(); else say('Power is fine', 1); }
}
const label = o => { if (o.k === 'box') { const b = S.boxes[o.i]; return !b ? '' : b.k === 'mystery' ? 'Open mystery box' : 'Take ' + b.n + ' ' + sim.CARD[b.t].n + (b.n > 1 ? ' cards' : ' card'); } if (o.k === 'rack') { const r = S.racks[o.i]; return r.smoke ? 'Cool it down' : S.hand.length ? 'Install ' + S.hand.length + (S.hand.length > 1 ? ' cards' : ' card') : 'Rack ' + r.c.filter(Boolean).length + '/6'; } return o.k === 'pad' ? 'Order this rack on the computer' : o.k === 'desk' ? 'Use computer' : sim.info().trip ? 'Reset the breaker' : 'Breaker box'; };
function useHand(dt) {
  if (!inst) return; inst.t -= dt; if (inst.t > 0) return; inst.t = .13;
  if (sim.install(inst.i) >= 0) { inst.n++; syncHand(); if (!S.hand.length) { inst = null; save(); if (S.goal < 3) { say('You are mining. Use the computer to sell and shop', 3.5); } } return; }
  const top = Math.max(0, ...S.hand.map(sim.hashOf)); if (S.racks.some(r => r.c.some(c => !c || sim.hashOf(c) < top))) say('This rack is full, take the rest to another one', 1.8);
  else if (S.hand.length) { const v = S.hand.reduce((a, c) => a + sim.CARD[c.t].c * .4, 0); S.cash += v; S.hand.length = 0; syncHand(); say('Every rack is full, cards resold for ' + fmt(v), 2.4); } inst = null;
}

// ---------- input
const ray = new T3.Raycaster(), nd = new T3.Vector2(), pick = (x, y) => { nd.set(x, y); ray.setFromCamera(nd, cam); const h = ray.intersectObjects(hits, false)[0]; return h ? h.object.userData : null; };
const ndc = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; };
const touch = matchMedia('(pointer: coarse)').matches; let dn = null, mouse = null, soft = false, everLock = false, free = 0, lastM = null, hold = null, big = 0, lockT = 0; const locked = () => document.pointerLockElement === cv || soft;
let softSaid = 0; function lock() { if (!cv.requestPointerLock || matchMedia('(pointer: coarse)').matches) return; const bad = () => { if (!everLock) { soft = true; lastM = null; mode(); if (!softSaid) { softSaid = 1; say('This panel cannot lock the cursor. For the best controls, open the game in Chrome', 5); } } }; try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(bad); } catch (e) { bad(); } }
let keyT = 0; const mode = () => { const l = locked(); app.classList.toggle('playing', l); clearTimeout(keyT); $('keys').classList.remove('off'); if (l) keyT = setTimeout(() => $('keys').classList.add('off'), 14000);
  $('keys').innerHTML = (l ? '' : '<span class="go1">Click to play</span>') + [['WASD', 'walk'], ['Mouse', 'look around'], ['Click', 'use'], ['Esc', 'free the cursor']].map(k => '<b>' + k[0] + '</b><span>' + k[1] + '</span>').join(''); };
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === cv) { everLock = true; soft = false; lockT = performance.now(); } dn = hold = lastM = null; big = 0; mode(); });
const lookBy = (dx, dy, k = .0022, ky = k) => { P.yaw -= clamp(dx, -400, 400) * k; P.pitch = clamp(P.pitch - clamp(dy, -160, 160) * ky, -1.35, 1.35); if (Math.abs(dx) + Math.abs(dy) > 2) { P.look = null; free = .7; } };
const NEAR = 2.9, far = o => Math.hypot(o.at.x - P.x, o.at.z - P.z) > NEAR, useAim = () => { const o = pick(0, 0); if (!o) return; if (far(o)) return say('Too far away, walk closer', 1.4); P.look = null; act(o); };
const use = (x, y) => { const o = pick(x, y); if (o) return go(o); const d = ray.ray.direction; if (d.y > -.05) return; const t = -ray.ray.origin.y / d.y; P.goal = null; P.path = route(clamp(ray.ray.origin.x + d.x * t, -L.x, L.x), clamp(ray.ray.origin.z + d.z * t, -L.z, L.z)); };
cv.addEventListener('pointerdown', e => { audio(); if (pc) return; if (e.pointerType === 'mouse') { if (e.button === 2) return void ocGo(); if (e.button) return; app.focus({ preventScroll: true }); if (soft) { try { cv.setPointerCapture(e.pointerId); } catch (_) {} hold = { x: e.clientX, y: e.clientY, m: 0 }; return; } if (locked()) return useAim(); lock(); return; } app.focus({ preventScroll: true }); try { cv.setPointerCapture(e.pointerId); } catch (_) {} dn = { x: e.clientX, y: e.clientY, yaw: P.yaw, pitch: P.pitch, m: 0 }; });
cv.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('pointerup', e => { if (e.button === 2) sim.oc(false); });
cv.addEventListener('pointermove', e => { if (pc) return; if (e.pointerType === 'mouse' && locked()) { mouse = null; if (soft) { if (lastM) lookBy(e.clientX - lastM.x, e.clientY - lastM.y, 7.2 / Math.max(500, cv.clientWidth), .0045); lastM = { x: e.clientX, y: e.clientY }; if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 6) hold.m = 1; return; }
  const n = Math.hypot(e.movementX, e.movementY), jump = n > 180 && big < 50; big = n; if (!jump && performance.now() - lockT > 80) lookBy(e.movementX, e.movementY); return; } mouse = e.pointerType === 'mouse' ? ndc(e) : null; if (!dn) return; const dx = e.clientX - dn.x, dy = e.clientY - dn.y; if (Math.hypot(dx, dy) > 6) dn.m = 1; if (dn.m) { const k = 2.4 / Math.max(420, cv.clientHeight); P.yaw = dn.yaw + dx * k * 1.25; P.pitch = clamp(dn.pitch + dy * k, -1.25, 1.25); } });
cv.addEventListener('pointerup', e => {
  if (hold) { const h = hold; hold = null; if (!h.m) useAim(); return; } const c = dn && !dn.m; dn = null; if (!c) return; use(...ndc(e));
});
cv.addEventListener('pointercancel', () => dn = hold = lastM = null); cv.addEventListener('pointerleave', () => mouse = lastM = null);
function go(o) { if (reach(o)) { P.look = o.at; act(o); } else { P.path = route(o.st.x, o.st.z); P.goal = o; } }
app.tabIndex = 0; const MOVE = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if (MOVE.includes(k)) { keys[k] = 1; if (k.length > 1) e.preventDefault(); } if (pc) { if (k === 'escape') { e.preventDefault(); closePC(); lock(); } return; } if (k === 'escape' && soft) { soft = false; hold = lastM = null; mode(); } if (k === ' ' && document.activeElement !== oc) { e.preventDefault(); if (!e.repeat) ocGo(); } if (e.repeat) return; if (k === 'b') goPC(); if (k === 'e') useAim(); if (k === 'q') sim.sell(); audio(); });
addEventListener('keyup', e => { delete keys[e.key.toLowerCase()]; if (e.key === ' ') sim.oc(false); }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; sim.oc(false); });
const stick = { x: 0, y: 0 }, sEl = $('stick'), sOff = () => { stick.on = stick.x = stick.y = 0; sEl.firstChild.style.transform = ''; };
sEl.addEventListener('pointerdown', e => { audio(); sEl.setPointerCapture(e.pointerId); stick.on = 1; });
sEl.addEventListener('pointermove', e => { if (!stick.on) return; const r = sEl.getBoundingClientRect(); stick.x = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); stick.y = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1); sEl.firstChild.style.transform = `translate(${stick.x * 28}px,${stick.y * 28}px)`; });
sEl.addEventListener('pointerup', sOff); sEl.addEventListener('pointercancel', sOff);
const oc = $('oc'), ocGo = () => { if (pc) return; audio(); if (sim.oc(true)) tone(120, .5, .07, 'sawtooth', 0, 420); };
oc.addEventListener('pointerdown', e => { try { oc.setPointerCapture(e.pointerId); } catch (_) {} ocGo(); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture', 'keyup']) oc.addEventListener(k, () => sim.oc(false)); oc.addEventListener('contextmenu', e => e.preventDefault());
oc.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); ocGo(); } });
$('sell').onclick = () => { audio(); if (!sim.sell()) say('No coins yet', 1); };
$('pcb').onclick = () => { audio(); goPC(); }; mode();
$('snd').onclick = () => { audio(); muted = !muted; if (mas) mas.gain.value = muted ? 0 : .8; sndIc(); };
$('full').onclick = () => { const f = document.fullscreenElement ? document.body.classList.remove('full') : document.body.classList.toggle('full'); if (f && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen(); };
addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) document.body.classList.remove('full'); });
let rs = 0; $('rst').onclick = () => { if (Date.now() - rs > 3000) { rs = Date.now(); return say('Click again to erase your progress and start over', 2.8); } rs = 0; const n = HESim.create().S; for (const k in S) delete S[k]; Object.assign(S, n); for (const k in sim.st) sim.st[k] = 0; inst = null; build(); syncHand(); save(); intro(); };

// ---------- komputer: belanja lewat browser
const SITES = {
  kartu: { t: 'RigMart', u: 'rigmart.shop/cards', h: 'Mining cards', s: 'Delivered to your door when you close the computer', k: ['card1', 'card2', 'card3', 'card4', 'card5', 'mystery'] },
  alat: { t: 'VoltHub', u: 'volthub.shop/equipment', h: 'Equipment', s: 'Installed as soon as you pay', k: ['rack', 'cooler', 'power', 'robot', 'autosell', 'racklv', 'desk'] },
  koin: { t: 'HashMarket', u: 'hashmarket.trade/hash', k: [] },
  pindah: { t: 'BigSpace', u: 'bigspace.rent/move', h: '', s: '', k: ['move'] } };
const TX = { mystery: ['Mystery box', 'Random card, may be gold with 4x output'], rack: ['Rack', 'Holds 6 cards'], cooler: ['Cooling', 'Racks smoke less often'], power: ['Power panel', 'Load limit before the breaker trips'], robot: ['Technician robot', 'Unpacks and installs cards for you'], autosell: ['Auto-sell', 'Sells coins at $21 or more'], racklv: ['Rack upgrade', 'Every rack mines faster'], desk: ['Desk', 'Coins sell for more'] };
const lvl = (a, b) => a + ' → <strong>' + b + '</strong>', nx = (A, v) => A[Math.min(A.length - 1, A.indexOf(v) + 1)], pct = n => '+' + n + '%';
const BA = { rack: () => lvl(S.racks.length, S.racks.length + 1 + ' racks'), cooler: () => lvl('level ' + S.cool, S.cool + 1), power: () => lvl(sim.powCap(), nx(HESim.POW, sim.powCap()) + ' W'), robot: () => '', autosell: () => '', racklv: () => lvl(pct((S.rackLv - 1) * 25), pct(S.rackLv * 25) + ' output'), desk: () => lvl(pct((S.desk - 1) * 15), pct(S.desk * 15) + ' price') };
const pcEl = document.createElement('div'); pcEl.id = 'pc'; app.append(pcEl);
pcEl.innerHTML = '<div class="win"><div class="tabs">' + Object.entries(SITES).map(([k, s]) => `<button data-site="${k}">${s.t}</button>`).join('') + '<button class="x" aria-label="Close computer">Close</button></div><div class="nav"><span class="url"></span><span class="cash"></span></div><div class="page"></div><div class="toast" role="status"></div></div>';
const pq = s => pcEl.querySelector(s); let site = 'kartu', pc = 0, pcK = 0, toastT = 0, pcBtn = {}, pcC = null;
const toast = m => { pq('.toast').textContent = m; pq('.toast').classList.add('on'); toastT = 2.4; };

// foto produk dipotret dari model 3D yang sama
const shots = {}; let shotR = null;
function shotOf(k) {
  const lv = k === 'rack' ? S.rackLv : k === 'racklv' ? Math.min(3, S.rackLv + 1) : k === 'desk' ? Math.min(3, S.desk + 1) : k === 'cooler' ? clamp(S.cool + 1, S.stage ? 2 : 1, 4) : 0, id = k + lv; if (shots[id]) return shots[id];
  let g; if (k.startsWith('card')) { const p = models.cardParts(+k[4], false); g = new T3.Group(); g.add(new T3.Mesh(p.body.geometry, p.body.material), new T3.Mesh(p.led.geometry, new T3.MeshBasicMaterial({ color: TC[+k[4]] }))); p.pivots.forEach(v => { const f = new T3.Mesh(p.fan.geometry, p.fan.material); f.position.set(v.x, v.y, v.z); g.add(f); }); }
  else g = k === 'mystery' ? models.box('mystery') : k === 'rack' || k === 'racklv' ? models.rack(lv) : k === 'cooler' ? models.cooler(lv) : k === 'power' ? models.breaker() : k === 'robot' ? models.robot() : k === 'desk' ? models.desk(lv) : models.coin();
  const W = 288, H = 200; if (!shotR) { shotR = { rt: new T3.WebGLRenderTarget(W, H, { samples: 4 }), s: new T3.Scene(), c: new T3.PerspectiveCamera(28, W / H, .01, 50) }; const l = new T3.DirectionalLight('#fff', 3); l.position.set(2, 3, 4); shotR.s.add(l, new T3.HemisphereLight('#ffffff', '#8a90a0', 2.4)); }
  const { rt, s, c } = shotR; s.add(g); g.updateMatrixWorld(true); const b = new T3.Box3().setFromObject(g), m = b.getCenter(V(0, 0, 0)), r = b.getSize(V(0, 0, 0)).length() / 2; c.position.copy(m).add(V(.55, .32, 1).normalize().multiplyScalar(r / Math.sin(.245) * .92)); c.lookAt(m);
  const px = new Uint8Array(W * H * 4), pa = ren.getClearAlpha(); ren.setClearAlpha(0); ren.setRenderTarget(rt); ren.clear(); ren.render(s, c); ren.readRenderTargetPixels(rt, 0, 0, W, H, px); ren.setRenderTarget(null); ren.setClearAlpha(pa); s.remove(g);
  const cn = document.createElement('canvas'); cn.width = W; cn.height = H; const q = cn.getContext('2d'), im = q.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = ((H - 1 - y) * W + x) * 4, o = (y * W + x) * 4, al = px[a + 3]; for (let i = 0; i < 3; i++) im.data[o + i] = 255 * Math.pow(px[a + i] / Math.max(1, al), 1 / 2.2); im.data[o + 3] = al; } q.putImageData(im, 0, 0); return shots[id] = cn.toDataURL();
}
const plan = (l, all) => { const m = .3, W = all.x * 2 + m * 2, H = all.z * 2 + m * 2, box = (o, w, d, f) => `<rect x="${-w / 2}" y="${-d / 2}" width="${w}" height="${d}" fill="${f}" transform="translate(${o.x} ${o.z}) rotate(${-(o.ry || 0) * 57.2958})"/>`;
  return `<svg viewBox="${-l.x - m} ${l.z + m - H} ${W} ${H}" preserveAspectRatio="xMinYMax meet" role="img" aria-label="Floor plan: ${l.name}"><rect x="${-l.x}" y="${-l.z}" width="${l.x * 2}" height="${l.z * 2}" fill="#fff" stroke="#1d2023" stroke-width="${W * .008}"/><rect x="${l.door.x - l.door.w / 2}" y="${l.z - W * .008}" width="${l.door.w}" height="${W * .016}" fill="#f4f2ec"/>${l.racks.map(o => box(o, 1.4, .6, '#2c6a48')).join('')}${box(l.desk, 1.5, .7, '#c9a56a')}</svg>`; };
const later = k => k === 'racklv' ? 'Needs 3 racks' : k === 'robot' || sim.CARD[+k[4]].st === 1 ? 'Unlocks in the garage' : 'Unlocks in the data hall';
function shop() {
  const s = SITES[site], pg = pq('.page'); pcBtn = {}; pcC = null; pcEl.dataset.on = site; pq('.url').textContent = s.u; pcEl.querySelectorAll('[data-site]').forEach(b => b.classList.toggle('on', b.dataset.site === site)); pg.scrollTop = 0;
  if (site === 'koin') { pg.innerHTML = '<div class="trade"><div class="l"><div class="hp"><span class="big"></span><span>per Hash coin</span></div><div class="cv"><canvas></canvas></div></div><div class="side"><dl><div><dt>Your coins</dt><dd class="own"></dd></div><div><dt>Mining income</dt><dd class="rt"></dd></div></dl><div class="tip"></div><button class="go"></button></div></div>'; pcC = pg.querySelector('canvas'); pg.querySelector('.go').onclick = () => { if (!sim.sell()) toast('No coins yet'); shopUp(); }; return shopUp(); }
  if (site === 'pindah') { const a = HELayout[S.stage], b = HELayout[S.stage + 1], cap = l => `<figcaption><b>${l.name}</b>${l.racks.length} rack spaces, ${Math.round(l.x * l.z * 4)} m²</figcaption>`;
    pg.innerHTML = '<div class="in"><div class="hd"><h2>' + (b ? 'Move to the ' + b.name.toLowerCase() : 'This is the biggest place there is') + '</h2></div>' + (b ? `<div class="plans"><figure>${plan(a, b)}${cap(a)}</figure><figure>${plan(b, b)}${cap(b)}</figure></div><div class="deal"><span class="pr num"></span><span class="d">All your racks and cards come with you.</span><button class="go"></button></div>` : `<div class="plans"><figure>${plan(a, a)}${cap(a)}</figure></div>`) + '</div>';
    if (b) { const one = pg.querySelector('.go'); one.onclick = () => order('move', 1); pcBtn.move = { one, pr: pg.querySelector('.pr') }; } return shopUp(); }
  const K = site === 'kartu'; pg.innerHTML = `<div class="band"><div class="in hd"><h2>${s.h}</h2><p class="sub">${s.s}</p></div></div><div class="in list">${K ? '<div class="item th"><span></span><span>Card</span><span>Output</span><span>Power</span><span>Price</span><span></span></div>' : ''}</div>`; const gr = pg.querySelector('.list');
  s.k.forEach(k => {
    const c = k.startsWith('card') && sim.CARD[+k[4]], e = document.createElement('div'); e.className = 'item';
    e.innerHTML = `<img alt="" src="${shotOf(k)}"><div><b>${c ? c.n : TX[k][0]}</b><span class="d"></span></div>` + (K ? `<span class="num sp">${c ? c.h + 'x' : ''}</span><span class="num sp">${c ? c.w + ' W' : ''}</span>` : '<span class="ba num"></span>') + `<span class="pr num"></span><div class="buy">${c ? '<button class="go six">Buy 6</button>' : ''}<button class="go one">Buy</button></div>`;
    const six = e.querySelector('.six'), one = e.querySelector('.one'); one.onclick = () => order(k, 1); if (six) six.onclick = () => order(k, 6); gr.append(e); pcBtn[k] = { e, one, six, c, d: e.querySelector('.d'), pr: e.querySelector('.pr'), ba: e.querySelector('.ba') };
  }); shopUp();
}
function order(k, n) {
  audio(); let c = 0; while (c < n && sim.buy(k)) c++; if (!c || k === 'move') return; const box = k.startsWith('card') || k === 'mystery';
  toast(box ? (c > 1 ? c + ' cards' : 'Order') + ' placed. Close the computer to receive it' : doneTx[k]); if (box) shopUp(); else { const y = pq('.page').scrollTop; shop(); pq('.page').scrollTop = y; }
}
function shopUp() {
  if (!pc) return; txt(pq('.cash'), fmt(S.cash));
  if (site === 'koin') { tradeChart(pcC); const q = s => pq('.page ' + s), i = sim.info(); txt(q('.big'), fmt(S.price)); q('.big').style.color = S.price >= 20 ? '#5cc998' : '#f0806c'; txt(q('.own'), S.coins.toFixed(1)); txt(q('.rt'), i.trip ? 'No power' : fmt(sim.rate()) + '/s');
    txt(q('.tip'), S.price > 60 ? 'The price is very high. Sell now.' : i.ev === 'moon' ? 'The price is climbing. Hold for now.' : i.ev === 'crash' ? 'The price just crashed. Wait for it to recover.' : S.price >= 20 ? 'Above the usual price of $20.' : 'Below the usual price of $20.'); txt(q('.go'), S.coins > 0 ? 'Sell all for ' + fmt(S.coins * S.price * sim.bonus()) : 'No coins yet'); q('.go').disabled = !(S.coins > 0); return; }
  for (const k in pcBtn) { const { e, one, six, c, d, pr, ba } = pcBtn[k], p = sim.cost(k), lock = sim.locked(k), max = p === null, poor = S.cash < p; if (e) e.classList.toggle('lock', !!lock);
    if (d) { const own = c ? S.racks.reduce((a, r) => a + r.c.filter(x => x && x.t === +k[4]).length, 0) : 0; txt(d, lock ? later(k) : c ? (own ? own + ' installed' : 'None yet') : k === 'rack' && max ? 'No space left, move to a bigger place' : TX[k][1]); }
    if (ba) { const h = max || lock ? '' : BA[k](); if (ba._h !== h) ba.innerHTML = ba._h = h; }
    txt(pr, max ? '' : fmt(p)); txt(one, max ? (k === 'autosell' || k === 'robot' ? 'Active' : k === 'rack' ? 'Full' : 'Maxed out') : lock ? 'Locked' : poor ? fmt(Math.ceil(p - S.cash)) + ' short' : k === 'move' ? 'Move now' : 'Buy'); one.disabled = max || lock || poor; if (six) { six.disabled = lock || S.cash < p * 6; six.style.display = six.disabled ? 'none' : ''; } }
}
pcEl.querySelectorAll('[data-site]').forEach(b => b.onclick = () => { site = b.dataset.site; tone(700, .05, .03); shop(); }); pq('.x').onclick = () => { closePC(); lock(); };
const from = { p: V(0, 0, 0), q: new T3.Quaternion() }, to = { p: V(0, 0, 0), q: new T3.Quaternion() };
function openPC(s) { if (pc || mov) return; if (s) site = s; pc = 1; P.path = P.goal = P.look = null; sim.oc(false); if (document.pointerLockElement) document.exitPointerLock(); soft = false; tone(520, .08, .04); tone(780, .12, .04, 'triangle', .08);
  const sm = desk.userData.screen, n = V(0, 0, 0), q = new T3.Quaternion(); sm.updateWorldMatrix(true, false); sm.getWorldPosition(n); sm.getWorldQuaternion(q); const pr2 = sm.geometry.parameters || {}, h = pr2.height || .4, w = pr2.width || .7, tn = Math.tan(cam.fov * Math.PI / 360), d = Math.max(h / 2 / tn, w / 2 / tn / cam.aspect) * 1.04; to.p.copy(n).add(V(0, 0, 1).applyQuaternion(q).multiplyScalar(d)); to.q.copy(q); }
function closePC() { if (!pc) return; pc = 0; pcEl.classList.remove('on'); ship = .7; app.focus({ preventScroll: true }); tone(500, .08, .03); }
const goPC = s => openPC(s);
let ship = 0;
function pcStep(dt) {
  if (toastT > 0 && (toastT -= dt) <= 0) pq('.toast').classList.remove('on');
  pcK = clamp(pcK + (pc ? dt : -dt) * 2.6, 0, 1); if (pc === 1 && pcK >= 1) { pc = 2; shop(); pcEl.classList.add('on'); }
  if (!pc && S.boxes.some(b => b._hold) && (ship -= dt) <= 0) { S.boxes.forEach(b => b._hold = 0); syncBoxes(true); say('Your delivery is by the door', 2.6); if (touch) P.look = V(L.delivery.x, .3, L.delivery.z); tone(988, .5, .08, 'sine'); tone(784, .7, .08, 'sine', .28); setTimeout(() => { noise(.18, .5, 180); tone(80, .16, .12, 'sine'); }, 420); }
}

// ---------- HUD
let scrT = 0, shown = S.cash, hudT = 0; const txt = (e, s) => { if (e._t !== s) { e._t = s; e.textContent = s; } }, gT = document.querySelector('#goal .t'), gR = document.querySelector('#goal .r');
function meter(id, v, s) { const m = $(id); m.querySelector('i').style.width = clamp(v, 0, 1) * 100 + '%'; txt(m.querySelector('.v'), s); m.classList.toggle('warn', v > .8 && v <= 1); m.classList.toggle('bad', v > 1); }
function hud(dt) {
  shown += (S.cash - shown) * Math.min(1, dt * 9); if (Math.abs(S.cash - shown) < .5) shown = S.cash; txt($('cash'), fmt(shown)); if ((hudT -= dt) > 0) return; hudT = .12;
  const i = sim.info(), g = sim.GOALS[S.goal]; txt($('rate'), i.trip ? 'No power' : fmt(sim.rate()) + '/s'); txt($('coins'), (S.coins < 100 ? S.coins.toFixed(1) : num(Math.floor(S.coins))) + ' coins'); txt($('price'), fmt(S.price) + '/coin'); $('price').className = S.price >= 20 ? 'up' : 'down';
  txt($('sell'), 'Sell ' + fmt(S.coins * S.price * sim.bonus())); txt(gT, g ? g[0] : 'All goals done'); txt(gR, g && g[2] ? '+' + fmt(g[2]) : '');
  meter('mPow', sim.load() / sim.powCap(), Math.round(sim.load()) + '/' + sim.powCap() + ' W'); meter('mHeat', i.temp / .95, Math.round(24 + i.temp * 40) + '°C'); oc.style.setProperty('--p', i.oc.toFixed(3)); oc.classList.toggle('on', i.ocOn); oc.classList.toggle('lock', i.ocLock > 0);
  shopUp(); chart($('chart')); if ((scrT -= .12) < 0) { scrT = .6; chart(sc2, 1); stx.needsUpdate = true; }
  if (pad) { const p = sim.cost('rack'), ok = S.cash >= p, s = p + '' + ok; if (s !== padS) { padS = s; const c = padC.getContext('2d'); c.clearRect(0, 0, 256, 128); c.textAlign = 'center'; c.fillStyle = ok ? '#ffc93c' : '#aeb9bf'; c.font = '800 34px system-ui'; c.fillText('New rack', 128, 48); c.font = '800 46px system-ui'; c.fillText(fmt(p), 128, 98); padT.needsUpdate = true; } }
}

// ---------- langkah
let time = 0, pw = 1, ht = 0, mn = 0, smT = 0; const hueC = new T3.Color();
function turn(f, k, pitch) { const a = Math.atan2(-(f.x - P.x), -(f.z - P.z)), d = Math.atan2(Math.sin(a - P.yaw), Math.cos(a - P.yaw)); P.yaw += d * Math.min(1, k); const pt = pitch ? Math.atan2((f.y ?? 1.5) - 1.6, Math.max(.6, Math.hypot(f.x - P.x, f.z - P.z))) : -.05; P.pitch += (pt - P.pitch) * Math.min(1, k); return Math.abs(d) + Math.abs(pt - P.pitch); }
function walk(dt) { if (pc) { P.vx = P.vz = 0; return 0; } if (free > 0) free -= dt;
  const fx = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + stick.x, fz = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0) + stick.y; if (keys.arrowleft) P.yaw += dt * 1.9; if (keys.arrowright) P.yaw -= dt * 1.9; let sx = 0, sz = 0;
  if (Math.hypot(fx, fz) > .1) { P.path = P.goal = null; const m = Math.max(1, Math.hypot(fx, fz)) / 3.1, c = Math.cos(P.yaw), s = Math.sin(P.yaw); sx = (fx * c + fz * s) / m; sz = (-fx * s + fz * c) / m; }
  else if (P.path) {
    const q = P.path[0], g = P.goal;
    if (!q || (g && Math.hypot(g.st.x - P.x, g.st.z - P.z) < .6)) { P.path = P.goal = null; if (g && reach(g)) { P.look = g.at; act(g); } }
    else { const dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz); if (d < .16) P.path.shift(); else { sx = dx / d * 3.6; sz = dz / d * 3.6; if (!dn && free <= 0) { const n = !!g && P.path.length < 9; turn(n ? g.at : P.path[Math.min(5, P.path.length - 1)], dt * 4.5, n); } } }
  }
  if (P.look && !dn) { if (turn(P.look, dt * 7, true) < .02) P.look = null; } else if (dn && dn.m) P.look = null;
  P.vx += (sx - P.vx) * Math.min(1, dt * 12); P.vz += (sz - P.vz) * Math.min(1, dt * 12); const nx = P.x + P.vx * dt, nz = P.z + P.vz * dt; if (!solid(nx, P.z)) P.x = nx; if (!solid(P.x, nz)) P.z = nz;
  const v = Math.hypot(P.vx, P.vz), b = P.bob; P.bob += v * dt * 2.9; if (v > 1 && Math.floor(b / Math.PI) !== Math.floor(P.bob / Math.PI)) noise(.05, .07, 260); return v;
}
function step(dt) {
  time += dt; sim.step(dt); pcStep(dt); useHand(dt); const i = sim.info(), v = walk(dt);
  S.boxes.forEach(b => { if (!b._m || b._hold) return; const m = b._m; b._v = (b._v || 0) - 13 * dt; m.position.y += b._v * dt; if (m.position.y < b._p.y) { m.position.y = b._p.y; if (b._v < -1.6) { b._v *= -.28; puff(b._p.x, .05, b._p.z, R(.3), .15, R(.3), '#cbb89a', .35, .7, .3); } else b._v = 0; } m.position.x += (b._p.x - m.position.x) * dt * 8; m.position.z += (b._p.z - m.position.z) * dt * 8; });
  for (let k = opening.length; k--;) { const o = opening[k]; o.t += dt * 2.6; const l = o.m.getObjectByName('flapL'), r = o.m.getObjectByName('flapR'), a = o.keep ? Math.sin(Math.min(1, o.t) * Math.PI) : Math.min(1, o.t); if (l) l.rotation.z = a * 2.2; if (r) r.rotation.z = -a * 2.2; if (!o.keep && o.t > 1) o.m.scale.setScalar(Math.max(.01, 1 - (o.t - 1) * 1.6)); if (o.t > (o.keep ? 1 : 1.6)) { if (!o.keep) props.remove(o.m); opening.splice(k, 1); } }
  if (sprI >= 0) { sprT -= dt; const w = V(R(.5), 1.1 + R(.5), .35).applyMatrix4(rackG[sprI].matrixWorld), s = (sprayG.userData.nozzle ? sprayG.userData.nozzle.clone() : V(.2, -.2, -.6)).applyMatrix4(cam.matrixWorld); puff(s.x, s.y, s.z, (w.x - s.x) * 2.4, (w.y - s.y) * 2.4, (w.z - s.z) * 2.4, '#dff8ff', .22, .42, .55); if (sprT <= 0) { sim.spray(sprI); for (let q = 0; q < 14; q++) puff(w.x + R(.5), w.y + R(.5), w.z, R(.4), .3, R(.4), '#e8fbff', .5, .8, .4); sprI = -1; } }
  if ((smT -= dt) < 0) { smT = .13; S.racks.forEach((r, k) => { if (r.smoke && rackG[k]) { const w = V(R(.5), 1.5 + R(.4), .15).applyMatrix4(rackG[k].matrixWorld); puff(w.x, w.y, w.z, R(.12), .55, R(.12), '#5b6066', .55, 1.7, .5); if (Math.random() < .25) sparks(w, '#ff9a3c', 3); } }); if (wonT > 0) { wonT -= .13; coinBurst(3); } }
  for (const p of puffs) if (p.l > 0) { p.l -= dt; const u = p.l / p.d; p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt; p.vy -= p.g * dt; p.s.scale.setScalar(p.r * (p.g ? 1 : 1.7 - u)); p.s.material.opacity = Math.max(0, p.o * Math.min(1, u * 1.6)); if (p.l <= 0) p.s.visible = false; }
  for (const c of coins) if (c.l > 0) { c.l -= dt; c.vy -= 7.5 * dt; const m = c.m; m.position.x += c.vx * dt; m.position.y += c.vy * dt; m.position.z += c.vz * dt; if (m.position.y < .08) { m.position.y = .08; c.vy *= -.5; } m.rotation.y += c.w * dt; m.rotation.x += c.w * .6 * dt; if (c.l <= 0) m.visible = false; }
  if (robo) { const to = robo.userData.to, dx = to.x - robo.position.x, dz = to.z - robo.position.z, d = Math.hypot(dx, dz); if (d > .05) { const m = Math.min(d, dt * 3.4) / d, a = Math.atan2(dx, dz) - robo.rotation.y; robo.position.x += dx * m; robo.position.z += dz * m; robo.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 8); } else if (!S.boxes.length) to.set(L.delivery.x + .9, 0, L.delivery.z - .3); for (const n of ['armL', 'armR']) { const o = robo.getObjectByName(n); if (o) o.rotation.x = S.boxes.length ? -.9 + Math.sin(time * 9 + (n === 'armL' ? 0 : 2)) * .5 : Math.sin(time * 1.5) * .08; } }
  if (cool) cool.traverse(o => { if (o.name === 'spin') o.rotation.z += dt * (i.trip ? 0 : 11); });
  if (brk) { const lv = brk.getObjectByName('lever'), lp = brk.getObjectByName('lamp'); if (lv) lv.rotation.x += ((i.trip ? 1.9 : 0) - lv.rotation.x) * Math.min(1, dt * 14); if (lp && lp.material.emissive) { lp.material.emissive.set(i.trip ? '#ff3322' : '#43d9a3'); lp.material.emissiveIntensity = i.trip ? 2 + Math.sin(time * 8) * 1.5 : 1.4; } }
  if (pad) pad.children[0].material.opacity = .4 + Math.sin(time * 3) * .2;
  let hs = 0; hueC.setRGB(0, 0, 0); S.racks.forEach(r => r.c.forEach(c => { if (c) { cc.set(c.g ? GOLD : TC[c.t]); hueC.r += cc.r; hueC.g += cc.g; hueC.b += cc.b; hs++; } })); if (hs) hueC.multiplyScalar(1 / hs); else hueC.set('#38bdf8');
  pw += ((i.trip ? 0 : 1) - pw) * Math.min(1, dt * (i.trip ? 14 : 5)); ht += (clamp((i.temp - .5) * 1.6 + i.oc * .5, 0, 1) - ht) * Math.min(1, dt * 2); mn += ((i.ev === 'moon' ? 1 : 0) - mn) * Math.min(1, dt * 1.6);
  world.update(time, dt, { power: pw, heat: ht, moon: mn, hue: '#' + hueC.getHexString(), load: clamp(hs / (sim.slots() * 6) * .8 + (hs ? .2 : 0), 0, 1) * (i.trip ? .12 : i.ocOn ? 1 : .85) });
  shakeV *= Math.exp(-dt * 5); if (i.ocOn && !calm) shakeV = Math.max(shakeV, i.oc * .14); if (hg) { hg.gain.value = i.trip ? 0 : Math.min(.05, .006 + hs * .0007) * (i.ocOn ? 1.8 : 1); hum.frequency.value = i.ocOn ? 58 + i.oc * 60 : 58; }
  if (msgT > 0 && (msgT -= dt) <= 0) $('msg').classList.remove('show');
  for (let k = pops.length; k--;) { const p = pops[k]; p.l -= dt * .8; if (p.l <= 0) { p.e.remove(); pops.splice(k, 1); continue; } p.y -= dt * .09; p.e.style.left = p.x * 100 + '%'; p.e.style.top = p.y * 100 + '%'; p.e.style.opacity = Math.min(1, p.l * 2.5); }
  kick *= Math.exp(-dt * 11); if (held) { held.position.y += (.03 + Math.abs(Math.sin(P.bob)) * .012 * Math.min(1, v) - held.position.y) * Math.min(1, dt * 9); held.position.z = -.16 - kick * .16; held.position.x = Math.sin(P.bob) * .008 * Math.min(1, v); held.visible = sprI < 0; } sprayG.visible = sprI >= 0; hud(dt);
}
function draw(dt) {
  cam.position.set(P.x + R(shakeV * .03), 1.6 + Math.abs(Math.sin(P.bob)) * .035 * Math.min(1, Math.hypot(P.vx, P.vz)) + R(shakeV * .03), P.z); cam.rotation.set(P.pitch, P.yaw, R(shakeV * .012)); if (pcK > 0) { if (pc === 2 && !window.HE_STILL) return; const k = pcK * pcK * (3 - 2 * pcK); cam.position.lerp(to.p, k); cam.quaternion.slerp(to.q, k); if (held) held.visible = pcK < .15; } cam.updateMatrixWorld(); drawCards(time, dt);
  const o = pick(...(mouse && !dn ? mouse : [0, 0])), h = o ? label(o) + (!touch && far(o) && (o.k !== 'rack' || S.hand.length || S.racks[o.i].smoke) ? ' (walk closer)' : '') : S.hand.length ? S.hand.length + (S.hand.length > 1 ? ' cards' : ' card') + ' in hand, click a rack' : ''; txt($('hint'), h); $('hint').classList.toggle('show', !!h && !pc); $('cross').classList.toggle('hot', !!o); cv.style.cursor = o ? 'pointer' : 'grab'; ren.render(sc, cam);
}
build(); syncHand(); if (!DEMO) setInterval(save, 4000); const intro = () => { P.x = .6; P.z = -.3; P.yaw = 2.27; P.pitch = -.3; say(touch ? 'Tap the box' : 'Walk to the box and click it', 6); }; if (!saved) intro();
if (DEMO) { try { DEMO({ sc, props, rackG, openPC, closePC, goPC, order, shop, pcEl, sim, S, P, act, go, step, draw, build, furnish, syncBoxes, syncHand, hits, pools, models, ren, label, reach, $ }); } catch (e) { console.log('DEMO GAGAL ' + e.stack); } }
step(.016); draw(.016); console.log('draw calls', ren.info.render.calls, 'segitiga', ren.info.render.triangles);
let last = performance.now(), ema = 16, seen = 0, cool2 = 0, good = 0, fpsT = 0; const fpsEl = $('fps'), rate = [];
addEventListener('keydown', e => { if (e.key === 'F3') { e.preventDefault(); fpsEl.style.display = fpsEl.style.display === 'block' ? 'none' : 'block'; } });
if (!window.HE_STILL) requestAnimationFrame(function f(n) {
  if (n - last < 12.5 && !window.HE_NOADAPT) return void requestAnimationFrame(f); // batas 60 fps
  const raw = Math.max(0, (n - last) / 1000), dt = Math.min(.05, raw); last = n; seen++; if (raw < .25) ema += (raw * 1000 - ema) * .06;
  if (!window.HE_NOADAPT && seen > 90 && !pc && raw < .25 && (cool2 -= raw) < 0) { if (ema > 20.5 && scale > .5) { scale = Math.max(.5, scale * (ema > 30 ? .75 : .88)); fit(); cool2 = 1.2; good = 0; seen = 60; } else if (ema < 18.7 && scale < 1 && (good += raw) > 12) { scale = Math.min(1, scale * 1.08); fit(); cool2 = 1.5; good = -20; } }
  if ((fpsT -= raw) < 0) { fpsT = .5; if (fpsEl.style.display === 'block') fpsEl.textContent = Math.round(1000 / ema) + ' fps, ketajaman ' + Math.round(scale * 100) + '%'; }
  step(dt); draw(dt); requestAnimationFrame(f);
});
{ const gl = ren.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), nm = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; if (!DEMO && /swiftshader|llvmpipe|basic render|software/i.test(nm)) { scale = .5; fit(); setTimeout(() => say('Hardware acceleration is off in this browser. Turn it on for smooth play', 7), 6500); } }
})();
