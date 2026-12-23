// Denah bersama Hash Empire. Satuan meter, y ke atas. `ry` = rotasi y; ry 0 berarti depan menghadap +z.
// `solid` = perabot tetap ruangan: [x, z, setengah lebar, setengah dalam].
// Rak: lebar 1.5, dalam 0.6, tinggi 2.1.
(() => {
  const P = Math.PI, row = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  window.HELayout = [
    { id: 'kamar', name: 'Garage', x: 3.4, z: 2.6, h: 2.7,
      racks: row(4, i => ({ x: -2.4 + i * 1.6, z: -2.2, ry: 0 })),
      desk: { x: 2.95, z: 0.7, ry: -P / 2 }, breaker: { x: -3.38, y: 1.5, z: 0.2, ry: P / 2 },
      delivery: { x: -1.7, z: 1.5 }, door: { wall: '+z', x: -1.7, w: 2.1, h: 2.1 },
      ac: { x: 1.6, y: 2.3, z: -2.58, ry: 0 }, spawn: { x: 0.3, z: 1.5, ry: 0 }, show: { x: -3.38, y: 1.72, z: -0.86, ry: P / 2 }, order: { x: 0.5, z: 2.3, px: -0.34, pz: 2.2 },
      solid: [[2.32, 2.32, 1.02, 0.25], [3.2, -0.86, 0.19, 0.46], [-3.18, 1.62, 0.22, 0.37], [3.12, 1.74, 0.18, 0.18]] },
    { id: 'garasi', name: 'Loft', x: 6, z: 4, h: 4.4,
      racks: [...row(5, i => ({ x: -4 + i * 2, z: -3.6, ry: 0 })),
        ...row(2, i => ({ x: -5.6, z: -1.5 + i * 2, ry: P / 2 })), ...row(3, i => ({ x: 5.6, z: -1.6 + i * 1.8, ry: -P / 2 }))],
      desk: { x: 2.4, z: 3.5, ry: P }, breaker: { x: -5.98, y: 1.5, z: 2.5, ry: P / 2 },
      delivery: { x: -2.4, z: 2.4 }, door: { wall: '+z', x: -2.4, w: 3.2, h: 2.5 },
      ac: { x: 5.98, y: 3.5, z: 0.2, ry: -P / 2 }, spawn: { x: 0.2, z: 2.8, ry: 0 }, show: { x: 0.72, y: 1.86, z: 3.98, ry: P }, order: { x: 0.72, z: 3.7, px: -0.14, pz: 3.55 },
      solid: [[4.78, 3.62, 1.0, 0.31], [-5.22, 3.44, 0.48, 0.42], [-4.42, 3.62, 0.18, 0.18]] },
    { id: 'gudang', name: 'Data hall', x: 12, z: 8, h: 7,
      racks: [...row(7, i => ({ x: -2.7, z: -6.8 + i * 1.7, ry: P / 2 })), ...row(7, i => ({ x: 2.7, z: -6.8 + i * 1.7, ry: -P / 2 })),
        ...row(5, i => ({ x: -11.5, z: -6.2 + i * 2.2, ry: P / 2 })), ...row(5, i => ({ x: 11.5, z: -6.2 + i * 2.2, ry: -P / 2 }))],
      desk: { x: 5.4, z: 7.4, ry: P }, breaker: { x: -5.5, y: 1.5, z: 7.98, ry: P },
      delivery: { x: -1.6, z: 5.4 }, door: { wall: '+z', x: 0, w: 4.2, h: 3.8 },
      ac: { x: 0, y: 5.4, z: -7.95, ry: 0 }, spawn: { x: 0, z: 6.6, ry: 0 }, show: { x: 3.55, y: 1.86, z: 7.98, ry: P }, order: { x: 3.55, z: 7.7, px: 2.72, pz: 7.4 } },
    { id: 'menara', name: 'Tower', x: 13, z: 9, h: 5.2,
      racks: [[-3.09, 1], [3.09, -1], [-3.73, -1], [3.73, 1], [-8.88, 1], [8.88, -1], [-9.52, -1], [9.52, 1]].flatMap(([x, s]) => row(5, i => ({ x, z: -6.6 + i * 1.6, ry: s * P / 2 }))),
      desk: { x: 5.6, z: 8.4, ry: P }, breaker: { x: -5.5, y: 1.5, z: 8.98, ry: P },
      delivery: { x: -3.7, z: 6.2 }, door: { wall: '+z', x: 0, w: 2.6, h: 2.7 },
      ac: { x: 9.6, y: 4.2, z: 8.95, ry: P }, spawn: { x: 0, z: 7.4, ry: 0 }, show: { x: 3.55, y: 1.86, z: 8.98, ry: P }, order: { x: 3.55, z: 8.7, px: 2.72, pz: 8.4 },
      solid: [[-6.3, 2.9, .22, .22], [6.3, 2.9, .22, .22], [-9.6, 4.35, 1.72, .5], [-11.5, 5.75, .5, .78], [-9.4, 5.9, .6, .6], [-9.35, 8.76, 1.7, .24], [10.2, 8.66, 1.35, .32], [11.7, 2.9, .34, .34], [0, -8.05, .42, .42], [-12.2, 8.2, .4, .4], [12.2, 5.4, .4, .4], [-12.2, 2.9, .4, .4], [12.2, -8.2, .4, .4], [-12.2, -8.2, .4, .4]] },
  ];
  window.HELayout.forEach((l, i) => l.solid = [...(l.solid || []), ...HEPast.SOLID[i]]);
})();
