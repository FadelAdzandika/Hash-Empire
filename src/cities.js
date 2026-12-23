// Cities you can move to after selling the company. City 0 keeps the original skyline and colours.
(() => {
  const TAU = Math.PI * 2;
  // wall, floor and ceiling tints per room, multiplied over the textures (values above 1 brighten)
  const CITY = [
    { n: 'Old Town' },
    { n: 'Frostpeak', snow: 1, tint: [{ wall: [0.6, 1.05, 2.1], floor: [0.85, 1, 1.2] }, { wall: [1.25, 2.6, 3.7], floor: [1.15, 1.25, 1.4] }, { wall: [1.5, 1.75, 2.0], floor: [1.25, 1.4, 1.6] }, { wall: [0.72, 0.95, 1.25], floor: [1.15, 1.2, 1.3] }] },
    { n: 'Sunny Bay', tint: [{ wall: [0.45, 1.2, 2.1], floor: [1.1, 1.05, 0.95] }, { wall: [0.75, 2.6, 3.4], floor: [1.5, 1.4, 1.2] }, { wall: [0.9, 1.7, 1.7], floor: [1.1, 1.3, 1.3] }, { wall: [0.62, 1.05, 1.2], floor: [1.45, 1.4, 1.25] }] },
    { n: 'Dune City', tint: [{ wall: [1.12, 0.78, 0.66], floor: [1.2, 1.0, 0.8] }, { wall: [1.55, 1.9, 1.35], floor: [1.35, 1.05, 0.75] }, { wall: [2.3, 1.5, 1.0], floor: [1.5, 1.2, 0.95] }, { wall: [1.2, 0.86, 0.7], floor: [1.4, 1.1, 0.85] }] }];
  const fill = (g, c, a, h) => { const d = g.createLinearGradient(0, a, 0, h); c.forEach((x, i) => d.addColorStop(i / (c.length - 1), x)); g.fillStyle = d; };
  // a ridge line that starts and ends at the same height, so mirrored tiles meet
  const ridge = (g, rng, y, amp, col, step = 32) => { const P = []; for (let x = 0; x <= 512; x += step) P.push([x, x && x < 512 ? y - rng() * amp : y - amp * 0.4]); g.fillStyle = col; g.beginPath(); g.moveTo(0, 256); P.forEach(p => g.lineTo(...p)); g.lineTo(512, 256); g.fill(); return P; };
  const glowDot = (g, x, y, r, c) => { const m = g.createRadialGradient(x, y, 1, x, y, r); m.addColorStop(0, c); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const PAINT = [
    (g, rng, noon) => { // terraces, chimneys, a clock tower and a dome over the river haze
      fill(g, noon ? ['#6ba3cf', '#b9d8e4', '#f6e9cf'] : ['#0b1226', '#27315a', '#7b4a63', '#e0905f'], 0, 214); g.fillRect(0, 0, 512, 256);
      if (!noon) { for (let i = 0; i < 80; i++) { g.fillStyle = `rgba(255,242,226,${0.2 + rng() * 0.6})`; g.fillRect(rng() * 512, rng() * 100, 1.4, 1.4); } g.fillStyle = '#fff1cf'; g.beginPath(); g.arc(398, 46, 12, 0, TAU); g.fill(); glowDot(g, 398, 46, 60, 'rgba(255,238,200,0.35)'); }
      else for (let i = 0; i < 20; i++) { g.fillStyle = 'rgba(255,255,255,0.24)'; g.beginPath(); g.ellipse([80, 230, 420][i % 3] + rng() * 54, [46, 76, 34][i % 3] + rng() * 12, 20 + rng() * 22, 6 + rng() * 5, 0, 0, TAU); g.fill(); }
      const gable = (x, w, y, k, wall, roof, lit) => { g.fillStyle = wall; g.fillRect(x, y, w, 256 - y); g.fillStyle = roof; g.beginPath();
        if (k === 0) { g.moveTo(x - 2, y + 1); g.lineTo(x + w / 2, y - w * 0.5); g.lineTo(x + w + 2, y + 1); } else if (k === 1) { g.moveTo(x - 2, y + 1); g.lineTo(x + 4, y - 12); g.lineTo(x + w - 4, y - 12); g.lineTo(x + w + 2, y + 1); } else { g.moveTo(x - 2, y + 1); g.lineTo(x - 2, y - 4); g.lineTo(x + w + 2, y - 4); g.lineTo(x + w + 2, y + 1); } g.fill();
        g.fillStyle = wall; g.fillRect(x + w * 0.7, y - (k ? 20 : w * 0.36 + 6), 5, 14); g.fillStyle = roof; g.fillRect(x + w * 0.7 - 1, y - (k ? 21 : w * 0.36 + 7), 7, 2.5);
        const n = Math.max(2, Math.floor(w / 10)), s = w / n; for (let r = y + 6; r < 250; r += 13) for (let i = 0; i < n; i++) { const on = rng(); g.fillStyle = noon ? (on > 0.3 ? lit : '#dfeaf0') : on > 0.5 ? '#ffd48a' : on > 0.42 ? '#ffb765' : 'rgba(10,14,30,0.55)'; g.fillRect(x + i * s + s / 2 - 2, r, 4, 7); } };
      const row = (y0, a, walls, roofs, lit, w0) => { let x = 0, i = 0; while (x < 512) { let w = w0 + Math.floor(rng() * w0 * 0.7); if (512 - x - w < w0 * 0.7) w = 512 - x; gable(x, w, y0 - rng() * a, Math.floor(rng() * 3), walls[i % walls.length], roofs[Math.floor(rng() * roofs.length)], lit); x += w; i++; } };
      const haze = (y, c) => { fill(g, ['rgba(' + c + ',0)', 'rgba(' + c + ',0.5)'], y - 40, y + 50); g.fillRect(0, y - 40, 512, 256); };
      row(166, 26, noon ? ['#a9b4bd', '#b9b0aa', '#a4adb0'] : ['#3a3553', '#413a58', '#352f4c'], noon ? ['#8a94a0', '#a18f8a'] : ['#2b2844', '#33294a'], '#8b9aa6', 22); haze(170, noon ? '246,233,207' : '190,110,96');
      { const w = noon ? '#b08a72' : '#3b2c42', r = noon ? '#5d8a80' : '#263550'; g.fillStyle = w; g.fillRect(122, 104, 24, 152); g.fillRect(118, 100, 32, 5); g.fillStyle = r; g.beginPath(); g.moveTo(118, 100); g.lineTo(134, 62); g.lineTo(150, 100); g.fill(); g.fillRect(133, 52, 2, 12); g.fillStyle = noon ? '#fbf3de' : '#ffdf9c'; g.beginPath(); g.arc(134, 118, 8, 0, TAU); g.fill(); if (!noon) glowDot(g, 134, 118, 24, 'rgba(255,214,140,0.4)'); g.strokeStyle = '#2b2430'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(134, 118); g.lineTo(134, 112.5); g.moveTo(134, 118); g.lineTo(138, 120); g.stroke();
        g.fillStyle = noon ? '#c2a68c' : '#43324a'; g.fillRect(318, 142, 62, 114); g.fillRect(328, 128, 42, 16); g.fillStyle = r; g.beginPath(); g.arc(349, 129, 21, Math.PI, TAU); g.fill(); g.fillRect(346, 96, 6, 14); g.beginPath(); g.moveTo(345, 97); g.lineTo(349, 86); g.lineTo(353, 97); g.fill(); g.fillStyle = noon ? '#7f97a3' : '#ffcf86'; for (let i = 0; i < 4; i++) g.fillRect(331 + i * 10, 133, 5, 8); }
      row(206, 24, noon ? ['#b0664a', '#d6b78c', '#8f9d94', '#c07f5e', '#7e8fa0'] : ['#2c2136', '#33273a', '#262338', '#382838'], noon ? ['#7a4234', '#566270', '#8a4e3c'] : ['#1a1728', '#211b2e'], '#40566a', 30); haze(216, noon ? '246,233,207' : '150,80,80');
      for (let i = 0; i < 30; i++) { const x = i * 17.6 + rng() * 6, r = 9 + rng() * 9; g.fillStyle = noon ? ['#4f8a4a', '#63a057', '#3f743f'][i % 3] : ['#141a22', '#192028', '#10161d'][i % 3]; g.beginPath(); g.arc(x, 246 - rng() * 6, r, 0, TAU); g.fill(); }
      g.fillStyle = noon ? '#40703f' : '#0f141b'; g.fillRect(0, 246, 512, 10); if (!noon) for (let i = 0; i < 6; i++) { const x = 40 + i * 86; g.fillStyle = '#ffdf9c'; g.fillRect(x - 1.5, 234, 3, 4); glowDot(g, x, 236, 16, 'rgba(255,205,120,0.5)'); }
    },
    (g, rng, noon) => { // mountains, pines, northern lights
      fill(g, noon ? ['#6fa6d6', '#bcd9ea', '#eef4f5'] : ['#050b1a', '#0d2140', '#24476a'], 0, 256); g.fillRect(0, 0, 512, 256);
      if (!noon) { for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(235,244,255,${0.3 + rng() * 0.6})`; g.fillRect(rng() * 512, rng() * 130, 1.4, 1.4); }
        for (const [y0, c, a] of [[86, '90,255,180', 0.05], [62, '110,240,220', 0.04], [104, '170,120,255', 0.035]]) for (let x = 0; x < 512; x += 3) { const y = y0 + Math.sin(x * 0.018 + y0) * 18 + Math.sin(x * 0.05) * 6, h = 34 + 20 * Math.sin(x * 0.03 + y0), d = g.createLinearGradient(0, y - h, 0, y + 8); d.addColorStop(0, `rgba(${c},0)`); d.addColorStop(0.8, `rgba(${c},${a * 7})`); d.addColorStop(1, `rgba(${c},0)`); g.fillStyle = d; g.fillRect(x, y - h, 3, h + 8); } }
      for (const [y, amp, rock, cap] of noon ? [[170, 92, '#8ba3b8', '#f7fbfd'], [198, 60, '#6d879d', '#e8f0f5']] : [[170, 92, '#1b2f49', '#7f9dbd'], [198, 60, '#14243a', '#5a7898']]) {
        const P = ridge(g, rng, y, amp, rock, 46.5454); g.fillStyle = cap; P.forEach(([x, py], i) => { if (!i || i === P.length - 1) return; const l = P[i - 1], r = P[i + 1]; if (py > l[1] || py > r[1]) return; const k = 0.42; g.beginPath(); g.moveTo(x, py); g.lineTo(x + (r[0] - x) * k, py + (r[1] - py) * k); g.lineTo(x + 7, py + 13); g.lineTo(x, py + 20); g.lineTo(x - 8, py + 12); g.lineTo(x + (l[0] - x) * k, py + (l[1] - py) * k); g.fill(); }); }
      g.fillStyle = noon ? '#f2f7fa' : '#8aa4c0'; g.beginPath(); g.moveTo(0, 256); g.lineTo(0, 218); g.bezierCurveTo(150, 200, 340, 236, 512, 218); g.lineTo(512, 256); g.fill();
      for (let i = 0; i < 46; i++) { const x = rng() * 512, h = 20 + rng() * 30, y = 224 + rng() * 26; g.fillStyle = noon ? ['#2f5a49', '#3b6b55', '#28503f'][i % 3] : ['#0b1a20', '#10232a', '#0d1e26'][i % 3]; for (let k = 0; k < 3; k++) { const w = h * (0.16 + k * 0.08), t = y - h + k * h * 0.27; g.beginPath(); g.moveTo(x, t); g.lineTo(x + w, t + h * 0.42); g.lineTo(x - w, t + h * 0.42); g.fill(); } }
      for (const x of [96, 262, 402]) { g.fillStyle = noon ? '#7a4a33' : '#1a1516'; g.fillRect(x, 226, 26, 14); g.fillStyle = noon ? '#ffffff' : '#a9bfd6'; g.beginPath(); g.moveTo(x - 4, 227); g.lineTo(x + 13, 214); g.lineTo(x + 30, 227); g.fill(); g.fillStyle = noon ? '#40566a' : '#ffcf7a'; g.fillRect(x + 5, 230, 5, 5); g.fillRect(x + 16, 230, 5, 5); if (!noon) glowDot(g, x + 13, 232, 22, 'rgba(255,190,100,0.45)'); }
    },
    (g, rng, noon) => { // sea, islands, palms
      fill(g, noon ? ['#3f9bd8', '#9bd3ea', '#fdeccb'] : ['#0a0f2a', '#33305e', '#b45f6b', '#f0a05c'], 0, 160); g.fillRect(0, 0, 512, 160);
      if (!noon) for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,240,230,${0.2 + rng() * 0.6})`; g.fillRect(rng() * 512, rng() * 70, 1.4, 1.4); } else for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.ellipse([90, 250, 410][i % 3] + rng() * 50, [40, 66, 30][i % 3] + rng() * 12, 20 + rng() * 20, 6 + rng() * 5, 0, 0, TAU); g.fill(); }
      const sx = 340; g.fillStyle = noon ? '#fffbe6' : '#ffd9a0'; g.beginPath(); g.arc(sx, noon ? 40 : 146, noon ? 13 : 20, 0, TAU); g.fill(); glowDot(g, sx, noon ? 40 : 146, 70, noon ? 'rgba(255,250,220,0.5)' : 'rgba(255,180,110,0.55)');
      fill(g, noon ? ['#2f9fbe', '#57c9cc', '#9fe3d2'] : ['#5a3f63', '#27305a', '#121a38'], 160, 256); g.fillRect(0, 160, 512, 96);
      for (let i = 0; i < 90; i++) { const y = 162 + rng() * 80, w = 4 + (y - 158) * 0.3 * rng(), n = rng() > 0.45; g.fillStyle = noon ? 'rgba(255,255,255,0.35)' : n ? 'rgba(255,190,130,0.5)' : 'rgba(150,160,220,0.25)'; g.fillRect((n && !noon ? sx + (rng() - 0.5) * (18 + (y - 160) * 0.9) : rng() * 512) - w / 2, y, w, 1.3); }
      g.fillStyle = noon ? '#4f8f74' : '#1a1a36'; for (const [x, w, h] of [[110, 74, 26], [170, 46, 17], [455, 50, 19]]) { g.beginPath(); g.ellipse(x, 161, w, h, 0, Math.PI, TAU); g.fill(); }
      for (const [x, y, s] of [[232, 178, 1], [420, 190, 1.4]]) { g.fillStyle = noon ? '#ffffff' : '#e9c9b0'; g.beginPath(); g.moveTo(x, y - 24 * s); g.lineTo(x + 13 * s, y - 3 * s); g.lineTo(x, y - 3 * s); g.fill(); g.fillStyle = noon ? '#c14f3d' : '#2a1d2c'; g.beginPath(); g.moveTo(x - 9 * s, y - 2 * s); g.lineTo(x + 15 * s, y - 2 * s); g.lineTo(x + 10 * s, y + 4 * s); g.lineTo(x - 5 * s, y + 4 * s); g.fill(); }
      g.fillStyle = noon ? '#f0dcae' : '#231c2e'; g.beginPath(); g.moveTo(0, 256); g.lineTo(0, 236); g.bezierCurveTo(170, 224, 330, 248, 512, 236); g.lineTo(512, 256); g.fill();
      for (const [x, h, b] of [[46, 120, 16], [84, 86, -12], [300, 74, 10], [474, 132, -20]]) { const tx = x + b, ty = 246 - h; g.strokeStyle = noon ? '#7d5a3c' : '#0f0c18'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, 250); g.quadraticCurveTo(x - b * 0.4, 246 - h * 0.5, tx, ty); g.stroke(); g.strokeStyle = noon ? '#3d8a4f' : '#120f1e'; g.lineWidth = 4; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + 0.3, r = h * 0.34; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + Math.cos(a) * r * 0.6, ty + Math.sin(a) * r * 0.4 - 9, tx + Math.cos(a) * r, ty + Math.sin(a) * r * 0.5 + 9); g.stroke(); } }
    },
    (g, rng, noon) => { // dunes, mesas, cacti
      fill(g, noon ? ['#5fa3cf', '#c9dcd6', '#f7dfae'] : ['#120b24', '#3a1e47', '#8d3b4a', '#e58a4a'], 0, 200); g.fillRect(0, 0, 512, 256);
      if (!noon) for (let i = 0; i < 110; i++) { g.fillStyle = `rgba(255,240,225,${0.25 + rng() * 0.7})`; g.fillRect(rng() * 512, rng() * 110, 1.4, 1.4); }
      const mx = 150, my = noon ? 44 : 62; g.fillStyle = noon ? '#fff8dc' : '#ffe6bd'; g.beginPath(); g.arc(mx, my, noon ? 15 : 24, 0, TAU); g.fill(); glowDot(g, mx, my, 80, noon ? 'rgba(255,248,215,0.5)' : 'rgba(255,205,150,0.35)');
      g.fillStyle = noon ? '#c98660' : '#4a2238'; for (const [x, w, h] of [[250, 86, 74], [352, 48, 54], [30, 60, 46]]) { g.beginPath(); g.moveTo(x - 12, 200); g.lineTo(x, 196 - h); g.lineTo(x + 6, 192 - h); g.lineTo(x + w - 5, 192 - h); g.lineTo(x + w, 197 - h); g.lineTo(x + w + 14, 200); g.fill(); }
      g.fillStyle = noon ? 'rgba(140,72,50,0.35)' : 'rgba(20,8,24,0.35)'; for (const [x, w, y] of [[250, 86, 146], [250, 92, 164], [352, 48, 164], [30, 60, 172]]) g.fillRect(x - 3, y, w + 5, 4);
      [[196, 20], [214, 16], [234, 12]].forEach(([y, a], i) => { const c = (noon ? [['#e8b878', '#d59a5c'], ['#efc789', '#dba769'], ['#f5d59c', '#e2b577']] : [['#7b3a3c', '#552838'], ['#5a2a36', '#3c1c2e'], ['#381a2a', '#261220']])[i]; fill(g, c, y - a, 256); g.beginPath(); g.moveTo(0, 256); g.lineTo(0, y); for (let x = 0; x <= 512; x += 8) g.lineTo(x, y - a * Math.sin(x / 512 * TAU * (i + 1) + i) * Math.sin(x / 512 * Math.PI)); g.lineTo(512, 256); g.fill(); });
      g.strokeStyle = noon ? '#4d7a48' : '#1a0d1a'; g.lineCap = 'round'; for (const [x, y, s] of [[76, 246, 1.3], [214, 226, 0.8], [330, 250, 1.6], [452, 236, 1]]) { g.lineWidth = 9 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 44 * s); g.stroke(); g.lineWidth = 6 * s; g.beginPath(); g.moveTo(x, y - 16 * s); g.lineTo(x + 13 * s, y - 16 * s); g.lineTo(x + 13 * s, y - 32 * s); g.moveTo(x, y - 24 * s); g.lineTo(x - 12 * s, y - 24 * s); g.lineTo(x - 12 * s, y - 37 * s); g.stroke(); }
    }];
  // A pocket of town at the waterline, foot of the mountain or edge of the dunes.
  const paint = (g, city, rng, noon) => {
    PAINT[city](g,rng,noon); if(!city) return;
    const y=[0,215,161,202][city], x=[0,317,99,353][city];
    const palette=[null,['#97524a','#507386','#69463d'],['#f4b288','#ffefcc','#64b9b4'],['#d38450','#e7ae72','#b76645']][city];
    const roof=noon?['','#eef8ff','#287e88','#206d72'][city]:'#273047';
    g.save(); g.translate(x,y);
    for(let i=-3;i<=3;i++){
      const X=i*15,H=i===0?43:10+((i+4)*7)%16;
      g.fillStyle=noon?palette[(i+3)%3]:['#322737','#473043','#25243c'][(i+3)%3];
      g.fillRect(X-8,-H,16,H);
      g.fillStyle=roof;
      if(city===1){
        g.beginPath(); g.moveTo(X-10,-H+1);g.lineTo(X,-H-(i?8:17));g.lineTo(X+10,-H+1);g.fill();
      } else if(city===3 && i%2===0){
        g.beginPath(); g.arc(X,-H,8,Math.PI,TAU);g.fill();
      } else {
        g.fillRect(X-9,-H-2,18,3);
        if(!i) for(let j=0;j<3;j++) g.fillRect(X-7+j*2,-H-5-j*3,14-j*4,3);
      }
      for(let j=5;j<H-2;j+=7) for(const u of [-4,2]){
        g.fillStyle=noon?'#41586a':(i+j+u)%3?'#ffd896':'#191e31';
        g.fillRect(X+u,-j,2.6,3.5);
      }
    }
    g.fillStyle='#ffdda0';g.beginPath();g.arc(0,-35,5,0,TAU);g.fill();
    g.strokeStyle='#413743';g.lineWidth=1.2;g.beginPath();g.moveTo(-2,-37);g.lineTo(0,-35);g.lineTo(3,-37);g.stroke();
    g.restore();
  };
  window.HECity = { CITY, paint };
})();
