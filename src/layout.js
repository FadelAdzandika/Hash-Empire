// Denah bersama Hash Empire. Satuan meter, y ke atas. `ry` = rotasi y; ry 0 berarti depan menghadap +z.
// Rak: lebar 1.5, dalam 0.6, tinggi 2.1.
(() => {
  const P = Math.PI, row = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  window.HELayout = [
    { id: 'kamar', name: 'Bedroom', x: 3.4, z: 2.6, h: 2.7,
      racks: row(4, i => ({ x: -2.4 + i * 1.6, z: -2.2, ry: 0 })),
      desk: { x: 2.95, z: 0.7, ry: -P / 2 }, breaker: { x: -3.38, y: 1.5, z: 0.2, ry: P / 2 },
      delivery: { x: -1.7, z: 1.5 }, door: { wall: '+z', x: -1.7, w: 1.0, h: 2.1 },
      ac: { x: 1.6, y: 2.3, z: -2.58, ry: 0 }, spawn: { x: 0.3, z: 1.9, ry: 0 } },
    { id: 'garasi', name: 'Garage', x: 6, z: 4, h: 3.4,
      racks: [...row(5, i => ({ x: -4 + i * 2, z: -3.6, ry: 0 })),
        ...row(2, i => ({ x: -5.6, z: -1.5 + i * 2, ry: P / 2 })), ...row(3, i => ({ x: 5.6, z: -1.6 + i * 1.8, ry: -P / 2 }))],
      desk: { x: 2.4, z: 3.5, ry: P }, breaker: { x: -5.98, y: 1.5, z: 2.5, ry: P / 2 },
      delivery: { x: -2.4, z: 2.4 }, door: { wall: '+z', x: -2.4, w: 3.2, h: 2.5 },
      ac: { x: 0, y: 2.9, z: -3.98, ry: 0 }, spawn: { x: 0.2, z: 3.0, ry: 0 } },
    { id: 'gudang', name: 'Data hall', x: 12, z: 8, h: 7,
      racks: [...row(7, i => ({ x: -2.7, z: -6.8 + i * 1.7, ry: P / 2 })), ...row(7, i => ({ x: 2.7, z: -6.8 + i * 1.7, ry: -P / 2 })),
        ...row(5, i => ({ x: -11.5, z: -6.2 + i * 2.2, ry: P / 2 })), ...row(5, i => ({ x: 11.5, z: -6.2 + i * 2.2, ry: -P / 2 }))],
      desk: { x: 5.4, z: 7.4, ry: P }, breaker: { x: -5.5, y: 1.5, z: 7.98, ry: P },
      delivery: { x: -1.6, z: 5.4 }, door: { wall: '+z', x: 0, w: 4.2, h: 3.8 },
      ac: { x: 0, y: 5.4, z: -7.95, ry: 0 }, spawn: { x: 0, z: 6.6, ry: 0 } },
  ];
})();
