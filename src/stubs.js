// Cadangan sederhana kalau models.js / world.js belum ada.
(() => {
  const g = (T, a) => { const G = new T.Group(); a.forEach(([w, h, d, x, y, z, c, n]) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color: c })); m.position.set(x, y, z); if (n) m.name = n; G.add(m); }); return G; };
  window.HEModels = window.HEModels || { create: T => ({
    rack: () => { const G = g(T, [[1.5, .05, .6, 0, .3, 0, '#b97f4b'], [1.5, .05, .6, 0, 1.2, 0, '#b97f4b'], [.05, 2.1, .6, -.72, 1.05, 0, '#b97f4b'], [.05, 2.1, .6, .72, 1.05, 0, '#b97f4b']]); G.userData.slots = [0, 1, 2, 3, 4, 5].map(i => ({ x: (i % 3 - 1) * .46, y: i < 3 ? .5 : 1.4, z: .1 })); return G; },
    cardParts: () => ({ body: { geometry: new T.BoxGeometry(.42, .24, .08), material: new T.MeshStandardMaterial({ color: '#444' }) }, led: { geometry: new T.BoxGeometry(.4, .02, .11) }, fan: { geometry: new T.BoxGeometry(.18, .03, .02), material: new T.MeshStandardMaterial({ color: '#999' }) }, pivots: [{ x: 0, y: 0, z: .06 }] }),
    box: () => g(T, [[.5, .36, .4, 0, .18, 0, '#c49a63']]), breaker: () => g(T, [[.5, .7, .1, 0, 0, .05, '#8d99a3'], [.08, .25, .08, 0, 0, .14, '#f43', 'lever'], [.06, .06, .06, .15, .25, .12, '#fff', 'lamp']]),
    desk: () => { const G = g(T, [[1.5, .06, .7, 0, .74, 0, '#5f3d28']]), s = new T.Mesh(new T.PlaneGeometry(.72, .405), new T.MeshBasicMaterial()); s.position.set(0, 1.1, 0); G.add(s); G.userData.screen = s; return G; },
    cooler: () => g(T, [[.9, .3, .2, 0, 0, .1, '#fff']]), robot: () => g(T, [[.4, .8, .4, 0, .45, 0, '#fff']]), held: () => g(T, [[.42, .24, .08, 0, -.32, -.75, '#444']]),
    spray: () => { const G = g(T, [[.08, .25, .08, .2, -.3, -.6, '#38bdf8']]); G.userData.nozzle = new T.Vector3(.2, -.15, -.6); return G; },
    coin: () => new T.Mesh(new T.CylinderGeometry(.08, .08, .02, 16), new T.MeshStandardMaterial({ color: '#ffc93c' })) }) };
  window.HEWorld = window.HEWorld || { create: (T, { scene }) => { let G; return { stage: i => { if (G) scene.remove(G); G = new T.Group(); const L = HELayout[i], m = new T.Mesh(new T.BoxGeometry(L.x * 2, L.h, L.z * 2), new T.MeshStandardMaterial({ color: '#a89c88', side: T.BackSide })); m.position.y = L.h / 2; G.add(m, new T.HemisphereLight('#fff', '#543', 1.6)); scene.add(G); return { screen: null }; }, update() {} }; } };
})();
