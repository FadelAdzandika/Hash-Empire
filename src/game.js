(() => {
const $ = i => document.getElementById(i), T3 = THREE, V = (x, y, z) => new T3.Vector3(x, y, z), R = (a = 1) => (Math.random() - .5) * 2 * a, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DEMO = window.HE_DEMO || null, KEY = 'hash-empire-1', TC = [0, '#8fd16a', '#38bdf8', '#ff7a2f', '#e858c8', '#7df9ff'], GOLD = '#ffd24a', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const num = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }), fmt = n => { const a = Math.abs(n); return '$' + (a >= 1e6 ? HESim.short(n) : a >= 1e5 ? num(Math.floor(n / 1e3)) + 'K' : a < 10 && a % 1 ? n.toFixed(1) : num(Math.floor(n))); };
const prc = n => n < 100 ? '$' + n.toFixed(2) : fmt(n), sgn = n => (n < 0 ? '-' : n > 0 ? '+' : '') + fmt(Math.abs(n)); // coin prices keep their cents, income keeps its sign

// ---------- DOM
const fing = matchMedia('(pointer: coarse)').matches;
const app = $('app');
const line = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>', met = (id, n) => `<div class="m" id="${id}"><span class="n">${n}</span><span class="v"></span><span class="bar"><i></i></span></div>`;
if (window.top === window) document.body.classList.add('solo');
app.insertAdjacentHTML('beforeend', `<div id="rank"><span class="d"></span><span class="ck"></span><b></b><span class="n"></span></div>
<div id="sys"><button id="snd" title="Sound" aria-label="Sound"></button><button id="full" title="Full screen" aria-label="Full screen"></button><button id="gear" title="Settings" aria-label="Settings"></button></div>
<div id="wallet"><div id="pick" role="menu"></div><div class="money"><span id="cash"></span><span id="rate"></span></div><div class="plate"><div class="sale"><button id="coins" aria-label="Choose a coin"></button><span id="price"></span><button id="sell" data-key="Q">Sell</button></div>
<div id="meters">${met('mPow', 'Power')}${met('mHeat', 'Heat')}</div></div></div>
<div id="goal"><span class="c"></span><span class="t"></span><span class="r"></span><span class="h"></span><i class="pg"></i></div>
<div id="van">${line('M2 6h12v10H2zM14 9h4.5L22 12.5V16h-8M6 16a2 2 0 1 0 4 0a2 2 0 1 0-4 0M16 16a2 2 0 1 0 4 0a2 2 0 1 0-4 0')}<span></span><i></i></div>
<div id="cross"></div><div id="hint"></div><div id="msg" role="status"></div>
<div id="keys"></div><div id="fps"></div><div id="stick"><i></i></div>
<div id="acts"><button id="oc" data-key="Hold Space" aria-label="Hold to overclock">Overclock<i></i></button><button id="pcb" data-key="B">Computer<i class="dot"></i></button></div><div id="fade"></div><div id="dlg" role="dialog"></div><div id="turn"><i></i><b>Turn your phone sideways</b><span>Hash Empire plays in landscape. If nothing happens, turn off rotation lock.</span></div>`);
// HP: sentuhan pertama membuka layar penuh dan mengunci arah mendatar; iPhone tidak mendukungnya, jadi layar #turn yang muncul
const upright = matchMedia('(pointer: coarse) and (orientation: portrait)');
let fsOff = false; if (fing) app.addEventListener('click', ev => { if (ev.target.closest('#full')) { fsOff = !!document.fullscreenElement; if (fsOff) return; } if (fsOff) return; const o = screen.orientation, e = document.documentElement; if (!o || !o.lock || !e.requestFullscreen || (document.fullscreenElement && !upright.matches)) return; (document.fullscreenElement ? Promise.resolve() : e.requestFullscreen()).then(() => o.lock('landscape')).catch(() => {}); });
const SPK = 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z', sndIc = () => { $('snd').innerHTML = line(SPK + (muted ? 'M16 9.5l5 5M21 9.5l-5 5' : 'M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11')); };
$('full').innerHTML = line('M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'); $('gear').innerHTML = line('M4 7h9M19 7h1M4 17h1M11 17h9M13 7a3 3 0 1 0 6 0a3 3 0 1 0-6 0M5 17a3 3 0 1 0 6 0a3 3 0 1 0-6 0');
const tapTx = m => fing ? m.replace(/press Q/g, 'tap Sell').replace(/Press C/g, 'Tap the coin name').replace(/\bclick\b/g, 'tap').replace(/\bClick\b/g, 'Tap') : m;
let msgT = 0; const say = (m, t = 2.2) => { m = tapTx(m); if (pc) toast(m); $('msg').textContent = m; $('msg').classList.add('show'); msgT = t; };
const left = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const pops = [], pop = (m, x = .5, y = .45) => { if (pops.length > 7) pops.shift().e.remove(); const e = document.createElement('div'); e.className = 'pop'; e.textContent = m; app.append(e); pops.push({ e, x, y, l: 1 }); };

// ---------- pengaturan dan jendela kecil
const SK = 'hash-empire-set', set = Object.assign({ look: 1, vol: 1, pic: 'auto', inv: false }, (() => { try { return JSON.parse(localStorage.getItem(SK)); } catch (e) { return null; } })()), setSave = () => { if (!DEMO) try { localStorage.setItem(SK, JSON.stringify(set)); } catch (e) {} };
const dlg = $('dlg'); let dlgEnd = null; const dlgOpen = () => dlg.classList.contains('on'), dlgOff = () => { dlg.classList.remove('on'); dlg.innerHTML = ''; const f = dlgEnd; dlgEnd = null; if (f) f(); app.focus({ preventScroll: true }); }, dlgOn = (html, end) => { if (document.pointerLockElement) document.exitPointerLock(); dlg.innerHTML = '<div class="box">' + html + '</div>'; dlgEnd = end; dlg.classList.add('on'); const b = dlg.querySelector('.ok'); b.onclick = dlgOff; b.focus({ preventScroll: true }); return x => dlg.querySelector(x); };
dlg.addEventListener('pointerdown', e => { if (e.target === dlg) dlgOff(); });

// ---------- suara
let AC, SN = null, muted = false; sndIc();
const audio = () => {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  if (DEMO) return;
  try { AC = new AudioContext(); SN = HESound.create(AC); SN.room(S.stage); SN.volume(set.vol); if (muted) SN.mute(true); } catch (e) { AC = null; SN = null; }
};
const sfx = new Proxy({}, { get: (_, k) => (...a) => { if (SN) SN[k](...a); } });

// ---------- dasar 3D
const ren = new T3.WebGLRenderer({ antialias: !window.HE_NOAA, preserveDrawingBuffer: !!window.HE_STILL, powerPreference: 'high-performance' });
const LITE = window.HE_LITE ?? true; let pr = 1, scale = 1; const setPr = () => { const w = app.clientWidth || 800, h = app.clientHeight || 500; pr = Math.min(devicePixelRatio, 1.5, Math.sqrt(1.6e6 / (w * h))) * scale; ren.setPixelRatio(pr); }; ren.shadowMap.enabled = true; ren.shadowMap.type = T3.PCFSoftShadowMap; ren.toneMapping = T3.ACESFilmicToneMapping; ren.toneMappingExposure = 1.1; app.prepend(ren.domElement);
const cv = ren.domElement, sc = new T3.Scene(), cam = new T3.PerspectiveCamera(70, 1.6, .05, 200); cam.rotation.order = 'YXZ'; sc.add(cam);
const fit = () => { const w = app.clientWidth, h = app.clientHeight; if (!w || !h) return; setPr(); ren.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 82 : 70; cam.updateProjectionMatrix(); };
new ResizeObserver(fit).observe(app); fit();
// bahan lebih ringan: Lambert menggantikan PBR untuk ruangan dan perangkat
class Lite extends T3.MeshLambertMaterial { constructor(o = {}) { const q = { ...o }; for (const k of ['roughness', 'metalness', 'roughnessMap', 'metalnessMap', 'envMapIntensity', 'clearcoat', 'clearcoatRoughness', 'transmission', 'thickness', 'ior', 'reflectivity', 'sheen']) delete q[k]; super(q); this.roughness = o.roughness ?? 1; this.metalness = o.metalness ?? 0; if (this.metalness > .3) this.color.multiplyScalar(1 - this.metalness * .25); } }
const TL = LITE ? { ...T3, MeshStandardMaterial: Lite, MeshPhysicalMaterial: Lite } : T3; ren.shadowMap.autoUpdate = false;
const clutter = HEClutter.create(TL), models = HEModels.create(TL), world = HEWorld.create(TL, { scene: sc, renderer: ren });
let saved = null; if (!DEMO) try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
const ev = {}, sim = HESim.create(saved, (e, ...a) => ev[e] && ev[e](...a)), S = sim.S; let L = HELayout[S.stage];
const save = () => { if (!DEMO) try { localStorage.setItem(KEY, JSON.stringify(S, (k, v) => k[0] === '_' ? undefined : v)); } catch (e) {} };
const plain = () => JSON.parse(JSON.stringify(S, (k, v) => k[0] === '_' ? undefined : v));
function take(n) { const x = HESim.create(n).S; for (const k in S) delete S[k]; Object.assign(S, x); inst = null; seenPl = 0; build(); syncHand(); save(); }
const cloud = HECloud.create({ read: plain, apply: n => { take(n); say('Loaded your online save', 2.5); welcome(); }, change: () => { if (pc === 2 && (site === 'simpan' || site === 'papan')) shop(true); } });

// ---------- grafik harga (HUD, monitor, layar dinding)
const sc2 = document.createElement('canvas'); sc2.width = 512; sc2.height = 288;
const stx = new T3.CanvasTexture(sc2); stx.colorSpace = T3.SRGBColorSpace; const scrM = new T3.MeshBasicMaterial({ map: stx, toneMapped: false });
function chart(c, big) {
  const g = c.getContext('2d'), w = c.width, h = c.height, H = sim.hist, U = sim.coin().p, lo = Math.min(...H, U * .6) * .9, hi = Math.max(...H, U * 1.5) * 1.08, col = S.price >= U ? '#43d9a3' : '#ff6a55', t = big ? h * .34 : 6;
  g.clearRect(0, 0, w, h);
  if (big) { g.fillStyle = '#0d1418'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1d2a31'; g.lineWidth = 1; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(i * w / 8, t); g.lineTo(i * w / 8, h); g.stroke(); } }
  const X = i => i / (H.length - 1) * (w - (big ? 14 : 6)), Y = v => t + (h - t - 6) * (1 - (v - lo) / (hi - lo));
  g.beginPath(); H.forEach((v, i) => i ? g.lineTo(X(i), Y(v)) : g.moveTo(0, Y(v))); g.strokeStyle = col; g.lineWidth = big ? 5 : 3; g.lineJoin = 'round'; g.stroke();
  if (!big) return; g.lineTo(X(H.length - 1), h); g.lineTo(0, h); g.globalAlpha = .18; g.fillStyle = col; g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(X(H.length - 1), Y(H[H.length - 1]), big ? 8 : 4, 0, 7); g.fill();
  if (big) { g.fillStyle = '#ffc93c'; g.font = '800 58px system-ui'; g.fillText(prc(S.price), 18, 62); g.fillStyle = '#93a1a8'; g.font = '700 25px system-ui'; g.fillText(sim.coin().n, 20, 94); g.fillStyle = '#d7e3e8'; g.font = '700 25px system-ui'; g.textAlign = 'right'; g.fillText(sgn(sim.rate() * 15) + '/h', w - 18, 38); g.fillText(sim.cards() + (sim.cards() === 1 ? ' card' : ' cards'), w - 18, 70); const gr = S.gr[S.stage]; if (gr) { g.fillStyle = gr > 4 ? '#ffc93c' : '#d7e3e8'; g.font = '800 78px system-ui'; g.fillText(HESim.LETTER[gr], w - 18, h - 24); } g.textAlign = 'left'; }
}

// grafik kecil per koin; garis putus = harga biasa
function week(c) { // untung bersih per hari, hari ini paling kanan
  const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  const g = c.getContext('2d'), A = [...(S.log || []), S.led].slice(-7), t = sim.day(), hi = Math.max(1, ...A.map(l => l.in - l.pw)), lo = Math.min(0, ...A.map(l => l.in - l.pw)), H = h - 16, z = H * hi / (hi - lo), W = w / 7; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.font = '11.5px Bahnschrift, system-ui'; g.textAlign = 'center';
  for (let i = 0; i < 7; i++) { const l = A[i - 7 + A.length], x = i * W + 3, v = l ? l.in - l.pw : 0, y = H * v / (hi - lo); g.fillStyle = !l ? '#2b3338' : v < 0 ? '#f0806c' : i > 5 ? '#f2bd3d' : '#5cc998'; g.beginPath(); g.roundRect(x, l ? Math.min(z, z - y) : z - 2, W - 6, Math.max(2, Math.abs(y)), 2); g.fill(); g.fillStyle = '#a5abaf'; if (l) g.fillText(HESim.date(t - 6 + i).s.slice(0, 2), x + (W - 6) / 2, h - 2); }
}
function spark(c, k, big) {
  const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  const g = c.getContext('2d'), H = sim.hists[k], U = HESim.COIN[k].p, lo = Math.min(...H, U * .7), hi = Math.max(...H, U * 1.3), Y = v => 6 + (h - (big ? 30 : 12)) * (1 - (v - lo) / (hi - lo)), last = H[H.length - 1], col = last >= U ? '#5cc998' : '#f0806c'; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
  g.strokeStyle = '#3d464c'; g.lineWidth = 1; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(0, Y(U)); g.lineTo(w, Y(U)); g.stroke(); g.setLineDash([]);
  g.beginPath(); H.forEach((v, i) => g.lineTo(i / (H.length - 1) * (w - 5), Y(v))); g.strokeStyle = col; g.lineWidth = big ? 2.5 : 2; g.lineJoin = 'round'; g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(w - 5, Y(last), big ? 4.5 : 3, 0, 7); g.fill();
  g.beginPath(); H.forEach((v, i) => g.lineTo(i / (H.length - 1) * (w - 5), Y(v))); g.lineTo(w - 5, h - (big ? 20 : 2)); g.lineTo(0, h - (big ? 20 : 2)); g.globalAlpha = .1; g.fill(); g.globalAlpha = 1; if (big) { g.fillStyle = '#a5abaf'; g.font = '12px Bahnschrift, system-ui'; g.fillText('3 hours ago', 0, h - 4); g.textAlign = 'right'; g.fillText('now', w, h - 4); g.textAlign = 'left'; }
}

// ---------- isi ruangan
const props = new T3.Group(); sc.add(props);
const hits = [], HM = new T3.MeshBasicMaterial({ visible: false }), rackG = []; let desk, brk, cool, robo, pad, grid, cat = null, catAt = null;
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
  { const d = L.door; hit(d.w, d.h, .16, d.x, d.h / 2, L.z - .06, 0, { k: 'exit', st: { x: d.x, z: L.z - 1 }, at: V(d.x, 1.3, L.z - .1) }); }
  S.boxes.forEach(b => b._m = null); syncBoxes(true); mkGrid(); cat = null; if (S.cat) addCat(); mess(); cab = null; wire(); ren.shadowMap.needsUpdate = true;
}
// colokan di atas tiap rak: kiri listrik, kanan jaringan. Kabel terpasang memakai InstancedMesh supaya ringan.
let cab = null, wires = null; const PORT = [[-.17, 2.27, .2], [.17, 2.27, .2]], TAP = [[-.5, 1.12, .3], [.5, 1.12, .3]], CC = ['#e07a2c', '#3f8fe0'], std = c => new TL.MeshStandardMaterial({ color: c, roughness: .6 }), cabM = [std(CC[0]), std(CC[1])];
const hang = (a, b, slack, n = 7) => { const o = []; for (let i = 0; i <= n; i++) { const u = i / n, k = 4 * u * (1 - u); o.push(V(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - k * slack, a.z + (b.z - a.z) * u + k * slack * .55)); } return o; }, tube = (pts, seg = 20) => new T3.TubeGeometry(new T3.CatmullRomCurve3(pts), seg, .017, 6);
const plugG = new T3.CylinderGeometry(.026, .034, .11, 10), W0 = {}; const wireGeo = k => W0[k] ||= tube([V(TAP[k][0], TAP[k][1], .16), V(...TAP[k]), V(TAP[k][0] * 1.12, 1.38, .5), V(PORT[k][0] * 1.7, 1.92, .47), V(PORT[k][0], 2.1, .27), V(PORT[k][0], 2.2, .2)], 26), looseGeo = k => W0['l' + k] ||= tube([V(TAP[k][0], TAP[k][1], .16), V(...TAP[k]), V(TAP[k][0] * 1.08, .5, .36), V(TAP[k][0], .05, .42), V(TAP[k][0] * .6, .02, .52), V(TAP[k][0] * .2, .02, .47)], 26);
const boxG = new T3.BoxGeometry(.62, .15, .13), pipeG = new T3.CylinderGeometry(.022, .022, 1, 8).translate(0, .5, 0), lampG = new T3.BoxGeometry(.1, .022, .012), boxM = std('#3a4147'), pipeM = std('#8b9298'), lampM = new T3.MeshBasicMaterial({ toneMapped: false });
function wire() {
  if (wires) { props.remove(wires); wires.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); } wires = new T3.Group(); props.add(wires);
  for (let i = hits.length; i--;) if (hits[i].userData.k === 'port') { props.remove(hits[i]); hits.splice(i, 1); }
  const at = (g, m, L0) => { if (!L0.length) return null; const o = new T3.InstancedMesh(g, m, L0.length); L0.forEach((q, i) => o.setMatrixAt(i, q)); o.frustumCulled = false; wires.add(o); return o; }, M = (g, x = 0, y = 0, z = 0, sy = 1) => g.matrixWorld.clone().multiply(new T3.Matrix4().makeTranslation(x, y, z)).multiply(new T3.Matrix4().makeScale(1, sy, 1)), R0 = rackG.map((g, i) => ({ g, i, p: S.racks[i].p ?? 2 }));
  at(boxG, boxM, R0.map(o => M(o.g, 0, 2.34, .17))); at(pipeG, pipeM, R0.map(o => M(o.g, 0, 2.4, .17, L.h - 2.4)));
  for (const k of [0, 1]) { const inn = R0.filter(o => o.p > k), out = R0.filter(o => o.p === k && !(cab && cab.i === o.i)); at(wireGeo(k), cabM[k], inn.map(o => M(o.g))); at(plugG, cabM[k], inn.map(o => M(o.g, PORT[k][0], 2.22, .2))); at(looseGeo(k), cabM[k], out.map(o => M(o.g)));
    const l = at(lampG, lampM, R0.map(o => M(o.g, PORT[k][0], 2.375, .238))); if (l) { R0.forEach((o, i) => l.setColorAt(i, cc.set(o.p > k ? '#55e08c' : o.p === k ? '#ffb02e' : '#40474d'))); } }
  R0.forEach(o => { if (o.p > 1) return; const p = L.racks[o.i], f = front(p, .2); hit(1.1, .5, .5, f.x, 2.38, f.z, p.ry, { k: 'port', i: o.i, st: front(p, 1.25), at: V(p.x, 2.1, p.z) }); });
}
// kabel di tangan
const ropeM = [new T3.Mesh(plugG, cabM[0]), new T3.Mesh(plugG, cabM[1])]; let rope = null;
function dropCable() { if (!cab) return; cab = null; wire(); }
function ropeStep() {
  const k = cab ? cab.k : -1; ropeM.forEach((m, n) => { if ((m.parent === sc) !== (n === k)) n === k ? sc.add(m) : sc.remove(m); m.visible = n === k && pcK === 0; }); if (!cab) { if (rope) { sc.remove(rope); rope.geometry.dispose(); rope = null; } return; }
  const g = rackG[cab.i], a = V(...TAP[k]).applyMatrix4(g.matrixWorld), b = V(.3, -.27 + Math.abs(Math.sin(P.bob)) * .012, -.72).applyMatrix4(cam.matrixWorld); if (Math.hypot(a.x - b.x, a.z - b.z) > 3.2) { say('The cable does not reach that far', 1.4); return dropCable(); }
  ropeM[k].position.copy(b); ropeM[k].quaternion.copy(cam.quaternion); ropeM[k].rotateX(-.5); const e = b.clone().add(V(0, -.05, .02).applyQuaternion(ropeM[k].quaternion)), t = tube(hang(a, e, Math.max(.08, .5 - a.distanceTo(b) * .15), 6), 18); if (rope) { rope.geometry.dispose(); rope.geometry = t; rope.material = cabM[k]; } else { rope = new T3.Mesh(t, cabM[k]); rope.frustumCulled = false; sc.add(rope); }
}
let messN = -1; const cardN = () => S.racks.reduce((a, r) => a + r.c.filter(Boolean).length, 0), mess = () => { messN = cardN(); clutter.build(props, S, L); };
const hour = () => sim.hour(), day = h => { const e = (a, b) => { const u = clamp((h - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }; return e(5.5, 7.8) * (1 - e(17.2, 19.4)); };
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
  S.racks.forEach((r, i) => rect(L.racks[i], 1.5, .62)); rect(L.desk, 1.5, .75); blk.push(...(L.solid || [])); grid = { W, D, a, blk };
  for (let i = 0; i < W * D; i++) a[i] = solid(-L.x + (i % W + .5) * GS, -L.z + ((i / W | 0) + .5) * GS) ? 1 : 0;
}
function route(tx, tz, P0 = P) {
  const { W, D, a } = grid, c = (x, z) => clamp((z + L.z) / GS | 0, 0, D - 1) * W + clamp((x + L.x) / GS | 0, 0, W - 1), s = c(P0.x, P0.z), e = c(tx, tz), pv = new Int32Array(W * D).fill(-1), q = [s], ex = e % W, ez = e / W | 0; pv[s] = s; let best = s, bd = 1e9;
  for (let h = 0; h < q.length; h++) {
    const n = q[h], x = n % W, z = n / W | 0, d = Math.hypot(x - ex, z - ez); if (d < bd) { bd = d; best = n; if (d < .5) break; }
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const A = x + i, B = z + j, m = B * W + A; if (A < 0 || B < 0 || A >= W || B >= D || pv[m] >= 0 || a[m] || (i && j && (a[z * W + A] || a[B * W + x]))) continue; pv[m] = n; q.push(m); }
  }
  const o = []; for (let n = best; n !== s; n = pv[n]) o.unshift({ x: -L.x + (n % W + .5) * GS, z: -L.z + ((n / W | 0) + .5) * GS }); return o;
}

// ---------- kucing: jalan, duduk, tidur di depan rack yang hangat
const heartC = document.createElement('canvas'); heartC.width = heartC.height = 32; { const g = heartC.getContext('2d'); g.fillStyle = '#ff7f9c'; g.beginPath(); g.moveTo(16, 28); g.bezierCurveTo(-6, 12, 6, 0, 16, 10); g.bezierCurveTo(26, 0, 38, 12, 16, 28); g.fill(); }
const hearts = Array.from({ length: 6 }, () => { const m = new T3.Sprite(new T3.SpriteMaterial({ map: new T3.CanvasTexture(heartC), transparent: true, depthWrite: false, toneMapped: false })); m.visible = false; sc.add(m); return { m, l: 0 }; });
function addCat() {
  const g = models.cat(S.cat.c), at = catAt || { x: L.delivery.x + .8, z: L.delivery.z - .4, ry: Math.PI }; g.position.set(at.x, 0, at.z); g.rotation.y = at.ry; g.add(blob(.62)); const gift = models.coin(); gift.scale.setScalar(.8); gift.position.set(0, .56, .14); g.add(gift); props.add(g);
  hit(.52, .4, .52, at.x, .2, at.z, 0, { k: 'cat', st: { x: at.x, z: at.z }, at: V(at.x, .22, at.z) }); cat = { g, gift, h: hits[hits.length - 1], st: 'sit', t: 3, path: [], u: g.userData, w: 0, fast: 0 };
}
function catGo(run) {
  const c = cat, p = c.g.position, r = Math.random(), hot = S.racks.map((_, i) => i).filter(i => S.racks[i].c.some(Boolean)); let to = null; c.next = 'sit'; c.face = null; c.fast = run ? 1 : 0;
  if (!run && r < .5 && hot.length) { const k = L.racks[hot[Math.floor(Math.random() * hot.length)]], f = front(k, .74), s = R(.7); to = { x: f.x + Math.cos(k.ry) * s, z: f.z - Math.sin(k.ry) * s }; c.next = 'nap'; c.face = k.ry + R(1); }
  else if (!run && r < .78) to = { x: P.x - Math.sin(P.yaw) * 1.3 + R(.8), z: P.z - Math.cos(P.yaw) * 1.3 + R(.8) };
  if (!to || solid(to.x, to.z)) for (let i = 0; i < 12; i++) { to = { x: R(L.x * 1.8), z: R(L.z * 1.8) }; if (!solid(to.x, to.z) && Math.hypot(to.x - p.x, to.z - p.z) < 7) break; }
  c.path = route(to.x, to.z, p); c.st = 'walk';
}
function catStep(dt) {
  for (const h of hearts) if (h.l > 0) { h.l -= dt; h.m.position.y += dt * .45; h.m.position.x += Math.sin(h.l * 7 + h.k) * dt * .12; h.m.material.opacity = Math.min(1, h.l * 1.6); if (h.l <= 0) h.m.visible = false; }
  if (!cat) return; const c = cat, g = c.g, p = g.position, u = c.u, q = c.path[0], turnTo = a => { const d = Math.atan2(Math.sin(a - g.rotation.y), Math.cos(a - g.rotation.y)); g.rotation.y += d * Math.min(1, dt * 7); };
  if (c.st === 'walk') { if (!q) { c.st = c.next; c.t = c.st === 'nap' ? 25 + Math.random() * 30 : 6 + Math.random() * 8; } else { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), v = c.fast ? 2.8 : .85; if (d < .1) c.path.shift(); else { const m = Math.min(d, v * dt) / d; p.x += dx * m; p.z += dz * m; turnTo(Math.atan2(dx, dz)); c.w += dt * v * 13; } } }
  else { if ((c.t -= dt) <= 0) catGo(); else if (c.face !== null && c.st === 'nap') turnTo(c.face); }
  const nap = c.st === 'nap', sit = c.st === 'sit', near = Math.hypot(P.x - p.x, P.z - p.z), k = Math.min(1, dt * 8), S1 = Math.sin(c.w), S2 = -S1, sw = c.st === 'walk' ? .5 : 0; u.nap.visible = nap; u.up.visible = !nap;
  if (nap) { const b = 1 + Math.sin(time * 1.9) * .022; u.nap.scale.set(1, b, 1); } else {
    c.s = (c.s || 0) + ((sit ? 1 : 0) - (c.s || 0)) * k; const s = c.s; if (sit && near < 3 && near > .4) turnTo(Math.atan2(P.x - p.x, P.z - p.z)); u.body.rotation.x = -.78 * s; u.body.position.set(0, .165 - .012 * s, -.02 * s); u.head.position.set(0, .292 + .055 * s + Math.abs(S1) * .006 * sw, .185 - .1 * s); u.head.rotation.x = sit && near < 2.4 ? -.32 * s : 0; u.head.rotation.z = Math.sin(time * .7) * .06 * s;
    u.legs.forEach((l, i) => { const b = i > 1; l.rotation.x = b ? -1.25 * s + (i % 2 ? S1 : S2) * sw : (i % 2 ? S2 : S1) * sw; l.position.y = .142 - (b ? .095 * s : 0); l.position.z = b ? -.115 + .035 * s : .095 - .02 * s; }); u.tail.position.y = .2 - .135 * s; u.tail.rotation.set(-.95 * s, Math.sin(time * (sit ? 1.3 : 3)) * .35, 0); }
  const has = S.cat.d !== sim.day(); c.gift.visible = has; if (has) { c.gift.position.y = (nap ? .4 : .58) + Math.sin(time * 2.4) * .02; c.gift.rotation.y = time * 2; }
  const h = c.h, o = h.userData; h.position.set(p.x, .2, p.z); h.updateMatrixWorld(true); o.at.set(p.x, .22, p.z); { const d = Math.max(.01, near); o.st.x = p.x + (P.x - p.x) / d * .85; o.st.z = p.z + (P.z - p.z) / d * .85; } catAt = { x: p.x, z: p.z, ry: g.rotation.y };
}
function pet() {
  const had = S.cat.p, got = sim.pet(), p = cat.g.position, n = S.cat.n; sfx.purr(); if (!had) sfx.meow(); hearts.forEach((h, i) => { h.l = .8 + i * .14; h.k = i; h.m.visible = true; h.m.scale.setScalar(.07 + i % 3 * .02); h.m.position.set(p.x + R(.3), .36 + R(.1), p.z + R(.3)); }); if (cat.st === 'walk') { cat.path = []; cat.next = 'sit'; } cat.t = Math.max(cat.t, 5);
  if (!got) say(n + ' purrs', 1.4); else if (got.box) { say(n + ' dragged in a mystery box', 3); syncBoxes(); S.boxes.forEach(b => b._hold = 0); syncBoxes(true); sfx.goal(); } else { say(n + ' found ' + fmt(got.cash) + ' behind a rack', 2.6); pop('+' + fmt(got.cash), .5, .42); sfx.coins(6); coinBurst(5); } save();
}

// ---------- pemain
const P = { x: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vz: 0, bob: 0, path: null, goal: null, look: null }, keys = {};
const spawn = () => { P.x = L.spawn.x; P.z = L.spawn.z; P.yaw = L.spawn.ry; P.pitch = -.06; P.path = P.goal = P.look = null; };
const reach = o => Math.hypot(o.at.x - P.x, o.at.z - P.z) < 2.15;

// ---------- kartu (instanced)
const pools = {}, dm = new T3.Object3D(), mA = new T3.Matrix4(), mB = new T3.Matrix4(), cc = new T3.Color(), NC = 144, ledM = new T3.MeshBasicMaterial({ toneMapped: false }), glowG = new T3.PlaneGeometry(.78, .62);
const lit = (t, v) => v > 1 ? HESim.special(v - 1).led : v ? GOLD : TC[t], look = HESim.look; // warna lampu kartu
function pool(t, g) {
  const k = t + '-' + g; if (pools[k]) return pools[k];
  const p = models.cardParts(t, g), mk = (geo, mat, n) => { const m = new T3.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; sc.add(m); return m; };
  const o = { p, n: 0, body: mk(p.body.geometry, p.body.material, NC), led: mk(p.led.geometry, ledM, NC), fan: mk(p.fan.geometry, p.fan.material, NC * p.pivots.length), col: lit(t, g) }; o.glow = mk(glowG, glowM, NC); o.glow.renderOrder = 3; o.glow.setColorAt(0, cc.set('#fff')); o.led.setColorAt(0, cc.set('#fff')); o.body.setColorAt(0, cc); return pools[k] = o;
}
const gc = document.createElement('canvas'); gc.width = gc.height = 64; { const g = gc.getContext('2d'), q = g.createRadialGradient(32, 32, 1, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.62)'); q.addColorStop(.45, 'rgba(255,255,255,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
const glowM = new T3.MeshBasicMaterial({ map: new T3.CanvasTexture(gc), transparent: true, blending: T3.AdditiveBlending, depthWrite: false, toneMapped: false });
let spin = 0, spinV = 17;
function drawCards(t, dt) {
  const i = sim.info(), on = !i.trip; spinV += ((on ? (i.ocOn ? 34 : 17) : 0) - spinV) * Math.min(1, dt * 1.6); spinD = dt * spinV; spin += spinD; for (const k in pools) pools[k].n = 0;
  rackG.forEach((g, ri) => { const r = S.racks[ri]; if (!r) return; const pl = r.p ?? 2; r.c.forEach((c, j) => {
    if (!c) return; const q = pool(c.t, look(c)), s = g.userData.slots[j], n = q.n; if (n >= NC) return; q.n++;
    if (c._t < SEAT) flight(c, g, s, dt, ri, j); else { if (c._t < 3) c._t += dt; const jz = Math.sin(ri * 12.9 + j * 78.2); dm.position.set(s.x + jz * .006, s.y, s.z + Math.sin(ri * 7.1 + j * 31.7) * .012); dm.rotation.set(0, jz * .02, Math.sin(ri * 3.3 + j * 5.9) * .012); dm.updateMatrix(); mA.multiplyMatrices(g.matrixWorld, dm.matrix); } q.body.setMatrixAt(n, mA); q.led.setMatrixAt(n, mA);
    if (c._w > 0 && (c._w -= dt) <= 0) c._t = SEAT; const dead = pl < 2 || c._w > 0; if (dead && c._t >= SEAT) c._lag = (c._lag ?? spin) + spinD; const ph = ri * 1.7 + j * 2.3, nu = c._t < 3 ? c._t - SEAT : 9, ramp = clamp((nu - .1) / 1.1, 0, 1), fl = !on || nu < .22 || pl < 1 ? .02 : dead ? .16 + Math.sin(t * 3 + ph) * .06 : nu < .5 ? (Math.sin(nu * 95) > .1 ? 1.1 : .05) : nu < .9 ? 1.9 - (nu - .5) * 2.4 : r.smoke ? (Math.sin(t * 14) > 0 ? 1 : .1) : i.ocOn ? 1.5 + Math.sin(t * 22 + ph) * .5 : .82 + Math.sin(t * 2.2 + ph) * .14 + (Math.sin(t * 9.1 + ph * 3) > .93 ? .5 : 0);
    if (nu < 1.2 && !dead) c._lag = (c._lag ?? spin) + spinD * (1 - ramp); const age = Math.min(1, (c.a || 0) / 500); q.body.setColorAt(n, cc.setRGB(1 - age * .3, 1 - age * .33, 1 - age * .42)); q.led.setColorAt(n, cc.set(r.smoke && on ? '#ff3322' : q.col).multiplyScalar(fl)); q.glow.setColorAt(n, cc.multiplyScalar(.6)); dm.position.set(0, .02, .13); dm.rotation.set(0, 0, 0); dm.updateMatrix(); q.glow.setMatrixAt(n, mB.multiplyMatrices(mA, dm.matrix));
    q.p.pivots.forEach((v, f) => { dm.position.set(v.x, v.y, v.z); dm.rotation.set(0, 0, r.smoke ? ph : (spin - (c._lag || 0)) * (f % 2 ? 1 : -1) + ph); dm.updateMatrix(); mB.multiplyMatrices(mA, dm.matrix); q.fan.setMatrixAt(n * q.p.pivots.length + f, mB); });
  }); });
  for (const k in pools) { const q = pools[k]; q.body.count = q.led.count = q.glow.count = q.n; q.glow.visible = q.n > 0; if (q.n) q.glow.instanceMatrix.needsUpdate = q.glow.instanceColor.needsUpdate = true; q.fan.count = q.n * q.p.pivots.length; q.body.visible = q.led.visible = q.fan.visible = q.n > 0; if (q.n) q.body.instanceMatrix.needsUpdate = q.led.instanceMatrix.needsUpdate = q.fan.instanceMatrix.needsUpdate = q.led.instanceColor.needsUpdate = q.body.instanceColor.needsUpdate = true; }
}

let spinD = 0; const fly = (c, i, from) => { c._t = 0; c._from = from; c._lag = null; sfx.slide(); }, qA = new T3.Quaternion(), qB = new T3.Quaternion(), pA = new T3.Vector3(), pB = new T3.Vector3(), one = new T3.Vector3(1, 1, 1);
const FLY = .2, SEAT = .31; // detik: sampai di mulut slot, lalu terkunci
function flight(c, g, s, dt, i, j) { // mengisi mA
  const t0 = c._t; c._t += dt; qB.setFromRotationMatrix(g.matrixWorld); const u = Math.min(1, c._t / FLY), k = u * u * (3 - 2 * u), v = clamp((c._t - FLY) / (SEAT - FLY), 0, 1);
  pB.set(s.x, s.y + .012 * (1 - v), s.z + .34 * (1 - v * v)).applyMatrix4(g.matrixWorld); if (c._from) pA.copy(c._from).lerp(pB, k); else pA.copy(pB); pA.y += Math.sin(k * Math.PI) * .06; qA.copy(cam.quaternion).slerp(qB, k); mA.compose(pA, qA, one);
  if (t0 < SEAT && c._t >= SEAT) { c._lag = spin; sfx.seat(c.t, c.g); kick = .35; const w = slotW(i, j); for (let n = 0; n < 4; n++) puff(w.x + R(.18), w.y - .1, w.z + .1, R(.25), .12, R(.25), '#b9b3a6', .09, .5, .28); if (c.g || c.s) sparks(w, lit(c.t, look(c)), 10); }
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
let empty = 0; const cardShow = v => { if (held) held.children[0].children.forEach(o => { if (!o.isGroup) o.visible = v; }); };
function syncHand() { const h = S.hand.length ? S.hand.reduce((a, b) => sim.hashOf(b) > sim.hashOf(a) ? b : a) : null, k = h ? h.t + '-' + look(h) : ''; if (!h && held && empty > 0) { hk = ''; return; } if (k !== hk || (!h && held)) { if (held) cam.remove(held); held = h ? models.held(h.t, look(h)) : null; if (held) { cam.add(held); held.position.y = -.4; if (empty > 0) { held.position.y = -.02; cardShow(false); } } hk = k; } }
const handStep = dt => { if (empty > 0 && (empty -= dt) <= 0) { cardShow(true); if (!S.hand.length) syncHand(); else if (held) held.position.y = -.12; } };

// ---------- kejadian
let inst = null, shakeV = 0, wonT = 0, push = 0, bedT = 0, fanS = 1;
const slotW = (i, j) => { const s = rackG[i].userData.slots[j]; return V(s.x, s.y, s.z).applyMatrix4(rackG[i].matrixWorld); };
const doneTx = { rack: 'New rack installed', power: 'Power limit raised', cooler: 'Better cooling installed', racklv: 'All racks upgraded, +25% output', tune: 'Tuned, 25% more output', desk: 'New desk, coins sell for 15% more', robot: 'Technician robot is on duty', autosell: 'Auto-sell is on', autoswitch: 'Auto-switch is on', mist: 'Racks now cool themselves down' };
let specT = 0; // pesan kartu baru jangan tertimpa pesan lain
Object.assign(ev, {
  no: () => { sfx.no(); say('Not enough money', 1.2); }, full: () => say('Too many boxes, open some first', 1.6), handfull: () => say('Hands full, install those cards first', 1.6),
  buy: k => {
    sfx.buy();
    if (k.startsWith('card') || k === 'mystery') hudT = 0;
    else if (k === 'move') { closePC(); moveStage(); } else { furnish(); say(doneTx[k]); sfx.build(); } save();
  },
  van: () => sfx.drive(), rush: () => { sfx.buy(); toast('The driver is stepping on it'); save(); },
  deliver: () => { syncBoxes(); if (pc) { toast('Your order is at the door'); sfx.bell(); } else if (out) { say('Your order is waiting inside, by the door', 3); sfx.bell(); } save(); },
  open: b => { sfx.rip(); if (b.k !== 'mystery' || b.s) return; const c = sim.CARD[b.t]; say((b.g ? 'Gold ' + c.n + ', 4x the output' : 'You got a ' + c.n), 2.4); if (b.g) sfx.big(); else if (b.t >= sim.best()) sfx.goal(); if (b._m) sparks(b._m.position.clone().setY(.5), b.g ? GOLD : TC[b.t], b.g ? 40 : 18); },
  special: b => { specT = performance.now() + 3200; const c = HESim.special(b.s), n = sim.CARD[b.t].n; if (b._m) sparks(b._m.position.clone().setY(.5), c.led, 40); say('Special card: ' + c.n + ' ' + n + ', 2x the output', 3.4); sfx.big(); },
  news: n => { say(HESim.SRC[n.s].n + ': ' + HESim.STORY[n.c][n.up ? 0 : 1][n.x], 4.5); sfx.ui(); },
  install: (i, j, c) => { fly(c, i, V(.02, -.33, -.75).applyMatrix4(cam.matrixWorld)); },
  swap: (i, j, v) => pop('+' + fmt(v), .5 + R(.08), .42),
  plug: (i, p, bot) => { const g = rackG[i]; if (!g) return; const k = p - 1, w = V(...PORT[bot ? 1 : k]).applyMatrix4(g.matrixWorld); sfx.plug(); sparks(w, CC[bot ? 1 : k], p > 1 ? 16 : 8); kick = .4; if (p > 1) { S.racks[i].c.forEach((c, j) => { if (c) c._w = .12 + j * .13; }); sfx.boot(); }
    cab = bot || p > 1 ? null : { i, k: 1 }; wire(); if (!bot) { if (p < 2) { if (S.goal < 4) say('Now the blue network cable, into the same box', 3.5); } else say(S.racks[i].c.some(Boolean) ? (S.goal < 4 ? 'Rack online. You are mining' : 'Rack ' + (i + 1) + ' is online') : 'Cables done. Now add some cards', 2.4); save(); } },
  robot: (i, j, c, b) => { fly(c, i, robo ? robo.position.clone().setY(.75) : null); if (robo) { const f = front(L.racks[i], .95); robo.userData.to.set(f.x, 0, f.z); } if (b.n <= 0 && b._m) opening.push({ m: b._m, t: 0 }); syncBoxes(true); if (b.g) say('The robot installed a gold card'); },
  sell: v => { pop('+' + fmt(v), .5, .4); const n = clamp(3 + Math.log10(v + 1) * 4 | 0, 4, 24); if (!S.auto || sim.rel() > 2) coinBurst(n); sfx.coins(n); save(); },
  power: on => { if (on) { sfx.reset(); say('Power is back'); } else { sfx.trip(); shakeV = calm ? 0 : .6; say('Breaker tripped. Reset it at the breaker box', 4); } },
  smoke: i => { say('Rack ' + (i + 1) + ' overheated' + (S.mist ? '' : ', click it to cool it down') + '. Heat is at ' + Math.round(sim.load() / sim.coolCap() * 100) + '%, cooling keeps it under 80%', 4); sfx.alarm(); }, misted: i => { sfx.hiss(); if (rackG[i]) for (let q = 0; q < 14; q++) { const w = V(R(1), .5 + R(1.2), .3).applyMatrix4(rackG[i].matrixWorld); puff(w.x, w.y, w.z, R(.3), .3, R(.3), '#e8fbff', .5, .9, .4); } }, cooled: (i, v) => { pop('+' + fmt(v), .5, .42); sfx.hiss(); },
  boom: () => { if (cat) catGo(true); shakeV = calm ? 0 : 1; sfx.boom(); say('Overheated. You held the overclock too long', 2.6); }, moon: k => { const n = HESim.COIN[k].n; say(k === S.mine ? n + ' is rallying. Hold, then sell near the top' : n + ' is rallying. You could switch to it', 4); if (k === S.mine) sfx.rally(); }, crash: k => { if (k !== S.mine) return; say(sim.coin().n + ' crashed. Hold, or switch to another coin', 3.5); sfx.crash(); },
  mine: k => { say('Now mining ' + HESim.COIN[k].n, 2.2); sfx.boot(); S.racks.forEach(r => r.c.forEach((c, j) => { if (c) c._w = .3 + j * .1; })); save(); },
  bill: v => { const c = $('cash'); c.dataset.b = '-' + fmt(v); c.classList.remove('bill'); void c.offsetWidth; c.classList.add('bill'); },
  cat: () => { catAt = null; addCat(); catGo(); say('A cat walked in. Click it to pet it', 5); sfx.meow(); save(); },
  sold: () => { inst = null; seenPl = 0; shown = S.cash; build(); syncHand(); $('fade').classList.remove('on'); mov = 0; sfx.room(S.stage); sfx.win(); say('Welcome to ' + cityN() + '. ' + starTx(S.stars) + ', +' + S.stars * HESim.STAR * 100 + '% output for good', 7); save(); cloud.save(true); },
  day: (d, l) => { if (l.in || l.pw) say(`${d.s}: ${fmt(l.in)} sold, ${fmt(l.pw)} for power, ${sgn(l.in - l.pw)} in total`, 4.5); },
  goal: (g, last) => { if (last) { say('$5 million earned. Keep growing, or sell the company in BigSpace and start in a new city', 9); wonT = 7; sfx.win(); } else { if (performance.now() < specT) pop('+' + fmt(g[2]), .5, .42); else say('Goal done, +' + fmt(g[2]), 2); sfx.goal(); } save(); },
});
let mov = 0, wall = null, padS = '';
// di luar: jalan di depan gedung, adegan sendiri yang dibuat saat pertama keluar
let out = 0, street = null, streetK = '', chirpT = 3; const way2 = (x, z) => out ? [{ x: clamp(x, -HEStreet.ENDX + .5, HEStreet.ENDX - .5), z: clamp(z, .5, 12.3) }] : route(x, z), HITS = () => out ? street.hits : hits;
const swap = to => { out = to; const t = to ? street.sc : sc; t.add(cam); t.add(mark); mark.visible = false; $('pcb').firstChild.data = to ? 'Go inside' : 'Computer'; ren.shadowMap.needsUpdate = true; P.vx = P.vz = 0; P.path = P.goal = P.look = null; };
function goOut() {
  if (out || mov) return; dropCable(); pickOn(false); sim.oc(false);
  const f = () => { const k = S.runs % 4 + '.' + S.stage; if (streetK !== k) { if (street) street.dispose(); streetK = k; street = HEStreet.create(T3, { Std: TL.MeshStandardMaterial, sky: world.sky, city: S.runs % 4, stage: S.stage, cat: models.cat }); } swap(1); P.x = street.spawn.x; P.z = street.spawn.z; P.yaw = street.spawn.yaw; P.pitch = .02; S.seenOut = 1; msgT = Math.min(msgT, .01); };
  fadeTo(f);
}
const comeIn = () => { if (out && !mov) fadeTo(() => { swap(0); const d = L.door; P.x = d.x; P.z = L.z - .8; if (solid(P.x, P.z)) spawn(); P.yaw = 0; P.pitch = -.06; }); };
const fadeTo = f => { sfx.door(); if (DEMO) return f(); mov = 1; $('fade').classList.add('on'); setTimeout(() => { try { f(); } finally { mov = 0; $('fade').classList.remove('on'); } }, 420); };
const leave = () => { pickOn(false); closePC(); mov = 1; $('fade').classList.add('on'); sfx.drive(); setTimeout(sim.sellUp, 700); }; // dijual saat layar sudah gelap
const cityN = (n = S.runs) => HECity.CITY[n % 4].n, starTx = n => n + (n === 1 ? ' star' : ' stars');
function build() { if (out) swap(0); L = HELayout[S.stage]; catAt = null; const o = world.stage(S.stage, S.runs % 4) || {}; wall = o.screen || null; if (wall) wall.material = scrM; furnish(); spawn(); }
function moveStage() { const go2 = () => { build(); $('fade').classList.remove('on'); mov = 0; say('Welcome to the ' + L.name.toLowerCase(), 3); sfx.room(S.stage); sfx.big(); }; if (DEMO) return go2(); mov = 1; $('fade').classList.add('on'); sfx.drive(); setTimeout(go2, 650); }
function aimRack() { const c = S.hand[0]; if (!c) return; const v = sim.hashOf(c); let i = S.racks.findIndex(r => r.c.some(x => !x)); if (i < 0) i = S.racks.findIndex(r => r.c.some(x => sim.hashOf(x) < v)); if (i >= 0 && touch) P.look = V(L.racks[i].x, 1.2, L.racks[i].z); if (S.goal < 2) say('Now click the rack', 3); }
function act(o) {
  if (mov) return; P.path = P.goal = null; if (cab && !(o.k === 'port' && o.i === cab.i)) { const same = o.k === 'rack' && o.i === cab.i; if (same) return say('Plug it into the glowing socket above this rack', 1.8); dropCable(); }
  if (o.k === 'exit') return goOut(); if (o.k === 'home') return comeIn(); if (o.k === 'shop') return cardShop();
  if (o.k === 'box') { const b = S.boxes[o.i], m = b && b._m; if (!b || !sim.open(o.i)) return; if (m) opening.push({ m, t: 0, keep: b.n > 0 }); syncBoxes(true); syncHand(); aimRack(); }
  else if (o.k === 'rack') { const r = S.racks[o.i]; if (r.smoke) { if (sprI < 0) { sprI = o.i; sprT = .75; sfx.spray(.75); } } else if (S.hand.length) inst = { i: o.i, t: 0, n: 0 }; else if ((r.p ?? 2) < 2) takeCable(o.i); else say(r.c.some(x => !x) ? 'Order cards on the computer, then install them here' : 'This rack is full and mining', 1.4); }
  else if (o.k === 'port') { if (cab) sim.plug(o.i); else takeCable(o.i); }
  else if (o.k === 'pad') goPC('racks'); else if (o.k === 'desk') openPC(); else if (o.k === 'cat') pet(); else if (o.k === 'breaker') { if (sim.info().trip) sim.reset(); else say('Power is fine', 1); }
}
function takeCable(i) { cab = { i, k: S.racks[i].p || 0 }; sfx.slide(); wire(); say(cab.k ? 'Blue network cable, into the socket above the rack' : 'Now click the socket above the rack', 2.6); if (touch) P.look = V(L.racks[i].x, 2.3, L.racks[i].z); }
const label = o => { if (o.k === 'exit') return 'Go outside'; if (o.k === 'home') return 'Go inside'; if (o.k === 'shop') return 'Browse the cards'; if (o.k === 'port') return cab ? (cab.k ? 'Plug in network' : 'Plug in power') : 'Take the ' + (S.racks[o.i].p ? 'network' : 'power') + ' cable'; if (o.k === 'box') { const b = S.boxes[o.i]; return !b ? '' : b.k === 'mystery' ? 'Open mystery box' : 'Take ' + b.n + ' ' + sim.CARD[b.t].n + (b.n > 1 ? ' cards' : ' card'); } if (o.k === 'rack') { const r = S.racks[o.i]; return r.smoke ? 'Cool it down' : S.hand.length ? 'Install ' + S.hand.length + (S.hand.length > 1 ? ' cards' : ' card') : (r.p ?? 2) < 2 ? (cab ? 'Use the socket above' : 'Take the ' + (r.p ? 'network' : 'power') + ' cable') : 'Rack ' + r.c.filter(Boolean).length + '/6'; } return o.k === 'cat' ? 'Pet ' + S.cat.n : o.k === 'pad' ? 'Order this rack on the computer' : o.k === 'desk' ? 'Use computer' : sim.info().trip ? 'Reset the breaker' : 'Breaker box'; };
function useHand(dt) {
  if (!inst) return; inst.t -= dt; if (inst.t > 0) return; inst.t = Math.max(.2, .34 - inst.n * .035);
  if (sim.install(inst.i) >= 0) { sim.lastRack = inst.i; inst.n++; empty = S.hand.length ? .16 : .42; push = 1; cardShow(false); syncHand(); if (!S.hand.length) { inst = null; save(); if ((S.racks[sim.lastRack ?? 0].p ?? 2) < 2) say('Now click the rack to take its power cable', 3.5); } return; }
  const top = Math.max(0, ...S.hand.map(sim.hashOf)); if (S.racks.some(r => r.c.some(c => !c || sim.hashOf(c) < top))) say('This rack is full, take the rest to another one', 1.8);
  else if (S.hand.length) { const v = S.hand.reduce((a, c) => a + sim.CARD[c.t].c * .4, 0); S.cash += v; S.hand.length = 0; syncHand(); say('Every rack is full, cards resold for ' + fmt(v), 2.4); } inst = null;
}

// ---------- input
const ray = new T3.Raycaster(), nd = new T3.Vector2(), pick = (x, y) => { nd.set(x, y); ray.setFromCamera(nd, cam); const h = ray.intersectObjects(HITS(), false)[0], o = h ? h.object.userData : null; if (cab && o && o.k === 'rack' && o.i === cab.i && h.point.y > 1.5) { const q = hits.find(m => m.userData.k === 'port' && m.userData.i === cab.i); if (q) return q.userData; } return o; };
const ndc = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; };
const touch = matchMedia('(pointer: coarse)').matches; let dn = null, mouse = null, soft = false, everLock = false, free = 0, lastM = null, hold = null, big = 0, lockT = 0; const locked = () => document.pointerLockElement === cv || soft;
let softSaid = 0; function lock() { if (!cv.requestPointerLock || matchMedia('(pointer: coarse)').matches) return; const bad = () => { if (!everLock) { soft = true; lastM = null; mode(); if (!softSaid) { softSaid = 1; say('This panel cannot lock the cursor. For the best controls, open the game in Chrome', 5); } } }; try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(bad); } catch (e) { bad(); } }
let keyT = 0; const mode = () => { const l = locked(); app.classList.toggle('playing', l); clearTimeout(keyT); $('keys').classList.remove('off'); if (l) keyT = setTimeout(() => $('keys').classList.add('off'), 14000);
  $('keys').innerHTML = (l ? '' : '<strong>Click to play</strong>') + [['WASD', 'walk'], ['Mouse', 'look'], ['Click', 'use'], ['C', 'coin'], ['Esc', 'pause']].map(k => '<span><b>' + k[0] + '</b> ' + k[1] + '</span>').join(''); };
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === cv) { everLock = true; soft = false; lockT = performance.now(); } dn = hold = lastM = null; big = 0; mode(); });
const lookBy = (dx, dy, k = .0022, ky = k) => { k *= set.look; ky *= set.look * (set.inv ? -1 : 1); P.yaw -= clamp(dx, -400, 400) * k; P.pitch = clamp(P.pitch - clamp(dy, -160, 160) * ky, -1.35, 1.35); if (Math.abs(dx) + Math.abs(dy) > 2) { P.look = null; free = .7; } };
const NEAR = 2.9, far = o => Math.hypot(o.at.x - P.x, o.at.z - P.z) > NEAR, useAim = () => { const o = pick(0, 0); if (!o) return; if (far(o)) return say('Too far away, walk closer', 1.4); P.look = null; act(o); };
const use = (x, y) => { const o = pick(x, y); if (o) return go(o); const d = ray.ray.direction; if (d.y > -.05) return; const t = -ray.ray.origin.y / d.y; P.goal = null; const X = ray.ray.origin.x + d.x * t, Z = ray.ray.origin.z + d.z * t; P.path = out ? way2(X, Z) : route(clamp(X, -L.x, L.x), clamp(Z, -L.z, L.z)); };
cv.addEventListener('pointerdown', e => { audio(); if (pc) return; if (e.pointerType === 'mouse') { if (e.button === 2) return void ocGo(); if (e.button) return; app.focus({ preventScroll: true }); if (soft) { try { cv.setPointerCapture(e.pointerId); } catch (_) {} hold = { x: e.clientX, y: e.clientY, m: 0 }; return; } if (locked()) return useAim(); lock(); return; } app.focus({ preventScroll: true }); try { cv.setPointerCapture(e.pointerId); } catch (_) {} dn = { x: e.clientX, y: e.clientY, yaw: P.yaw, pitch: P.pitch, m: 0 }; });
cv.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('pointerup', e => { if (e.button === 2) sim.oc(false); });
cv.addEventListener('pointermove', e => { if (pc) return; if (e.pointerType === 'mouse' && locked()) { mouse = null; if (soft) { if (lastM) lookBy(e.clientX - lastM.x, e.clientY - lastM.y, 7.2 / Math.max(500, cv.clientWidth), .0045); lastM = { x: e.clientX, y: e.clientY }; if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 6) hold.m = 1; return; }
  const n = Math.hypot(e.movementX, e.movementY), jump = n > 180 && big < 50; big = n; if (!jump && performance.now() - lockT > 80) lookBy(e.movementX, e.movementY); return; } mouse = e.pointerType === 'mouse' ? ndc(e) : null; if (!dn) return; const dx = e.clientX - dn.x, dy = e.clientY - dn.y; if (Math.hypot(dx, dy) > 6) dn.m = 1; if (dn.m) { const k = 2.4 / Math.max(420, cv.clientHeight) * set.look; P.yaw = dn.yaw - dx * k * 1.25; P.pitch = clamp(dn.pitch - dy * k * (set.inv ? -1 : 1), -1.25, 1.25); } });
cv.addEventListener('pointerup', e => {
  if (hold) { const h = hold; hold = null; if (!h.m) useAim(); return; } const c = dn && !dn.m; dn = null; if (!c) return; use(...ndc(e));
});
cv.addEventListener('pointercancel', () => dn = hold = lastM = null); cv.addEventListener('pointerleave', () => mouse = lastM = null);
function go(o) { if (reach(o)) { P.look = o.at; act(o); } else { P.path = way2(o.st.x, o.st.z); P.goal = o; } }
app.tabIndex = 0; const MOVE = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
// ---------- toko kartu
const setDone = r => { if (!r || !(r.sets.length || r.all)) return; const g = HECards.SET[r.sets[0]]; setTimeout(() => { sfx.win(); if (!calm) confetti(dlg.querySelector('.box') || app); }, 250); return (g ? g.n + ' complete: ' + g.b.toLowerCase() : '') + (r.all ? '. All 24 found: ' + HESim.ALLB : ''); };
function bigCard(id) { const q = S.col[id], g = HECards.RN[HECards.rar(id)]; sfx.flip(); const f = dlgOn(`<div class="one tcw">${HECards.face(id)}</div><p class="cap">${g}${q > 1 ? ', you have ' + q : ''}</p><div class="f"><button class="ok">Close</button></div>`); dlg.firstChild.classList.add('see'); tilt(f('.tc')); }
// kartu miring mengikuti kursor, kilau holo ikut bergeser
function tilt(c) { const w = c.parentNode; w.onpointermove = e => { const r = w.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width, 0, 1), y = clamp((e.clientY - r.top) / r.height, 0, 1); c.style.setProperty('--x', x); c.style.setProperty('--y', y); if (!calm) c.style.transform = `perspective(700px) rotateY(${(x - .5) * 22}deg) rotateX(${(.5 - y) * 18}deg)`; }; w.onpointerleave = () => c.style.transform = ''; }
function cardShop() {
  const f = dlgOn('<div class="shp"></div><div class="f"><button class="ok">Leave the shop</button></div>', () => { save(); lock(); }), box = dlg.firstChild, el = f('.shp'); box.classList.add('cards'); sfx.meow();
  const buyTx = () => { const c = sim.packCost(); return S.cash < c ? fmt(Math.ceil(c - S.cash)) + ' short' : 'Buy a pack, ' + fmt(c); };
  const front = note => { const n = sim.got(), k = sim.spares(), left = 24 - n; el.className = 'shp'; el.innerHTML = `<img class="pk" alt="" src="${HECards.pack}"><div class="inf"><h3>Card Corner</h3><p>${note || 'Three trading cards in every pack. The third may be rare or holo.'}</p><div class="cnt"><b>${n}</b> of 24 collected</div><div class="sb">${HECards.SET.map((g, i) => { const h = [1, 2, 3, 4, 5, 6].filter(q => S.col[i * 6 + q]).length; return `<div class="${h > 5 ? 'done' : ''}"><b>${g.n}</b><span>${g.b}</span><i>${h}/6</i></div>`; }).join('')}</div><div class="bt"><button class="gd buy"></button>${left ? `<button class="sw5" ${k < 5 ? 'disabled' : ''}>Swap 5 spares for a card you miss (${Math.min(k, 5)}/5)</button>` : ''}</div></div>`; const b = el.querySelector('.buy'); b.textContent = buyTx(); b.disabled = S.cash < sim.packCost(); b.onclick = open; el.querySelector('.pk').onclick = () => b.disabled || open(); const w = el.querySelector('.sw5'); if (w) w.onclick = choose; };
  const choose = () => { sfx.ui(); el.className = 'shp pick'; el.innerHTML = '<h3>Pick a card</h3><div class="ms">' + Array.from({ length: 24 }, (_, i) => i + 1).filter(i => !S.col[i]).map(i => `<button class="tcw" data-c="${i}">${HECards.face(i, 'mini')}</button>`).join('') + '</div><button class="bk">Back</button>'; el.querySelector('.bk').onclick = () => front(); el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const r = sim.trade(+b.dataset.c); if (!r) return; sfx.big(); front(setDone(r) || HECards.name(+b.dataset.c) + ' is yours.'); }); };
  const open = () => { const r = sim.pack(); if (!r) return; sfx.buy(); el.className = 'shp open'; el.innerHTML = `<button class="tear" aria-label="Open the pack"><img alt="" src="${HECards.pack}"><i style="background-image:url(&quot;${HECards.pack}&quot;)"></i></button><p class="cap">Click the pack to open it</p>`; const t = el.querySelector('.tear'); t.focus({ preventScroll: true }); t.onclick = () => { t.onclick = null; sfx.rip(); t.classList.add('go'); setTimeout(() => deal(r), calm ? 50 : 520); }; };
  const deal = r => { if (!dlgOpen()) return; el.innerHTML = '<div class="fan">' + r.cards.map((c, i) => `<button class="flip r${HECards.rar(c.id)}" style="--i:${i}" aria-label="Turn the card over"><span class="in"><span class="bc"></span><span class="fr tcw">${HECards.face(c.id)}</span></span><em>${c.fresh ? 'New' : 'Spare'}</em></button>`).join('') + '</div><p class="cap">Click each card to turn it over</p><div class="bt"></div>'; let n = 0; const cap = el.querySelector('.cap');
    el.querySelectorAll('.flip').forEach((b, i) => b.onclick = () => { if (b.classList.contains('on')) return; b.classList.add('on'); const q = HECards.rar(r.cards[i].id); sfx.flip(); setTimeout(() => q > 1 ? sfx.big() : q ? sfx.goal() : sfx.tick(i), 180); tilt(b.querySelector('.tc')); if (++n < 3) return; const f5 = r.cards.filter(c => c.fresh).length; cap.textContent = setDone(r) || (f5 ? f5 + ' new, ' + sim.got() + ' of 24 collected' : 'All spares. 5 spares get you any card you miss'); const bt = el.querySelector('.bt'); bt.innerHTML = '<button class="bk">Back</button><button class="gd"></button>'; bt.firstChild.onclick = () => front(); const g = bt.lastChild; g.textContent = S.cash < sim.packCost() ? buyTx() : 'Another pack, ' + fmt(sim.packCost()); g.disabled = S.cash < sim.packCost(); g.onclick = open; }); };
  front();
}
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if (MOVE.includes(k) && e.target.tagName !== 'INPUT' && !dlgOpen()) { keys[k] = 1; if (k.length > 1) e.preventDefault(); } if (dlgOpen()) { if (k === 'escape') { e.preventDefault(); dlgOff(); } return; } if (pc) { if (e.target.tagName === 'INPUT' && k !== 'escape') return; if (k === 'escape') { e.preventDefault(); closePC(); lock(); } return; } if (k === 'escape' && soft) { soft = false; hold = lastM = null; mode(); } if (k === ' ' && document.activeElement !== oc) { e.preventDefault(); if (!e.repeat) ocGo(); } if (e.repeat) return; if (k === 'b') goPC(); if (k === 'e') useAim(); if (k === 'q') sim.sell(); if (k === 'c') pickOn(!picking); if (picking > 0 && k >= '1' && k <= '4') pickCoin(k - 1); audio(); });
addEventListener('keyup', e => { delete keys[e.key.toLowerCase()]; if (e.key === ' ') sim.oc(false); }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; sim.oc(false); });
const stick = { x: 0, y: 0 }, sEl = $('stick'), sOff = () => { stick.on = stick.x = stick.y = 0; sEl.firstChild.style.transform = ''; };
sEl.addEventListener('pointerdown', e => { audio(); sEl.setPointerCapture(e.pointerId); stick.on = 1; });
sEl.addEventListener('pointermove', e => { if (!stick.on) return; const r = sEl.getBoundingClientRect(); stick.x = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); stick.y = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1); sEl.firstChild.style.transform = `translate(${stick.x * 28}px,${stick.y * 28}px)`; });
sEl.addEventListener('pointerup', sOff); sEl.addEventListener('pointercancel', sOff);
const oc = $('oc'), ocGo = () => { if (pc) return; audio(); if (sim.oc(true)) sfx.spin(6); };
oc.addEventListener('pointerdown', e => { try { oc.setPointerCapture(e.pointerId); } catch (_) {} ocGo(); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture', 'keyup']) oc.addEventListener(k, () => sim.oc(false)); oc.addEventListener('contextmenu', e => e.preventDefault());
oc.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); ocGo(); } });
$('sell').onclick = () => { audio(); if (!sim.sell()) say('No coins yet', 1); };
$('pcb').onclick = () => { audio(); goPC(); }; mode();
// ganti koin tanpa membuka komputer: C lalu 1 sampai 4, atau ketuk nama koin
let picking = 0; const pickEl = $('pick'); pickEl.innerHTML = HESim.COIN.map((c, k) => `<button role="menuitem"><i>${k + 1}</i><b>${c.n}</b><em></em><span></span></button>`).join('');
const pickOn = on => { picking = on && !pc && !mov ? 8 : 0; pickEl.classList.toggle('on', picking > 0); document.getElementById('stick').classList.toggle('off', picking > 0); if (picking) { sfx.ui(); pickUp(); } }, pickCoin = k => { if (!sim.mine(k)) say('Already mining ' + sim.coin().n, 1.4); pickOn(false); };
const may = n => 'may ' + (n.up ? 'rise' : 'fall'); const pickUp = () => { const idle = !sim.hash(), nw = sim.news(); [...pickEl.children].forEach((b, k) => { const v = sim.rate(k) * 15; b.classList.toggle('on', k === S.mine); txt(b.children[2], nw && nw.c === k ? may(nw) : ''); txt(b.lastChild, idle ? prc(S.px[k]) : sgn(v) + '/h'); b.lastChild.className = idle ? '' : v < 0 ? 'neg' : 'pos'; }); };
[...pickEl.children].forEach((b, k) => b.onclick = () => { audio(); pickCoin(k); }); $('coins').onclick = () => { audio(); pickOn(!picking); };
$('snd').onclick = () => { audio(); muted = !muted; sfx.mute(muted); sndIc(); };
$('full').onclick = () => { const f = document.fullscreenElement ? document.body.classList.remove('full') : document.body.classList.toggle('full'); if (f && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen(); };
addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) document.body.classList.remove('full'); });
const startOver = () => { take(null); for (const k in sim.st) sim.st[k] = 0; cloud.save(true); intro(); };
const applyPic = () => { scale = set.pic === 'fast' ? .55 : 1; fit(); };
$('gear').onclick = () => { audio(); sfx.ui(); let rs = 0;
  const q = dlgOn(`<h3>Settings</h3><label>Look speed<output></output><input id="sLook" type="range" min="0.3" max="2.5" step="0.1"></label><label>Volume<output></output><input id="sVol" type="range" min="0" max="1" step="0.05"></label>
<div class="r"><span>Picture</span><span class="seg">${[['auto', 'Auto'], ['sharp', 'Sharp'], ['fast', 'Fast']].map(x => `<button data-pic="${x[0]}">${x[1]}</button>`).join('')}</span></div><div class="r"><span>Flip up and down</span><button id="sInv" class="sw" role="switch" aria-label="Flip up and down"></button></div>
<div class="f"><button id="rst">Start over</button><button class="ok">Done</button></div>`, setSave), L0 = q('#sLook'), V0 = q('#sVol');
  const up = () => { L0.previousSibling.textContent = Math.round(set.look * 100) + '%'; V0.previousSibling.textContent = Math.round(set.vol * 100) + '%'; dlg.querySelectorAll('[data-pic]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pic === set.pic)); q('#sInv').setAttribute('aria-checked', set.inv); }; L0.value = set.look; V0.value = set.vol; up();
  L0.oninput = () => { set.look = +L0.value; up(); }; V0.oninput = () => { set.vol = +V0.value; if (muted && set.vol) { muted = false; sfx.mute(false); sndIc(); } sfx.volume(set.vol); up(); }; V0.onchange = () => sfx.seat(1);
  dlg.querySelectorAll('[data-pic]').forEach(b => b.onclick = () => { set.pic = b.dataset.pic; applyPic(); up(); }); q('#sInv').onclick = () => { set.inv = !set.inv; up(); };
  q('#rst').onclick = () => { if (Date.now() - rs > 4000) { rs = Date.now(); q('#rst').textContent = tapTx('Erase everything? Click again'); return; } dlgOff(); startOver(); }; };

// ---------- komputer: belanja lewat browser
const SITES = { home: { t: 'Home' }, toko: { t: 'RigMart' }, koin: { t: 'HashMarket' }, pindah: { t: 'BigSpace' }, tes: { t: 'RigTest' }, album: { t: 'Binder' }, papan: { t: 'Top rigs' }, simpan: { t: 'Save' } };
const AISLES = [['cards', 'Mining cards', 'Brought to your door. Everything you order while the van is on its way comes along', ['card1', 'card2', 'card3', 'card4', 'card5', 'mystery']], ['racks', 'Racks', 'Installed as soon as you pay', ['rack', 'racklv', 'tune']], ['power', 'Power and cooling', 'Installed as soon as you pay', ['power', 'cooler', 'mist']], ['auto', 'Automation', 'Starts working right away', ['robot', 'autosell', 'autoswitch']], ['desk', 'Desk', 'Replaces the one you have', ['desk']]];
const TX = { mystery: ['Mystery box', ''], rack: ['Rack', 'Holds 6 cards'], cooler: ['Cooling', ''], mist: ['Rack mister', 'Overheated racks cool themselves down in a few seconds'], power: ['Power panel', 'Load limit before the breaker trips'], robot: ['Technician robot', 'Unpacks and installs cards for you'], autosell: ['Auto-sell', 'Sells when the price is at or above usual'], autoswitch: ['Auto-switch', 'Mines the coin that pays best'], racklv: ['Rack upgrade', 'Every rack mines faster'], tune: ['Tuning', '25% more output each time, no last level'], desk: ['Desk', 'Coins sell for more'] };
const lvl = (a, b) => a + ' → <strong>' + b + '</strong>', nx = (A, v) => A[Math.min(A.length - 1, A.indexOf(v) + 1)], pct = n => '+' + n + '%';
const BA = { rack: () => lvl(S.racks.length, S.racks.length + 1 + ' racks'), cooler: () => lvl('level ' + S.cool, S.cool + 1), power: () => lvl(sim.powCap(), nx(HESim.POW, sim.powCap()) + ' W'), robot: () => '', autosell: () => '', autoswitch: () => '', mist: () => '', racklv: () => lvl(pct((S.rackLv - 1) * 25), pct(S.rackLv * 25) + ' output'), tune: () => lvl('level ' + (S.tune || 0), (S.tune || 0) + 1), desk: () => lvl(pct((S.desk - 1) * 15), pct(S.desk * 15) + ' price') };
const pcEl = document.createElement('div'); pcEl.id = 'pc'; app.append(pcEl);
pcEl.innerHTML = '<div class="win"><div class="desk"><div class="frame"><div class="bar"><img alt=""><b></b><button aria-label="Back to the desktop">' + line('M6 6l12 12M18 6L6 18') + '</button></div><div class="page"></div></div></div><div class="tabs">' + Object.entries(SITES).map(([k, s]) => `<button data-site="${k}" title="${s.t}" aria-label="${s.t}"><span class="ic">${k === 'home' ? line('M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z') : '<img alt="">'}</span><span class="tt">${s.t}</span><i class="dot"></i></button>`).join('') + '<span class="cash"></span><span class="tm"><b></b><span></span></span><button class="x" aria-label="Close computer">Close</button></div><div class="toast" role="status"></div></div>';
const pq = s => pcEl.querySelector(s); let pick7 = -1, site = 'home', pc = 0, pcK = 0, toastT = 0, pcBtn = {}, pcC = null;
const toast = m => { m = tapTx(m); pq('.toast').textContent = m; pq('.toast').classList.add('on'); toastT = 2.4; };

// foto produk dipotret dari model 3D yang sama
// a tank with a pump and a spray bar, for the shop picture
const mister = () => { const g = new T3.Group(), m = (geo, c, x, y, z, rz = 0) => { const o = new T3.Mesh(geo, new TL.MeshStandardMaterial({ color: c, roughness: .5 })); o.position.set(x, y, z); o.rotation.z = rz; g.add(o); }; m(new T3.CylinderGeometry(.2, .2, .5, 24), '#3f8fc4', -.22, .3, 0); m(new T3.SphereGeometry(.2, 24, 12), '#3f8fc4', -.22, .55, 0); m(new T3.CylinderGeometry(.21, .21, .05, 24), '#e8edf0', -.22, .34, 0); m(new T3.CylinderGeometry(.03, .03, .3, 10), '#cfd6da', -.22, .82, 0); m(new T3.CylinderGeometry(.026, .026, .72, 10), '#cfd6da', .14, .95, 0, Math.PI / 2); for (const x of [.08, .27, .46]) { m(new T3.CylinderGeometry(.022, .05, .09, 10), '#f2bd3d', x, .89, 0); for (let k = 0; k < 4; k++) m(new T3.SphereGeometry(.017, 8, 6), '#9fdcff', x + (k % 2 ? .035 : -.03), .78 - k * .1, 0); } return g; };
const shots = {}; let shotR = null;
function shotOf(k) {
  const lv = k === 'rack' ? S.rackLv : k === 'racklv' ? Math.min(3, S.rackLv + 1) : k === 'tune' ? 3 : k === 'desk' ? Math.min(3, S.desk + 1) : k === 'cooler' ? clamp(S.cool + 1, S.stage ? 2 : 1, 4) : 0, id = k + lv; if (shots[id]) return shots[id];
  if (k === 'pack') return shots[id] = HECards.pack;
  let g; if (k.startsWith('card') || k.startsWith('sp')) { const id = k[0] === 's' ? +k.slice(2) : 0, tt = id ? 2 + (id - 1) % 4 : +k[4], p = models.cardParts(tt, id ? id + 1 : 0); g = new T3.Group(); g.add(new T3.Mesh(p.body.geometry, p.body.material), new T3.Mesh(p.led.geometry, new T3.MeshBasicMaterial({ color: lit(tt, id ? id + 1 : 0) }))); p.pivots.forEach(v => { const f = new T3.Mesh(p.fan.geometry, p.fan.material); f.position.set(v.x, v.y, v.z); g.add(f); }); }
  else g = k === 'mystery' ? models.box('mystery') : k === 'rack' || k === 'racklv' || k === 'tune' ? models.rack(lv) : k === 'cooler' ? models.cooler(lv) : k === 'mist' ? mister() : k === 'power' ? models.breaker() : k === 'robot' ? models.robot() : k === 'desk' ? models.desk(lv) : models.coin();
  const W = 288, H = 200; if (!shotR) { shotR = { rt: new T3.WebGLRenderTarget(W, H, { samples: 4 }), s: new T3.Scene(), c: new T3.PerspectiveCamera(28, W / H, .01, 50) }; const l = new T3.DirectionalLight('#fff', 3); l.position.set(2, 3, 4); shotR.s.add(l, new T3.HemisphereLight('#ffffff', '#8a90a0', 2.4)); }
  const { rt, s, c } = shotR; s.add(g); g.updateMatrixWorld(true); const b = new T3.Box3().setFromObject(g), m = b.getCenter(V(0, 0, 0)), r = b.getSize(V(0, 0, 0)).length() / 2; c.position.copy(m).add(V(.55, .32, 1).normalize().multiplyScalar(r / Math.sin(.245) * .92)); c.lookAt(m);
  const px = new Uint8Array(W * H * 4), pa = ren.getClearAlpha(); ren.setClearAlpha(0); ren.setRenderTarget(rt); ren.clear(); ren.render(s, c); ren.readRenderTargetPixels(rt, 0, 0, W, H, px); ren.setRenderTarget(null); ren.setClearAlpha(pa); s.remove(g);
  const cn = document.createElement('canvas'); cn.width = W; cn.height = H; const q = cn.getContext('2d'), im = q.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = ((H - 1 - y) * W + x) * 4, o = (y * W + x) * 4, al = px[a + 3]; for (let i = 0; i < 3; i++) im.data[o + i] = 255 * Math.pow(px[a + i] / Math.max(1, al), 1 / 2.2); im.data[o + 3] = al; } q.putImageData(im, 0, 0); return shots[id] = cn.toDataURL();
}
let aisle = null; const later = k => k === 'racklv' ? 'Needs 3 racks' : k === 'tune' ? 'After the last rack upgrade, in the data hall' : k === 'robot' || k === 'autoswitch' || sim.CARD[+k[4]].st === 1 ? 'Unlocks in the loft' : 'Unlocks in the data hall';
const APPS = [['toko', 'mystery'], ['koin', 'coin'], ['pindah', 'desk'], ['tes', 'card3'], ['album', 'pack'], ['papan', 'rack'], ['simpan', 'power']], clock = () => { const h = hour(), m = Math.floor(h % 1 * 60); return String(Math.floor(h)).padStart(2, '0') + ':' + String(m - m % 5).padStart(2, '0'); };
const alerts = () => { // satu alasan per aplikasi, kosong kalau tidak ada yang perlu dibuka
  const A = {}; if (S.goal < 4) return A; const i = sim.info(), can = k => { const c = sim.cost(k); return c !== null && !sim.locked(k) && S.cash >= c; }, load = sim.load(), room = S.racks.reduce((a, r) => a + r.c.filter(c => !c).length, 0) - S.hand.length - [...S.boxes, ...S.ways.flatMap(w => w.b)].reduce((a, b) => a + b.n, 0);
  A.toko = load > sim.powCap() * .85 && can('power') ? 'Power is nearly full' : load > sim.coolCap() * .8 && can('cooler') ? 'Racks are overheating' : room > 0 && [1, 2, 3, 4, 5].some(t => can('card' + t) && sim.gain('card' + t) > 0) ? room + (room > 1 ? ' empty slots' : ' empty slot') + ' to fill' : room <= 0 && can('rack') ? 'You can afford a rack' : ['racklv', 'desk', 'tune'].some(can) ? 'An upgrade is in reach' : '';
  if (sim.hash() && !i.trip) { let b = S.mine; HESim.COIN.forEach((_, k) => { if (sim.rate(k) > sim.rate(b)) b = k; }); A.koin = sim.rate() < 0 ? sim.coin().n + ' is losing money' : sim.news() ? HESim.COIN[sim.news().c].n + ' ' + may(sim.news()) : sim.rel() > 2.5 && S.coins > 0 ? 'The price is high, sell now' : sim.rate(b) - sim.rate() > sim.hash() * .6 ? HESim.COIN[b].n + ' pays more now' : ''; }
  A.album = sim.spares() > 4 && sim.got() < 24 ? 'You have spares to swap' : '';
  A.pindah = sim.worth() && S.seen !== S.runs + 1 ? 'You can sell the company' : can('move') ? 'You can afford the ' + HELayout[S.stage + 1].name.toLowerCase() : ''; A.tes = sim.live() && sim.grade() > (S.gr[S.stage] || 0) ? 'A better grade is waiting' : ''; return A;
};
let al = {}; const dots = () => { al = alerts(); $('pcb').classList.toggle('new', Object.values(al).some(Boolean)); if (pc) pcEl.querySelectorAll('[data-site], [data-app]').forEach(b => b.classList.toggle('new', !!al[b.dataset.site || b.dataset.app])); };
// gambar meja = foto ruangan pemain sendiri, diperbarui saat rig berubah
let wpK = '', wp = ''; const wallpaper = () => { const k = [S.runs, S.stage, S.racks.length, cardN(), S.rackLv, S.desk, Math.floor(hour() / 6)].join(); if (k !== wpK) { wpK = k; wp = roomShot(1280, 720).toDataURL('image/jpeg', .82); } return wp; };
const saveTx = () => ({ ok: 'Saved online', wait: 'Connecting', err: 'Offline, saved on this device', off: 'Saved on this device' })[cloud.st.state];
const appTx = { toko: () => { const w = !S.racks.some(r => r.c.some(c => !c)), c = sim.cost('rack'); return S.boxes.length ? 'Delivery at the door' : S.ways.length ? 'Delivery in ' + left(S.ways[0].eta) : w && c ? 'Next rack ' + fmt(c) : 'Cards from $25'; }, koin: () => sim.coin().n + ', ' + sgn(sim.rate() * 15) + '/h', pindah: () => S.stage < 2 ? HELayout[S.stage + 1].name + ', ' + fmt(HESim.MOVEC[S.stage]) : sim.worth() ? cityN(S.runs + 1) + ' is waiting' : 'You have the biggest place', tes: () => { const n = 5 - sim.checks().filter(c => c[1]).length; return n ? n + (n > 1 ? ' fixes' : ' fix') + ' needed' : 'Ready for an S grade'; }, album: () => sim.got() + ' of 24 cards', papan: () => '#' + sim.place() + ' of ' + (HESim.RIVALS.length + 1), simpan: saveTx };
let testing = 0;
function board() { // house rigs, online players and you, by total earned
  const on = cloud.st.board.filter(r => !r.me).map(r => ({ n: r.name, e: r.earned, g: r.grade, p: r.stage, id: r.id })), me = { n: cloud.name || 'You', e: S.earned, g: S.gr[S.stage], p: S.stage, me: 1 };
  return [...HESim.RIVALS.map((r, i) => ({ n: r[0], e: r[1], house: 1, i })), ...on, me].sort((a, b) => b.e - a.e || (a.me ? 1 : -1));
}
const PAGES = {
  home(pg) {
    pg.innerHTML = '<div class="home"><div class="apps">' + APPS.map(([k, i]) => `<button data-app="${k}"><span class="im"><img alt="" src="${shotOf(i)}"><i class="dot"></i></span><b>${SITES[k].t}</b><span class="s"></span></button>`).join('') + '</div><div class="wid"><div class="ck"></div><div class="dt"></div><dl><div><dt class="cn1"></dt><dd class="nh"></dd></div><div><dt>Today</dt><dd class="nt"></dd></div></dl><div class="nxt"><b></b><p></p></div></div></div>';
    pg.querySelectorAll('[data-app]').forEach(b => b.onclick = () => { site = b.dataset.app; sfx.ui(); shop(); });
  },
  tes(pg) {
    pg.innerHTML = '<div class="tst"><div class="res"><div class="let"></div><p></p><button class="go">Run the test</button></div><div class="chk">' + sim.checks().map(c => `<div class="row"><i></i><b>${c[0]}</b><span></span></div>`).join('') + '</div></div>';
    const let0 = pg.querySelector('.let'), note = pg.querySelector('.res p'), go = pg.querySelector('.go'), rows = [...pg.querySelectorAll('.row')], show = (r, c, on) => { r.className = 'row ' + (on ? c[1] ? 'yes' : 'no' : ''); r.lastChild.textContent = on ? c[2] : ''; }; testing++;
    const g0 = S.gr[S.stage]; let0.textContent = g0 ? HESim.LETTER[g0] : '?'; note.textContent = g0 ? 'Best grade in the ' + HELayout[S.stage].name.toLowerCase() : 'Five checks. Pass them all for an S.'; if (g0) sim.checks().forEach((c, i) => show(rows[i], c, true));
    go.onclick = () => { audio(); const id = ++testing, C = sim.checks(); go.disabled = true; go.textContent = 'Testing'; let0.className = 'let run'; note.textContent = ''; rows.forEach((r, i) => show(r, C[i], false)); let i = 0;
      const next = () => { if (id !== testing || pc !== 2 || site !== 'tes') return; if (i < 5) { const c = C[i]; show(rows[i], c, true); c[1] ? sfx.tick(i) : sfx.no(); let0.textContent = C.slice(0, ++i).filter(x => x[1]).length + '/5'; return setTimeout(next, 520); }
        const { g, pay } = sim.test(); let0.textContent = HESim.LETTER[g]; let0.className = 'let hit' + (g > 4 ? ' s' : ''); note.textContent = pay ? 'New best grade, +' + fmt(pay) : g > 4 ? 'Perfect rig' : 'Fix the red ones and test again'; g > 4 ? sfx.win() : pay ? sfx.big() : sfx.goal(); if (g > 4 && !calm) confetti(pg); go.disabled = false; go.textContent = 'Test again'; save(); }; setTimeout(next, 450); };
  },
  album(pg) {
    pg.innerHTML = '<div class="alb"><div class="hd"><div><h2></h2><p class="sub"></p></div></div><div class="sets">' + HECards.SET.map((g, i) => { const n = [1, 2, 3, 4, 5, 6].filter(k => S.col[i * 6 + k]).length; return `<section class="${n > 5 ? 'done' : ''}"><div class="sh"><b>${g.n}</b><span>${n > 5 ? 'Complete' : n + '/6'}</span></div><p>${g.b}${n > 5 ? '' : ' when complete'}</p><div class="cs">${g.c.map((c, j) => { const id = i * 6 + j + 1, q = S.col[id]; return `<button class="tcw" data-c="${id}" ${q ? '' : 'disabled'}>${q ? HECards.face(id, 'mini') + (q > 1 ? `<i class="q">x${q}</i>` : '') : `<div class="tc no"><em>${id}</em><b>${c[0]}</b></div>`}</button>`; }).join('')}</div></section>`; }).join('') + '</div></div>';
    pg.querySelectorAll('[data-c]').forEach(b => b.onclick = () => bigCard(+b.dataset.c));
  },
  papan(pg) {
    pg.innerHTML = '<div class="top10"><div class="hd"><div><h2>Top rigs</h2><p class="sub"></p></div><button class="go shr">Share my rig</button></div><ol></ol></div>'; const B = board(), at = B.findIndex(r => r.me), up = B[at - 1], ol = pg.querySelector('ol');
    pg.querySelector('.sub').textContent = up ? fmt(up.e - S.earned) + ' more and you pass ' + up.n : 'Nobody is ahead of you';
    B.forEach((r, i) => { const li = document.createElement('li'); if (r.me) li.className = 'me'; [i + 1, r.n + (r.me && cloud.name ? ' (you)' : ''), r.house ? 'House rig' : HELayout[r.p] ? HELayout[r.p].name : '', r.g ? HESim.LETTER[r.g] : '', fmt(r.e)].forEach(x => { const e = document.createElement('span'); e.textContent = x; li.append(e); }); if (!r.me) { const b = document.createElement('button'); b.className = 'go vis'; b.textContent = 'Visit'; b.setAttribute('aria-label', 'Visit ' + r.n); b.onclick = async () => { sfx.ui(); if (r.house) return goGuest(HESim.house(r.i)); b.disabled = true; const g = await cloud.visit(r.id); b.disabled = false; g ? goGuest(g) : toast('That rig is not open right now'); }; li.append(b); } else li.append(document.createElement('span')); ol.append(li); }); pg.querySelector('.shr').onclick = shareCard;
    if (at > 6) requestAnimationFrame(() => pg.scrollTop = ol.children[at].offsetTop - pg.clientHeight / 2);
  },
  tamu(pg) {
    pg.innerHTML = '<div class="visit"><canvas></canvas><span class="drag"></span><button class="fwd" aria-label="Walk forward">Walk</button></div><div class="deal"><div class="d"><b></b><span></span></div><button class="go">Back to Top rigs</button></div>'; const g = guest, n = g.racks.reduce((a, r) => a + r.c.filter(Boolean).length, 0);
    pg.querySelector('.d b').textContent = g.name; pg.querySelector('.d span').textContent = HELayout[g.stage].name + (g.runs ? ' in ' + cityN(g.runs) : '') + ', ' + n + (n === 1 ? ' card, ' : ' cards, ') + (g.grade ? 'grade ' + HESim.LETTER[g.grade] + ', ' : '') + fmt(g.earned) + ' earned' + (g.tune ? ', tuning level ' + g.tune : '') + (g.stars ? ', ' + starTx(g.stars) : '');
    pg.querySelector('.go').onclick = () => { site = 'papan'; sfx.ui(); shop(); }; look360(pg); visit(g.stage, g);
  },
  simpan(pg) {
    const on = cloud.st.state !== 'off', n = S.racks.reduce((a, r) => a + r.c.filter(Boolean).length, 0); pg.innerHTML = `<div class="acc"><div class="me" style="background-image:linear-gradient(rgba(14,18,21,0) 30%,rgba(14,18,21,.85)),url(${wallpaper()})"><b>${HELayout[S.stage].name} in ${cityN()}</b><span>Day ${sim.day() + 1}${S.stars ? ', ' + starTx(S.stars) + ', +' + S.stars * HESim.STAR * 100 + '% output' : ''}</span></div><dl><div><dt>Earned in total</dt><dd>${fmt(S.earned)}</dd></div><div><dt>Rank</dt><dd>#${sim.place()}</dd></div><div><dt>Racks</dt><dd>${S.racks.length}</dd></div><div><dt>Cards</dt><dd>${n}</dd></div></dl><h2>${saveTx()}</h2>` + (on ? '<p class="sub">Your game saves by itself, every minute and when you leave.</p><label>Name on the Top rigs board<div><input class="nm" maxlength="14" placeholder="Leave empty to stay off the board" autocomplete="off"><button class="go">Save name</button></div></label><label>Save code<div><input class="cd" readonly><button class="go">Copy</button></div></label><p class="sub">Anyone with this code can open your save, so keep it to yourself. Enter it on another device to continue there.</p><label>Continue with a code<div><input class="in" maxlength="24" placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off"><button class="go">Load</button></div></label><button class="del">Delete online save</button>' : cloud.st.web ? '<p class="sub">Online saving is off.</p><button class="go tn">Save online</button>' : '<p class="sub">Progress stays in this browser. Play the online version to save it to a code and to see friends on the board.</p>') + (S.cat ? `<div class="catn"><b>Your cat</b><div><input maxlength="12" aria-label="Name of your cat" autocomplete="off"><button class="go">Save name</button></div><p class="sub">Petted ${S.cat.p === 1 ? 'once' : S.cat.p + ' times'}. Brings one present a day.</p></div>` : '') + '</div>'; if (S.cat) { const e = pg.querySelector('.catn input'); e.value = S.cat.n; pg.querySelector('.catn .go').onclick = () => { S.cat.n = e.value.replace(/\s+/g, ' ').trim().slice(0, 12) || 'Miso'; e.value = S.cat.n; save(); toast('Your cat is called ' + S.cat.n); }; }
    const q = x => pg.querySelector(x); if (!on) { if (q('.tn')) q('.tn').onclick = () => cloud.on(); return; } q('.nm').value = cloud.name; q('.cd').value = cloud.code; const [a, b, c] = pg.querySelectorAll('label .go');
    a.onclick = async () => { await cloud.rename(q('.nm').value); toast(cloud.st.state !== 'ok' ? 'Could not reach the save server' : cloud.name ? 'You are on the board as ' + cloud.name : 'You are off the board'); }; b.onclick = () => { q('.cd').select(); (navigator.clipboard ? navigator.clipboard.writeText(cloud.code) : Promise.reject()).then(() => toast('Code copied'), () => toast('Press Ctrl+C to copy')); }; c.onclick = async () => { const e = await cloud.use(q('.in').value); toast(e || 'Save loaded'); };
    let d = 0; q('.del').onclick = async () => { if (Date.now() - d > 4000) { d = Date.now(); return toast('Click again to delete the online copy'); } toast(await cloud.forget() ? 'Online save deleted. This device keeps its copy' : 'Could not reach the save server'); };
  }
};
function confetti(pg) { for (let i = 0; i < 44; i++) { const e = document.createElement('i'); e.className = 'cf'; e.style.cssText = `left:${20 + Math.random() * 25}%;--x:${R(260)}px;--y:${160 + Math.random() * 260}px;--r:${R(700)}deg;background:${['#f2bd3d', '#e07a2c', '#3f8fe0', '#5cc998', '#fff'][i % 5]};animation-delay:${Math.random() * .12}s`; pg.append(e); setTimeout(() => e.remove(), 2200); } }
function shop(quiet) {
  const pg = pq('.page'); pcBtn = {}; pcC = null; if (!quiet) pq('.desk').style.backgroundImage = 'linear-gradient(rgba(14,18,21,.3), rgba(14,18,21,.5)), url(' + wallpaper() + ')'; if (!pcEl._ic) { pcEl._ic = 1; APPS.forEach(([k, i]) => pcEl.querySelector('[data-site=' + k + '] img').src = shotOf(i)); pq('.bar button').onclick = () => { site = 'home'; sfx.ui(); shop(); }; } { const k = site === 'tamu' ? 'papan' : site, a = APPS.find(x => x[0] === k); if (a) { pq('.bar img').src = shotOf(a[1]); pq('.bar b').textContent = SITES[k].t; } } dots(); pcEl.dataset.on = site; pcEl.querySelectorAll('[data-site]').forEach(b => b.classList.toggle('on', b.dataset.site === (site === 'tamu' ? 'papan' : site))); if (!quiet) pg.scrollTop = 0; if (PAGES[site]) { if (quiet && site === 'simpan' && pg.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return; PAGES[site](pg); if (site === 'papan' && !quiet) cloud.top(); return shopUp(); }
  if (site === 'koin') {
    pg.innerHTML = '<div class="trade"><div class="l"><div class="hp"><b class="when"></b><span class="tar"></span></div><div class="cn th"><span>Coin</span><span>Last 3 hours</span><span>Price</span><span>Per hour</span><span></span></div>' + HESim.COIN.map((c, k) => `<div class="cn" data-coin="${k}"><div><b>${c.n}</b><span>${c.d}</span></div><canvas></canvas><span class="p num"></span><span class="h num"></span><button class="go">Mine</button></div>`).join('') + '<div class="low"><div class="bigc"><div><b></b><span></span></div><canvas></canvas></div><div class="nws"></div></div></div><div class="side"><dl><div><dt>You hold</dt><dd class="own"></dd></div><div><dt>Sold today</dt><dd class="in"></dd></div><div><dt>Power today</dt><dd class="pw"></dd></div><div><dt>Today</dt><dd class="td"></dd></div><div><dt>Yesterday</dt><dd class="yd"></dd></div></dl><div class="wk"><span>Last 7 days</span><canvas></canvas></div><div class="tip"></div><button class="go sel"></button></div></div>';
    pcC = [...pg.querySelectorAll('[data-coin]')]; pcC.forEach((e, k) => { e.querySelector('.go').onclick = ev => { ev.stopPropagation(); audio(); sim.mine(k); pick7 = k; shopUp(); }; e.onclick = () => { pick7 = k; sfx.ui(); shopUp(); }; }); pick7 = S.mine; pg.querySelector('.sel').onclick = () => { if (!sim.sell()) toast('No coins yet'); shopUp(); }; return shopUp(); }
  if (site === 'pindah') {
    pg.innerHTML = '<div class="visit"><canvas></canvas><span class="drag"></span><button class="fwd" aria-label="Walk forward">Walk</button></div><div class="places">' + HELayout.map((l, i) => `<button data-place="${i}"><b>${l.name}</b><span>${i < S.stage ? 'Moved out' : i === S.stage ? 'You are here' : fmt(HESim.MOVEC[i - 1])}</span></button>`).join('') + `<button data-place="3"><b>${cityN(S.runs + 1)}</b><span>New city</span></button>` + '</div><div class="deal"><span class="d"></span><button class="go"></button></div>';
    look360(pg);
    pg.querySelectorAll('[data-place]').forEach(b => b.onclick = () => { sfx.ui(); visit(+b.dataset.place); shopUp(); }); let sure = 0; pg.querySelector('.go').onclick = () => { if (tour.i < 3) return order('move', 1); audio(); if (Date.now() - sure > 4000) { sure = Date.now(); return toast('This sells every rack and card. Click again to go'); } leave(); }; visit(sim.worth() ? 3 : Math.min(2, S.stage + 1)); if (sim.worth()) S.seen = S.runs + 1; return shopUp(); }
  pg.innerHTML = `<div class="store"><nav>${AISLES.map(a => `<button data-aisle="${a[0]}">${a[1]}</button>`).join('')}</nav><div class="shelves"><div class="way"><span class="wt"></span><span class="road"><i>${line('M2 6h12v10H2zM14 9h4.5L22 12.5V16h-8M6 16a2 2 0 1 0 4 0a2 2 0 1 0-4 0M16 16a2 2 0 1 0 4 0a2 2 0 1 0-4 0')}</i></span><b class="num"></b><button class="go rush"></button></div>${AISLES.map(a => `<section data-sec="${a[0]}"><h2>${a[1]}</h2><p class="sub">${a[2]}</p><div class="grid"></div></section>`).join('')}</div></div>`;
  pg.querySelector('.rush').onclick = () => { audio(); sim.rush(); shopUp(); };
  AISLES.forEach(a => { const gr = pg.querySelector('[data-sec=' + a[0] + '] .grid'); a[3].forEach(k => {
    const c = k.startsWith('card') && sim.CARD[+k[4]], e = document.createElement('div'); e.className = 'item'; e.dataset.k = k;
    e.innerHTML = `<div class="ph"><img alt="" src="${shotOf(k)}"><i class="own"></i><i class="best">Best payback</i></div><b>${c ? c.n : TX[k][0]}</b><span class="ba num">${c ? '<strong>' + c.h + 'x</strong> output, ' + c.w + ' W' : ''}</span><span class="d"></span><div class="buy"><span class="pr num"></span>${c ? '<button class="go six">Buy 6</button>' : ''}<button class="go one">Buy</button></div>`;
    const six = e.querySelector('.six'), one = e.querySelector('.one'); one.onclick = () => order(k, 1); if (six) six.onclick = () => order(k, 6); gr.append(e); pcBtn[k] = { e, one, six, c, d: e.querySelector('.d'), pr: e.querySelector('.pr'), ba: BA[k] ? e.querySelector('.ba') : null };
  }); });
  const nav = pg.querySelector('nav'), secs = [...pg.querySelectorAll('section')], top = x => x.offsetTop - (nav.offsetWidth > pg.clientWidth * .6 ? nav.offsetHeight : 0), mark = k => nav.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.aisle === k)), jump = (k, smooth) => { const q = secs.find(x => x.dataset.sec === k); pg.scrollTo({ top: k === 'cards' ? 0 : top(q), behavior: smooth && !calm ? 'smooth' : 'auto' }); mark(k); hold = performance.now() + 700; }; let hold = 0;
  nav.querySelectorAll('button').forEach(b => b.onclick = () => { sfx.ui(); jump(b.dataset.aisle, true); });
  pg.onscroll = () => { if (site !== 'toko' || performance.now() < hold) return; const end = pg.scrollTop + pg.clientHeight > pg.scrollHeight - 4; let k = secs[0]; for (const x of secs) if (top(x) <= pg.scrollTop + 60) k = x; mark((end ? secs[secs.length - 1] : k).dataset.sec); };
  shopUp(); mark('cards'); if (aisle) { jump(aisle); aisle = null; }
}
// tur 3D: dunia kedua, digambar di kanvas utama lalu disalin ke halaman
let tour = null, guest = null;
const goGuest = g => { guest = g; site = 'tamu'; shop(); };
function look360(pg) { // geser untuk menengok, WASD atau tombol Walk untuk jalan
  const c = pg.querySelector('canvas'), f = pg.querySelector('.fwd'), t = pg.querySelector('.drag'); t.textContent = fing ? 'Drag to look, hold Walk to move' : 'Drag to look, WASD to walk'; let g = null;
  c.onpointerdown = e => { c.setPointerCapture(e.pointerId); g = { x: e.clientX, y: e.clientY }; tour.idle = -4; t.style.opacity = 0; };
  c.onpointermove = e => { if (!g) return; tour.yaw -= (e.clientX - g.x) * .005 * set.look; tour.pitch = clamp(tour.pitch - (e.clientY - g.y) * .004 * set.look * (set.inv ? -1 : 1), -.9, .8); g = { x: e.clientX, y: e.clientY }; tour.idle = -4; }; c.onpointerup = c.onpointercancel = () => g = null;
  f.onpointerdown = e => { f.setPointerCapture(e.pointerId); tour.go = 1; }; f.onpointerup = f.onpointercancel = f.onlostpointercapture = () => tour.go = 0; f.oncontextmenu = e => e.preventDefault();
}
function visit(i, who) {
  const sell = i === 3, own0 = sell ? { racks: [{ p: 2, c: [{ t: 1 }] }], rackLv: 1, desk: 1, cool: 0 } : who || S, town = (sell ? S.runs + 1 : who ? who.runs || 0 : S.runs) % 4; if (sell) { who = own0; i = 0; }
  if (!tour) { const c = new T3.PerspectiveCamera(72, 2, .05, 120); c.rotation.order = 'YXZ'; tour = { sc: new T3.Scene(), cam: c, t: 0 }; tour.world = HEWorld.create(TL, { scene: tour.sc }); tour.g = new T3.Group(); tour.sc.add(tour.g); }
  const l = HELayout[i], t = tour; t.i = sell ? 3 : i; t.go = 0; t.fans = []; t.yaw = l.spawn.ry + [.35, .5, .3][i]; t.pitch = -.06; t.idle = 0; t.world.stage(i, town); t.g.clear(); t.cam.position.set(...[[1.9, 1.6, 1.5], [3.4, 1.7, 2.7], [1.3, 1.8, 7.2]][i]);
  const by = {}, put = (g, o) => { g.position.set(o.x, o.y || 0, o.z); g.rotation.y = o.ry || 0; t.g.add(g); g.updateMatrixWorld(true); return g; };
  l.racks.forEach((o, n) => { const own = own0.racks[n]; if (!own) { if (who) return; const w = new T3.LineSegments(new T3.EdgesGeometry(new T3.BoxGeometry(1.44, 2.05, .56)), new T3.LineBasicMaterial({ color: '#ffc93c', transparent: true, opacity: .5 })); put(w, { ...o, y: 1.04 }); return; } const g = put(models.rack(own0.rackLv), o); own.c.forEach((c, j) => { if (c) (by[c.t + '-' + look(c)] ||= []).push(g.matrixWorld.clone().multiply(new T3.Matrix4().makeTranslation(g.userData.slots[j].x, g.userData.slots[j].y, g.userData.slots[j].z))); }); });
  for (const k in by) { const kv = +k.slice(2), p = models.cardParts(+k[0], kv), L0 = by[k], mk = (geo, mat, off, fan) => { const m = new T3.InstancedMesh(geo, mat, L0.length); m.frustumCulled = false; L0.forEach((x, n) => m.setMatrixAt(n, off ? x.clone().multiply(new T3.Matrix4().makeTranslation(off.x, off.y, off.z)) : x)); t.g.add(m); if (fan) t.fans.push({ m, b: L0.map(x => x.clone().multiply(new T3.Matrix4().makeTranslation(off.x, off.y, off.z))) }); }; mk(p.body.geometry, p.body.material); mk(p.led.geometry, new T3.MeshBasicMaterial({ color: lit(+k[0], kv), toneMapped: false })); p.pivots.forEach(v => mk(p.fan.geometry, p.fan.material, v, true)); }
  put(models.desk(own0.desk), l.desk); put(models.breaker(), l.breaker); if (own0.cool && i) put(models.cooler(clamp(own0.cool, 2, 4)), l.ac); if (who && who.cat) { const c = put(models.cat(who.cat.c), { ...front(l.racks[0], .8), ry: l.racks[0].ry }); c.userData.up.visible = false; c.userData.nap.visible = true; } if (who && who.robot) put(models.robot(), { x: l.delivery.x + .9, z: l.delivery.z - .3 });
  { const on = l.racks.filter((_, n) => own0.racks[n] && (own0.racks[n].p ?? 2) > 1), add = (g, m, x, y, z, h = 1) => { const q = new T3.InstancedMesh(g, m, on.length || 1), f = new T3.Matrix4().makeTranslation(x, y, z).multiply(new T3.Matrix4().makeScale(1, h, 1)); q.count = on.length; q.frustumCulled = false; on.forEach((o, n) => q.setMatrixAt(n, new T3.Matrix4().makeRotationY(o.ry).setPosition(o.x, 0, o.z).multiply(f))); t.g.add(q); }; add(boxG, boxM, 0, 2.34, .17); add(pipeG, pipeM, 0, 2.4, .17, l.h - 2.4); for (const k of [0, 1]) { add(wireGeo(k), cabM[k], 0, 0, 0); add(plugG, cabM[k], PORT[k][0], 2.22, .2); } }
  { const B = [], rect = (o, w, d) => B.push(Math.abs(Math.sin(o.ry)) > .5 ? [o.x, o.z, d / 2, w / 2] : [o.x, o.z, w / 2, d / 2]); own0.racks.forEach((_, n) => l.racks[n] && rect(l.racks[n], 1.5, .62)); rect(l.desk, 1.5, .75); B.push(...(l.solid || [])); t.solid = (x, z) => Math.abs(x) > l.x - .35 || Math.abs(z) > l.z - .35 || B.some(b => Math.abs(x - b[0]) < b[2] + .32 && Math.abs(z - b[1]) < b[3] + .32); }
  ren.shadowMap.needsUpdate = true; t.t = 0;
  pq('.page').querySelectorAll('[data-place]').forEach(b => b.classList.toggle('on', +b.dataset.place === t.i));
}
function tourStep(dt) {
  if ((site !== 'pindah' && site !== 'tamu') || pc !== 2 || !tour) return;
  { const f = (keys.w || keys.arrowup || tour.go ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0), a = (keys.d ? 1 : 0) - (keys.a ? 1 : 0), y = tour.yaw, q = tour.cam.position; if (keys.arrowleft) tour.yaw += dt * 1.9; if (keys.arrowright) tour.yaw -= dt * 1.9; if (f || a || keys.arrowleft || keys.arrowright) { tour.idle = -4; tour.t = 0; const m = 2.8 * dt / (Math.hypot(f, a) || 1), x = q.x + (a * Math.cos(y) - f * Math.sin(y)) * m, z = q.z + (-a * Math.sin(y) - f * Math.cos(y)) * m; if (!tour.solid(x, q.z)) q.x = x; if (!tour.solid(q.x, z)) q.z = z; } }
  if ((tour.t -= dt) > 0) return; const c = pq('.visit canvas'); if (!c || !c.clientWidth) return; tour.t = .03; tour.idle += .033; if (tour.idle > 0 && !calm) tour.yaw += .0032; if (tour.idle < 0) tour.t = 0;
  const w = Math.min(cv.width, Math.round(c.clientWidth * Math.min(1.5, devicePixelRatio))), h = Math.min(cv.height, Math.round(w * c.clientHeight / c.clientWidth)), px = ren.getPixelRatio(); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  tour.cam.aspect = c.clientWidth / c.clientHeight; tour.cam.fov = tour.cam.aspect < 1.2 ? 80 : 62; tour.cam.updateProjectionMatrix(); tour.cam.rotation.set(tour.pitch, tour.yaw, 0); (tour.fans || []).forEach(({ m, b }, n) => { mB.makeRotationZ(time * 15 * (n % 2 ? 1 : -1)); b.forEach((x, k) => m.setMatrixAt(k, mA.multiplyMatrices(x, mB))); m.instanceMatrix.needsUpdate = true; }); tour.world.update(time, .033, { power: 1, heat: 0, moon: 0, load: S.racks.length / 24 + .2, hue: '#6fb4d8', day: .9 });
  ren.setViewport(0, 0, w / px, h / px); ren.render(tour.sc, tour.cam); c.getContext('2d').drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h); ren.setViewport(0, 0, app.clientWidth, app.clientHeight);
}
// kartu pamer: ruangan pemain dipotret dari sudut tetap, lalu diberi nama, nilai, dan angka
function roomShot(W, H) {
  const i = S.stage, k = document.createElement('canvas'); k.width = W; k.height = H; const c = new T3.PerspectiveCamera([70, 66, 62][i], W / H, .05, 200); c.rotation.order = 'YXZ'; c.position.set(...[[2.3, 1.55, 1.9], [4.2, 1.7, 3.1], [0, 1.9, 6.4]][i]); c.rotation.set(-.07, [.42, .5, .12][i], 0);
  const hid = [cam, mark, ...(pad ? [pad] : [])].map(o => [o, o.visible]); hid.forEach(x => x[0].visible = false); ren.setPixelRatio(1); ren.setSize(W, H, false); ren.render(sc, c); k.getContext('2d').drawImage(cv, 0, 0, W, H); hid.forEach(x => x[0].visible = x[1]); fit(); ren.render(sc, cam); return k;
}
function drawCard() {
  const W = 1200, H = 630, i = S.stage, k = roomShot(W, H), g = k.getContext('2d');
  const sh = g.createLinearGradient(0, 330, 0, H); sh.addColorStop(0, 'rgba(12,15,17,0)'); sh.addColorStop(1, 'rgba(12,15,17,.92)'); g.fillStyle = sh; g.fillRect(0, 330, W, H - 330);
  const F = (z, w = 600) => g.font = w + ' ' + z + 'px Bahnschrift, "DIN Alternate", "Roboto Condensed", sans-serif', gr = S.gr[i]; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 10; g.fillStyle = '#fff'; F(58, 700); g.fillText(cloud.name ? cloud.name + "'s " + HELayout[i].name.toLowerCase() : 'My ' + HELayout[i].name.toLowerCase(), 48, 520);
  F(30); g.fillStyle = '#d9dee1'; g.fillText([fmt(S.earned) + ' earned', cardN() + (cardN() === 1 ? ' card' : ' cards'), '#' + sim.place() + ' on the board'].join('     '), 48, 574); F(26, 700); g.fillStyle = GOLD; g.fillText('HASH EMPIRE', 48, 66); g.textAlign = 'right'; if (gr) { F(170, 700); g.fillText(HESim.LETTER[gr], W - 48, 584); }
  if (cloud.st.web) { F(24); g.fillStyle = '#fff'; g.fillText(location.host, W - 48, 66); } return k;
}
function shareCard() {
  sfx.ui(); const k = drawCard(), web = cloud.st.web, open = cloud.name && cloud.st.id, link = web ? location.origin + '/' + (open ? '?rig=' + cloud.st.id : '') : '', q = dlgOn(`<h3>Share my rig</h3><img alt="Picture of your rig">${web ? `<p>${open ? 'The link opens your rig, so friends can walk around in it.' : 'Choose a name in Save first, and the link will open your rig in 3D.'}</p>` : ''}<div class="f"><button class="ok pl">Close</button><button class="cp">Copy picture</button>${web ? '<button class="ln">Copy link</button>' : ''}<button class="sv">Save picture</button></div>`), note = (b, t) => { const o = b.textContent; b.textContent = t; setTimeout(() => b.textContent = o, 1600); };
  dlg.firstChild.classList.add('wide'); q('img').src = k.toDataURL('image/jpeg', .85); const blob = new Promise(r => k.toBlob(r, 'image/png')), file = b => new File([b], 'hash-empire.png', { type: 'image/png' });
  q('.cp').onclick = e => { try { navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]).then(() => note(e.target, 'Copied'), () => note(e.target, 'Not allowed here')); } catch (x) { note(e.target, 'Not allowed here'); } };
  if (web) q('.ln').onclick = e => navigator.clipboard.writeText(link).then(() => note(e.target, 'Copied'), () => note(e.target, 'Not allowed here'));
  blob.then(b => { const sv = q('.sv'); if (!sv) return; if (fing && navigator.canShare && navigator.canShare({ files: [file(b)] })) { sv.textContent = 'Share'; sv.onclick = () => navigator.share({ files: [file(b)], text: 'My rig in Hash Empire ' + link }).catch(() => {}); return; } sv.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'hash-empire.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }; });
}
function order(k, n) {
  audio(); let c = 0; while (c < n && sim.buy(k)) c++; if (!c || k === 'move') return; const box = k.startsWith('card') || k === 'mystery';
  toast(box ? (c > 1 ? c + ' cards' : 'Order') + ' placed, at your door in ' + left(S.ways[S.ways.length - 1].eta) : doneTx[k]); if (box) shopUp(); else { const y = pq('.page').scrollTop; shop(); pq('.page').scrollTop = y; pq('.page').onscroll(); }
}
function shopUp() {
  if (!pc) return; txt(pq('.cash'), fmt(S.cash)); txt(pq('.tm b'), clock()); txt(pq('.tm span'), sim.date().s);
  if (site === 'album') { const n = sim.got(), k = sim.spares(); txt(pq('.alb h2'), n === 24 ? 'Every card found' : n + ' of 24 cards'); txt(pq('.alb .sub'), n === 24 ? 'Bonus for all of them: ' + HESim.ALLB : 'Packs are sold at Card Corner, across the street. ' + (k ? k + (k > 1 ? ' spares' : ' spare') + ', 5 of them get you any card you miss. ' : '') + 'All 24 give ' + HESim.ALLB); return; }
  if (PAGES[site]) { if (site === 'home') { const g = sim.goal(); pcEl.querySelectorAll('[data-app]').forEach(b => txt(b.lastChild, al[b.dataset.app] || appTx[b.dataset.app]())); if (pq('.ck')) { const nt = S.led.in - S.led.pw, v = sim.rate() * 15; txt(pq('.cn1'), sim.info().trip ? 'No power' : 'Mining ' + sim.coin().n); txt(pq('.nh'), sgn(v) + '/h'); pq('.nh').className = 'nh ' + (v < 0 ? 'neg' : 'pos'); txt(pq('.nt'), sgn(nt)); pq('.nt').className = 'nt ' + (nt < 0 ? 'neg' : 'pos'); const D = sim.date(); txt(pq('.ck'), clock()); txt(pq('.dt'), D.s + ' ' + D.y); txt(pq('.nxt b'), g ? g[0] : 'All goals done'); txt(pq('.nxt p'), g ? tapTx(g[3]) : ''); } } return; }
  if (site === 'koin') {
    const q = s => pq('.page ' + s), i = sim.info(), c = sim.coin(), D = sim.date(), wk = sim.tariff() < 1, idle = !sim.hash(), pm = (e, v) => { txt(e, sgn(v)); e.classList.toggle('neg', v < 0); e.classList.toggle('pos', v > 0); }; txt(q('.when'), D.s + ' ' + D.y + ', ' + clock()); txt(q('.tar'), wk ? 'Weekend, power is half price' : 'Power is half price at the weekend');
    pcC.forEach((e, k) => { const on = k === S.mine, b = e.querySelector('.go'); e.classList.toggle('on', on); e.classList.toggle('sel7', k === pick7); spark(e.querySelector('canvas'), k); txt(e.querySelector('.p'), prc(S.px[k])); if (idle) { txt(e.querySelector('.h'), i.trip ? 'No power' : 'Rig is off'); e.querySelector('.h').className = 'h num'; } else pm(e.querySelector('.h'), sim.rate(k) * 15); txt(b, on ? 'Mining' : 'Mine'); b.disabled = on; });
    { const c7 = HESim.COIN[pick7]; txt(q('.bigc b'), c7.n + ' ' + prc(S.px[pick7])); txt(q('.bigc span'), 'Usual price ' + prc(c7.p)); spark(q('.bigc canvas'), pick7, true); week(q('.wk canvas')); }
    { const N = S.news, key = N.map(n => n.t + '.' + n.r).join() + '|', e = q('.nws'); if (e._k !== key) { e._k = key; e.innerHTML = '<h3>Coin news</h3>' + (N.length ? N.map(n => `<div class="${['wait', 'yes', 'no'][n.r]}"><b>${HESim.STORY[n.c][n.up ? 0 : 1][n.x]}</b><span>${HESim.SRC[n.s].n}, ${HESim.SRC[n.s].d}</span><i>${n.r ? n.r < 2 ? 'Came true' : 'Was wrong' : HESim.COIN[n.c].n + ' ' + may(n) + ' soon'}</i></div>`).join('') : '<p>Stories appear here shortly before a price moves. Some are only rumours.</p>'); } }
    txt(q('.own'), (S.coins < 100 ? S.coins.toFixed(1) : num(Math.floor(S.coins))) + ' ' + c.n); txt(q('.in'), fmt(S.led.in)); txt(q('.pw'), fmt(S.led.pw)); pm(q('.td'), S.led.in - S.led.pw); S.yd ? pm(q('.yd'), S.yd.in - S.yd.pw) : txt(q('.yd'), 'No data');
    { const n = sim.news(); q('.tip').classList.toggle('hot', !!n); if (n) txt(q('.tip'), HESim.STORY[n.c][n.up ? 0 : 1][n.x] + ' (' + HESim.SRC[n.s].n + ', ' + HESim.SRC[n.s].d + ')'); else txt(q('.tip'), i.any === 'moon' && i.evc !== S.mine ? HESim.COIN[i.evc].n + ' is rallying.' : i.ev === 'moon' ? (sim.rel() > 3 ? 'The price is very high. Sell now.' : 'The price is climbing. Hold for now.') : !idle && sim.rate() < 0 ? c.n + ' costs more in power than it earns now.' : 'Switching sells the coins you hold.'); }
    txt(q('.sel'), S.coins > 0 ? 'Sell for ' + fmt(S.coins * S.price * sim.bonus()) : 'No coins yet'); q('.sel').disabled = !(S.coins > 0); return; }
  if (site === 'pindah' && tour.i === 3) { const n = sim.worth(), b = pq('.deal .go'), run = sim.run(), up = HESim.WIN * Math.pow(10, n), pc7 = HESim.STAR * 100; txt(pq('.deal .d'), n ? 'Sell everything for ' + starTx(n) + ': +' + n * pc7 + '% output for good. Trading cards, cat and rank stay.' + (n < 3 ? ' One more star at ' + fmt(up) + '.' : '') : 'Earn ' + fmt(HESim.WIN) + ' here, then sell it all and start again with a star: +' + pc7 + '% output for good. Trading cards, cat and rank stay.'); txt(b, n ? 'Sell the company' : fmt(Math.ceil(up - run)) + ' to go'); b.disabled = !n; return; }
  if (site === 'pindah') { const i = tour.i, l = HELayout[i], next = i === S.stage + 1, p = next ? sim.cost('move') : 0, b = pq('.deal .go'), was = HELayout[S.stage].racks.length; txt(pq('.deal .d'), l.racks.length + ' rack spaces, ' + Math.round(l.x * l.z * 4) + ' m². ' + (i > S.stage ? 'You have ' + was + ' spaces now. Racks and cards move with you.' : i === S.stage ? S.racks.length + ' in use.' : 'Too small for what you run today.')); txt(b, next ? (S.cash < p ? fmt(Math.ceil(p - S.cash)) + ' short' : 'Move for ' + fmt(p)) : i > S.stage ? 'Move to the loft first' : i === S.stage ? 'Your current place' : 'Not available'); b.disabled = !next || S.cash < p; return; }
  { const e = pq('.way'); if (!e) return; const w = S.ways[0], b = e.querySelector('.rush'), c = sim.rushCost(), nm = x => x.k === 'mystery' ? 'Mystery box' : x.n + ' ' + sim.CARD[x.t].n; e.classList.toggle('on', !!w); txt(e.querySelector('.wt'), w ? w.b.map(nm).join(', ') + (S.ways.length > 1 ? ', and another van' : '') : S.boxes.length ? 'Your order is at the door' : 'Nothing on the way'); txt(e.querySelector('b'), w ? left(w.eta) : ''); e.style.setProperty('--p', w ? clamp(1 - w.eta / w.d, 0, 1).toFixed(3) : 0); txt(b, c ? 'Rush for ' + fmt(c) : ''); b.style.display = c ? '' : 'none'; b.disabled = S.cash < c; }
  let top = null, hrs = 1e9; for (const k in pcBtn) { const p = sim.cost(k), g = p !== null && !sim.locked(k) && S.cash >= p ? sim.gain(k) : 0, c = pcBtn[k].c; if (g > 0 && !(c && sim.load() + c.w > sim.powCap()) && p / g < hrs) { hrs = p / g; top = k; } }
  for (const k in pcBtn) { const { e, one, six, c, d, pr, ba } = pcBtn[k], p = sim.cost(k), lock = sim.locked(k), max = p === null, poor = S.cash < p; e.classList.toggle('lock', !!lock); e.classList.toggle('top', k === top);
    if (d) { const own = c ? S.racks.reduce((a, r) => a + r.c.filter(x => x && x.t === +k[4]).length, 0) : 0; const gn = !lock && !max ? sim.gain(k) : null, hr = gn ? p / gn : 0, tight = c && !lock && sim.load() + c.w > sim.powCap(); if (c) txt(e.querySelector('.own'), own ? 'x' + own : ''); d.classList.toggle('good', !!gn && !tight); txt(d, lock ? later(k) : tight ? 'Needs a bigger power panel' : gn === 0 && c ? 'No better than your cards' : gn ? '+' + fmt(gn) + '/h, pays back in ' + (hr < 1 ? 'under 1 h' : hr > 99 ? Math.round(hr / 24) + ' days' : Math.ceil(hr) + ' h') : k === 'rack' && max ? 'No space left, move to a bigger place' : k === 'cooler' ? (max ? 'The best there is' : 'Racks overheat above 80% heat, you are at ' + Math.round(sim.load() / sim.coolCap() * 100) + '%') : k === 'mystery' ? 'May hold a special card with 2x output, or gold with 4x' : TX[k][1]); }
    if (ba) { const h = max || lock ? '' : BA[k](); if (ba._h !== h) ba.innerHTML = ba._h = h; }
    txt(pr, max ? '' : fmt(p)); txt(one, max ? (k === 'mist' || k === 'autosell' || k === 'autoswitch' || k === 'robot' ? 'Active' : k === 'rack' ? 'Full' : 'Maxed out') : lock ? 'Locked' : poor ? fmt(Math.ceil(p - S.cash)) + ' short' : 'Buy'); one.disabled = max || lock || poor; if (six) { six.disabled = lock || S.cash < p * 6; six.style.display = six.disabled ? 'none' : ''; } }
}
pcEl.querySelectorAll('[data-site]').forEach(b => b.onclick = () => { site = b.dataset.site; sfx.ui(); shop(); }); pq('.x').onclick = () => { closePC(); lock(); };
const from = { p: V(0, 0, 0), q: new T3.Quaternion() }, to = { p: V(0, 0, 0), q: new T3.Quaternion() };
function openPC(s) { if (pc || mov) return; pickOn(false); site = s ? 'toko' : 'home'; aisle = s || null; dropCable(); pc = 1; P.path = P.goal = P.look = null; sim.oc(false); if (document.pointerLockElement) document.exitPointerLock(); soft = false; sfx.sit();
  const sm = desk.userData.screen, n = V(0, 0, 0), q = new T3.Quaternion(); sm.updateWorldMatrix(true, false); sm.getWorldPosition(n); sm.getWorldQuaternion(q); const pr2 = sm.geometry.parameters || {}, h = pr2.height || .4, w = pr2.width || .7, tn = Math.tan(cam.fov * Math.PI / 360), d = Math.max(h / 2 / tn, w / 2 / tn / cam.aspect) * 1.04; to.p.copy(n).add(V(0, 0, 1).applyQuaternion(q).multiplyScalar(d)); to.q.copy(q); }
function closePC() { if (!pc) return; pc = 0; pcEl.classList.remove('on'); ship = .7; app.focus({ preventScroll: true }); sfx.sit(); }
const goPC = s => out ? comeIn() : openPC(s);
let ship = 0;
function pcStep(dt) {
  if (toastT > 0 && (toastT -= dt) <= 0) pq('.toast').classList.remove('on');
  pcK = clamp(pcK + (pc ? dt : -dt) * 2.6, 0, 1); if (pc === 1 && pcK >= 1) { pc = 2; shop(); pcEl.classList.add('on'); }
  if (!pc && !out && S.boxes.some(b => b._hold) && (ship -= dt) <= 0) { S.boxes.forEach(b => b._hold = 0); syncBoxes(true); say('Your delivery is by the door', 2.6); if (touch) P.look = V(L.delivery.x, .3, L.delivery.z); sfx.bell(); setTimeout(() => sfx.thud(1), 420); }
}

// ---------- HUD
let scrT = 0, shown = S.cash, hudT = 0; const txt = (e, s) => { if (e._t !== s) { e._t = s; e.textContent = s; } }, gT = document.querySelector('#goal .t'), gR = document.querySelector('#goal .r'), gH = document.querySelector('#goal .h'); let seenPl = 0;
function meter(id, v, s) { const m = $(id); m.querySelector('i').style.width = clamp(v, 0, 1) * 100 + '%'; txt(m.querySelector('.v'), s); m.classList.toggle('warn', v > .8 && v <= 1); m.classList.toggle('bad', v > 1); }
function hud(dt) {
  shown += (S.cash - shown) * Math.min(1, dt * 9); if (Math.abs(S.cash - shown) < .5) shown = S.cash; txt($('cash'), fmt(shown)); if ((hudT -= dt) > 0) return; hudT = .12;
  const i = sim.info(), g = sim.goal(); txt($('rate'), i.trip ? 'No power' : sgn(sim.rate() * 15) + '/h'); { const g = S.gr[S.stage], e = document.querySelector('#rank'); txt(e.children[0], sim.date().s); txt(e.children[1], clock()); txt(e.children[2], g ? HESim.LETTER[g] : ''); txt(e.children[3], '#' + sim.place() + ' of ' + (HESim.RIVALS.length + 1)); const b = sim.place(); if (seenPl && b < seenPl) { say('You passed ' + HESim.RIVALS[b - 1][0], 2.6); sfx.goal(); } seenPl = b; }
  txt($('coins'), (S.coins < 100 ? S.coins.toFixed(1) : S.coins < 1e3 ? Math.floor(S.coins) : HESim.short(S.coins)) + ' ' + sim.coin().n); txt($('price'), prc(S.price)); $('price').className = sim.rel() >= 1 ? 'up' : 'down';
  txt($('sell'), 'Sell ' + fmt(S.coins * S.price * sim.bonus())); $('sell').classList.toggle('nil', S.coins < .01); $('rate').classList.toggle('off', i.trip || sim.rate() < 0); txt(gT, g ? g[0] : 'All goals done'); txt(gR, g && g[2] ? '+' + fmt(g[2]) : ''); { const q = g && g[4] && g[4](sim), e = document.querySelector('#goal .pg'); e.style.display = q ? '' : 'none'; if (q) e.style.setProperty('--w', clamp(q[0] / q[1], 0, 1) * 100 + '%'); txt(gH, tapTx(!g ? 'Keep growing the rig' : q && q[1] <= 100 ? q[0] + ' of ' + q[1] + '. ' + g[3] : g[3])); }
  { const w = S.ways[0], e = $('van'); e.classList.toggle('on', !!w); if (w) { txt(e.querySelector('span'), 'Delivery ' + left(w.eta)); e.style.setProperty('--p', clamp(1 - w.eta / w.d, 0, 1).toFixed(3)); } }
  meter('mPow', sim.load() / sim.powCap(), Math.round(sim.load()) + '/' + sim.powCap() + ' W'); meter('mHeat', i.temp / .75, Math.round(i.temp / .75 * 100) + '%'); oc.style.setProperty('--p', i.oc.toFixed(3)); oc.classList.toggle('on', i.ocOn); oc.classList.toggle('lock', i.ocLock > 0);
  if (picking) { pickUp(); if ((picking -= .12) <= 0) pickOn(false); } shopUp(); if ((scrT -= .12) < 0) { scrT = .6; dots(); chart(sc2, 1); stx.needsUpdate = true; }
  if (pad) { const p = sim.cost('rack'), ok = S.cash >= p, s = p + '' + ok; if (s !== padS) { padS = s; const c = padC.getContext('2d'); c.clearRect(0, 0, 256, 128); c.textAlign = 'center'; c.fillStyle = ok ? '#ffc93c' : '#aeb9bf'; c.font = '800 34px system-ui'; c.fillText('New rack', 128, 48); c.font = '800 46px system-ui'; c.fillText(fmt(p), 128, 98); padT.needsUpdate = true; } }
}

// ---------- langkah
const span = s => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h >= 48 ? Math.floor(h / 24) + ' days' : h ? h + ' h ' + m + ' min' : m + ' min'; };
function welcome() { if (DEMO || !S.at || dlgOpen()) return; const s = (Date.now() - S.at) / 1000, v = sim.away(s); S.at = Date.now(); if (!v) return; save(); shown = S.cash; dlgOn(`<h3>Welcome back</h3><p>Your rig ran on low power for ${span(s)}.</p><div class="sum">+${fmt(v)}</div><div class="f"><button class="ok">Collect</button></div>`, () => { audio(); sfx.coins(12); coinBurst(16); }); }
let ageT = 0, time = 0, pw = 1, ht = 0, mn = 0, smT = 0; const hueC = new T3.Color();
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
  P.vx += (sx - P.vx) * Math.min(1, dt * 12); P.vz += (sz - P.vz) * Math.min(1, dt * 12); const nx = P.x + P.vx * dt, nz = P.z + P.vz * dt; const hard = out ? street.solid : solid, stuck = hard(P.x, P.z); if (stuck || !hard(nx, P.z)) P.x = nx; if (stuck || !hard(P.x, nz)) P.z = nz;
  const v = Math.hypot(P.vx, P.vz), b = P.bob; P.bob += v * dt * 2.9; if (v > 1 && Math.floor(b / Math.PI) !== Math.floor(P.bob / Math.PI)) sfx.step(out ? 0 : S.stage, Math.floor(P.bob / Math.PI) % 2 ? 1 : -1); return v;
}
function step(dt) {
  time += dt; sim.step(dt); pcStep(dt); tourStep(dt); useHand(dt); const i = sim.info(), v = walk(dt);
  S.boxes.forEach(b => { if (!b._m || b._hold) return; const m = b._m; b._v = (b._v || 0) - 13 * dt; m.position.y += b._v * dt; if (m.position.y < b._p.y) { m.position.y = b._p.y; if (b._v < -1.6) { b._v *= -.28; puff(b._p.x, .05, b._p.z, R(.3), .15, R(.3), '#cbb89a', .35, .7, .3); } else b._v = 0; } m.position.x += (b._p.x - m.position.x) * dt * 8; m.position.z += (b._p.z - m.position.z) * dt * 8; });
  for (let k = opening.length; k--;) { const o = opening[k]; o.t += dt * 2.6; const l = o.m.getObjectByName('flapL'), r = o.m.getObjectByName('flapR'), a = o.keep ? Math.sin(Math.min(1, o.t) * Math.PI) : Math.min(1, o.t); if (l) l.rotation.z = a * 2.2; if (r) r.rotation.z = -a * 2.2; if (!o.keep && o.t > 1) o.m.scale.setScalar(Math.max(.01, 1 - (o.t - 1) * 1.6)); if (o.t > (o.keep ? 1 : 1.6)) { if (!o.keep) props.remove(o.m); opening.splice(k, 1); } }
  if (sprI >= 0) { sprT -= dt; const w = V(R(.5), 1.1 + R(.5), .35).applyMatrix4(rackG[sprI].matrixWorld), s = (sprayG.userData.nozzle ? sprayG.userData.nozzle.clone() : V(.2, -.2, -.6)).applyMatrix4(cam.matrixWorld); puff(s.x, s.y, s.z, (w.x - s.x) * 2.4, (w.y - s.y) * 2.4, (w.z - s.z) * 2.4, '#dff8ff', .22, .42, .55); if (sprT <= 0) { sim.spray(sprI); for (let q = 0; q < 14; q++) puff(w.x + R(.5), w.y + R(.5), w.z, R(.4), .3, R(.4), '#e8fbff', .5, .8, .4); sprI = -1; } }
  if ((smT -= dt) < 0) { smT = .13; S.racks.forEach((r, k) => { if (r.smoke && rackG[k]) { const w = V(R(.5), 1.5 + R(.4), .15).applyMatrix4(rackG[k].matrixWorld); puff(w.x, w.y, w.z, R(.12), .55, R(.12), '#5b6066', .55, 1.7, .5); if (Math.random() < .25) sparks(w, '#ff9a3c', 3); } }); if (wonT > 0) { wonT -= .13; coinBurst(3); } }
  for (const p of puffs) if (p.l > 0) { p.l -= dt; const u = p.l / p.d; p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt; p.vy -= p.g * dt; p.s.scale.setScalar(p.r * (p.g ? 1 : 1.7 - u)); p.s.material.opacity = Math.max(0, p.o * Math.min(1, u * 1.6)); if (p.l <= 0) p.s.visible = false; }
  for (const c of coins) if (c.l > 0) { c.l -= dt; c.vy -= 7.5 * dt; const m = c.m; m.position.x += c.vx * dt; m.position.y += c.vy * dt; m.position.z += c.vz * dt; if (m.position.y < .08) { m.position.y = .08; c.vy *= -.5; } m.rotation.y += c.w * dt; m.rotation.x += c.w * .6 * dt; if (c.l <= 0) m.visible = false; }
  if (robo) { const to = robo.userData.to, dx = to.x - robo.position.x, dz = to.z - robo.position.z, d = Math.hypot(dx, dz); if (d > .05) { const m = Math.min(d, dt * 3.4) / d, a = Math.atan2(dx, dz) - robo.rotation.y; robo.position.x += dx * m; robo.position.z += dz * m; robo.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 8); } else if (!S.boxes.length) to.set(L.delivery.x + .9, 0, L.delivery.z - .3); for (const n of ['armL', 'armR']) { const o = robo.getObjectByName(n); if (o) o.rotation.x = S.boxes.length ? -.9 + Math.sin(time * 9 + (n === 'armL' ? 0 : 2)) * .5 : Math.sin(time * 1.5) * .08; } }
  if (!out) catStep(dt); else { const w = S.ways[0], dy = day(hour()); street.update(time, dt, { day: dy, eta: w ? w.eta : 0, at: P }); if ((chirpT -= dt) < 0) { chirpT = 3 + Math.random() * 6; sfx.chirp(dy > .5); } }
  if (cool) cool.traverse(o => { if (o.name === 'spin') o.rotation.z += dt * (i.trip ? 0 : 11); });
  if (brk) { const lv = brk.getObjectByName('lever'), lp = brk.getObjectByName('lamp'); if (lv) lv.rotation.x += ((i.trip ? 1.9 : 0) - lv.rotation.x) * Math.min(1, dt * 14); if (lp && lp.material.emissive) { lp.material.emissive.set(i.trip ? '#ff3322' : '#43d9a3'); lp.material.emissiveIntensity = i.trip ? 2 + Math.sin(time * 8) * 1.5 : 1.4; } }
  if (pad) pad.children[0].material.opacity = .4 + Math.sin(time * 3) * .2;
  let hs = 0; hueC.setRGB(0, 0, 0); S.racks.forEach(r => r.c.forEach(c => { if (c) { cc.set(lit(c.t, look(c))); hueC.r += cc.r; hueC.g += cc.g; hueC.b += cc.b; hs++; } })); if (hs) hueC.multiplyScalar(1 / hs); else hueC.set('#38bdf8');
  pw += ((i.trip ? 0 : 1) - pw) * Math.min(1, dt * (i.trip ? 14 : 5)); ht += (clamp((i.temp - .5) * 1.6 + i.oc * .5, 0, 1) - ht) * Math.min(1, dt * 2); mn += ((i.ev === 'moon' ? 1 : 0) - mn) * Math.min(1, dt * 1.6);
  S.sec = (S.sec || 0) + dt; if ((ageT -= dt) < 0) { ageT = 2; if (!S.tipOut && S.goal > 6 && !pc && !out && !mov && msgT <= 0) { S.tipOut = 1; if (!S.seenOut) say('There is a card shop across the street. Go out through the door', 5); } if (!DEMO) S.at = Date.now(); S.racks.forEach(r => r.c.forEach(c => { if (c && (c.a || 0) < 500) c.a = (c.a || 0) + 2; })); if (!inst && Math.abs(cardN() - messN) > 0) mess(); clutter.clock(hour(), sim.date()); }
  world.update(time, dt, { day: day(hour()), power: pw, heat: ht, moon: mn, hue: '#' + hueC.getHexString(), load: clamp(hs / (sim.slots() * 6) * .8 + (hs ? .2 : 0), 0, 1) * (i.trip ? .12 : i.ocOn ? 1 : .85) });
  shakeV *= Math.exp(-dt * 5); if (i.ocOn && !calm) shakeV = Math.max(shakeV, i.oc * .14); if (SN && (bedT -= dt) < 0) { bedT = .08; let near = 0, side = 0, all = 0; S.racks.forEach((r, k) => { const n = r.c.filter(Boolean).length, p = L.racks[k], dx = p.x - P.x, dz = p.z - P.z, w = n / (1 + (dx * dx + dz * dz) / 3); all += n; near += w; side += w * (dx * Math.cos(P.yaw) - dz * Math.sin(P.yaw)) / Math.max(.8, Math.hypot(dx, dz)); }); fanS += ((i.trip ? 0 : i.ocOn ? 1.25 + i.oc * .75 : 1) - fanS) * .12; SN.bed(out ? { cards: 0, near: .15, pan: 0, speed: fanS, place: 2, muffled: true } : { cards: all, near, pan: near ? side / near * .8 : 0, speed: fanS, place: S.stage, muffled: !!pc }); }
  if (msgT > 0 && (msgT -= dt) <= 0) $('msg').classList.remove('show');
  for (let k = pops.length; k--;) { const p = pops[k]; p.l -= dt * .8; if (p.l <= 0) { p.e.remove(); pops.splice(k, 1); continue; } p.y -= dt * .09; p.e.style.left = p.x * 100 + '%'; p.e.style.top = p.y * 100 + '%'; p.e.style.opacity = Math.min(1, p.l * 2.5); }
  kick *= Math.exp(-dt * 11); push *= Math.exp(-dt * 8); handStep(dt); if (held) { held.position.y += (.03 + Math.abs(Math.sin(P.bob)) * .012 * Math.min(1, v) - held.position.y) * Math.min(1, dt * 9); held.position.z = -.16 - Math.sin(Math.min(1, push) * Math.PI) * .2 - kick * .03; held.rotation.x = -push * .12; held.position.x = Math.sin(P.bob) * .008 * Math.min(1, v); held.visible = sprI < 0; } sprayG.visible = sprI >= 0; hud(dt);
}
let hk0 = ''; const hintKey = (h, o) => { const act = o && !touch && h && !/walk closer/.test(h) && !(o.k === 'rack' && /^Rack|^Use/.test(h)), k = h + !!act; if (k === hk0) return; hk0 = k; $('hint').innerHTML = act ? '<b>Click</b>' : ''; $('hint').append(h); };
// siku penanda di sekitar benda yang dibidik
const mark = (() => { const a = []; for (const x of [-.5, .5]) for (const y of [-.5, .5]) for (const z of [-.5, .5]) { a.push(x, y, z, x * .72, y, z, x, y, z, x, y * .72, z, x, y, z, x, y, z * .6); } const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(a, 3)); const m = new T3.LineSegments(g, new T3.LineBasicMaterial({ color: '#fff', transparent: true, opacity: .75, toneMapped: false })); m.visible = false; sc.add(m); return m; })();
const markOn = o => { const h = o && !pc && !far(o) && HITS().find(x => x.userData === o); mark.visible = !!h; if (h) { const q = h.geometry.parameters; mark.position.copy(h.position); mark.rotation.y = h.rotation.y; mark.scale.set(q.width, q.height, q.depth); } };
function draw(dt) {
  cam.position.set(P.x + R(shakeV * .03), 1.6 + Math.abs(Math.sin(P.bob)) * .035 * Math.min(1, Math.hypot(P.vx, P.vz)) + R(shakeV * .03), P.z); cam.rotation.set(P.pitch - (calm ? 0 : kick * .012), P.yaw, R(shakeV * .012)); if (pcK > 0) { if (pc === 2 && !window.HE_STILL) return; const k = pcK * pcK * (3 - 2 * pcK); cam.position.lerp(to.p, k); cam.quaternion.slerp(to.q, k); if (held) held.visible = pcK < .15; } cam.updateMatrixWorld(); if (out) ren.toneMappingExposure = 1.08; else { drawCards(time, dt); ropeStep(); }
  const o = pick(...(mouse && !dn ? mouse : [0, 0])), h = o ? label(o) + (!touch && far(o) && (o.k !== 'rack' || S.hand.length || S.racks[o.i].smoke) ? ' (walk closer)' : '') : S.hand.length ? S.hand.length + (S.hand.length > 1 ? ' cards' : ' card') + ' in hand, ' + (touch ? 'tap' : 'click') + ' a rack' : ''; hintKey(h, o);  $('hint').classList.toggle('show', !!h && !pc); $('cross').classList.toggle('hot', !!o); markOn(o); cv.style.cursor = o ? 'pointer' : 'grab'; ren.render(out ? street.sc : sc, cam);
}
build(); syncHand(); if (!DEMO) { setInterval(save, 4000); setInterval(() => cloud.save(), 60000); if (set.pic !== 'auto') applyPic(); welcome(); cloud.start().then(async () => { const id = new URLSearchParams(location.search).get('rig'); if (!id) return; history.replaceState(null, '', location.pathname); const g = await cloud.visit(id); if (!g) return say('That rig is not open right now', 3); if (!pc) openPC(); guest = g; site = 'tamu'; if (pc === 2) shop(); }); const bye = () => { save(); cloud.save(false, true); }; addEventListener('pagehide', bye); document.addEventListener('visibilitychange', () => { if (document.hidden) bye(); else welcome(); }); } const intro = () => { P.x = .6; P.z = -.3; P.yaw = 2.27; P.pitch = -.3; if (touch) say('Tap the box', 6); }; if (!saved) intro();
if (DEMO) { try { DEMO({ cat: () => cat, cloud, sfx, sc, props, rackG, openPC, closePC, goPC, order, shop, pcEl, sim, S, P, act, go, step, draw, build, furnish, syncBoxes, syncHand, hits, pools, models, ren, label, reach, $ }); } catch (e) { console.log('DEMO GAGAL ' + e.stack); } }
step(.016); draw(.016); console.log('draw calls', ren.info.render.calls, 'segitiga', ren.info.render.triangles);
let last = performance.now(), ema = 16, seen = 0, cool2 = 0, good = 0, fpsT = 0; const fpsEl = $('fps'), rate = [];
addEventListener('keydown', e => { if (e.key === 'F3') { e.preventDefault(); fpsEl.style.display = fpsEl.style.display === 'block' ? 'none' : 'block'; } });
if (!window.HE_STILL) requestAnimationFrame(function f(n) {
  if (n - last < 12.5 && !window.HE_NOADAPT) return void requestAnimationFrame(f); // batas 60 fps
  const raw = Math.max(0, (n - last) / 1000), dt = Math.min(.05, raw); last = n; if (upright.matches) return void requestAnimationFrame(f); seen++; if (raw < .25) ema += (raw * 1000 - ema) * .06;
  if (!window.HE_NOADAPT && set.pic === 'auto' && seen > 90 && !pc && raw < .25 && (cool2 -= raw) < 0) { if (ema > 20.5 && scale > .5) { scale = Math.max(.5, scale * (ema > 30 ? .75 : .88)); fit(); cool2 = 1.2; good = 0; seen = 60; } else if (ema < 18.7 && scale < 1 && (good += raw) > 12) { scale = Math.min(1, scale * 1.08); fit(); cool2 = 1.5; good = -20; } }
  if ((fpsT -= raw) < 0) { fpsT = .5; if (fpsEl.style.display === 'block') fpsEl.textContent = Math.round(1000 / ema) + ' fps, sharpness ' + Math.round(scale * 100) + '%'; }
  step(dt); draw(dt); requestAnimationFrame(f);
});
{ const gl = ren.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), nm = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; if (!DEMO && /swiftshader|llvmpipe|basic render|software/i.test(nm)) { scale = .5; fit(); setTimeout(() => say('Hardware acceleration is off in this browser. Turn it on for smooth play', 7), 6500); } }
})();
