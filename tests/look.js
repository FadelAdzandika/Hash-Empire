// Photographs the street without the HUD.  Usage: node tests/look.js <output prefix> [cities, e.g. 0123] [views, e.g. abcdef] [hour 0-23] [stage 0-3]
const fs = require('fs'), p = require('path'), os = require('os'), g = fs.readFileSync(p.join(__dirname, '../src/game.js'), 'utf8'), cut = g.lastIndexOf('})();'), tmp = p.join(os.tmpdir(), 'he-look-' + process.pid + '.js');
fs.writeFileSync(tmp, g.slice(0, cut) + '\nwindow.__g = { S, P, sim, act };\n' + g.slice(cut)); process.env.HE_GAME = tmp;
const { start } = require('./server.js'), { run } = require('./cdp.js'), [, , pre, cities = '0123', views = 'abcdef', hour = 13, stage = 1] = process.argv;
// where the camera stands: x, z, yaw, pitch.  a the card shop  b along the street  c your building  d and e the shops across the road, left and right  f shops on your side
const V = { a: [0, 1.6, Math.PI, .14], b: [-4.6, 7.2, -1.95, .2], c: [9.5, 11.2, .75, .22], d: [-7.6, 6.2, Math.PI, .16], e: [8.2, 6.2, Math.PI, .16], f: [-7.4, 7.3, .12, .2], g: [12.8, 11, 1.25, .2] };
(async () => { const s = await start(); fs.rmSync(tmp, { force: true });
  for (const c of cities) await run(s.url + '/', { w: 1280, h: 720, until: /draw calls/, script: async ({ send, ev, sleep, pic, logs }) => {
    const clk = ((hour - 19.67 + 24) % 24) * 15;
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('hash-empire-1',JSON.stringify({v:4,cash:5e4,coins:4,stage:${stage},runs:${c},racks:[{p:2,c:[{t:2},null,null,null,null,null]}],boxes:[],hand:[],pow:4,cool:3,rackLv:1,desk:1,earned:42000,goal:13,gr:[5,3,0,0],clk:${clk},sec:900,pty:9}))` });
    await send('Page.reload'); await sleep(3500); await ev(`__g.act({k:'exit'})`); await sleep(2500); await ev(`document.head.insertAdjacentHTML('beforeend','<style>#app>:not(canvas){display:none!important}</style>')`);
    for (const v of views) { const [x, z, yaw, pitch] = V[v]; await ev(`Object.assign(__g.P,{x:${x},z:${z},yaw:${yaw},pitch:${pitch}})`); await sleep(500); await pic(pre + c + v + '.png'); }
    console.log('city', c, 'time', await ev('__g.S.clk'), logs.filter(x => /ERR|draw calls/.test(x)).join(' | ').slice(0, 600)); } });
  s.stop(); process.exit(); })();
