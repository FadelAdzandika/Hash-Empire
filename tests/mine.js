// The player's own building and the traces of who was there before.  Usage: node tests/mine.js [screenshot prefix]
const fs = require('fs'), p = require('path'), os = require('os'), g = fs.readFileSync(p.join(__dirname, '../src/game.js'), 'utf8'), cut = g.lastIndexOf('})();'), tmp = p.join(os.tmpdir(), 'he-mine-' + process.pid + '.js');
fs.writeFileSync(tmp, g.slice(0, cut) + '\nwindow.__g = { S, P, act, hits, label, goOut, mineIs };\n' + g.slice(cut)); process.env.HE_GAME = tmp;
const { start } = require('./server.js'), { run } = require('./cdp.js'), pre = process.argv[2]; let bad = 0; const ok = (n, c, x = '') => { console.log((c ? 'OK ' : 'GAGAL ') + n, c ? '' : x); if (!c) bad = 1; };
const src = (stage, racks, nick) => `localStorage.setItem('hash-empire-1',JSON.stringify({v:4,cash:52600,coins:43,price:19,stage:${stage},nick:${JSON.stringify(nick)},racks:Array.from({length:${racks}},(_,i)=>({p:2,c:Array.from({length:6},(_,j)=>({t:1+(i+j)%3}))})),boxes:[],hand:[],pow:4,cool:3,rackLv:1,desk:1,earned:42000,goal:13,gr:[5,3,0,0],sec:900,clk:250,pty:9}))`;
(async () => {
  const s = await start(); fs.rmSync(tmp, { force: true });
  for (const [nm, w, h, mob, st, n, nick] of [['garage', 1280, 760, 0, 0, 1, 'Mia'], ['loft', 1280, 760, 0, 1, 10, 'Wolfgang_1984'], ['hall phone', 740, 360, 1, 2, 24, ''], ['tower', 1280, 760, 0, 3, 40, '<b>&"x']]) await run(s.url + '/', { w, h, until: /draw calls/, script: async ({ send, ev, sleep, pic, logs }) => {
    if (mob) { await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true }); await send('Emulation.setTouchEmulationEnabled', { enabled: true }); }
    await send('Page.addScriptToEvaluateOnNewDocument', { source: src(st, n, nick) }); await send('Page.navigate', { url: s.url + '/' }); await sleep(3500);
    const past = `__g.hits.find(h=>h.userData.k==='past')`;
    ok(nm + ' has a relic', await ev(`!!${past}`)); ok(nm + ' relic has a label', (await ev(`String(__g.label(${past}.userData)||'')`)).length > 3);
    const t0 = await ev(`document.body.innerText`); await ev(`__g.act(${past}.userData)`); await sleep(400); ok(nm + ' relic tells something', await ev(`document.body.innerText`) !== t0);
    const m = JSON.parse(await ev(`(()=>{const m=__g.mineIs();return JSON.stringify({name:m.name,cards:m.cards,slots:m.slots})})()`)); ok(nm + ' counts the cards', m.cards === n * 6, JSON.stringify(m)); ok(nm + ' name', (m.name || '') === nick, JSON.stringify(m));
    await ev(`__g.goOut()`); await sleep(2500); if (pre) await pic(pre + nm.replace(' ', '-') + '.png');
    ok(nm + ' outside without errors', !logs.some(x => /ERROR/.test(x)), logs.join());
  } });
  s.stop(); process.exit(bad);
})().catch(e => { console.error('GAGAL', e); process.exit(1); });
