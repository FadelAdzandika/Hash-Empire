// Save API checks, then the real page saving, reloading and moving to a second device.  Usage: node tests/api.js
const a = require('assert'), { start } = require('./server.js'), { run } = require('./cdp.js'), { create } = require('../src/sim.js');
(async () => {
  const s = await start(), post = async (p, b) => { const r = await fetch(s.url + '/api/' + p, { method: 'POST', body: typeof b === 'string' ? b : JSON.stringify(b) }); return [r.status, await r.json()]; };
  const A = 'ABCDEFGHJKLMNPQR', B = 'BBCDEFGHJKLMNPQR', g = (o = {}) => ({ ...create().S, ...o }); let r;
  a.equal((await post('load', { code: A }))[0], 404); a.equal((await post('load', { code: 'short' }))[0], 400); a.equal((await post('load', '{bad'))[0], 400); a.equal((await fetch(s.url + '/api/top')).status, 405);
  r = await post('save', { code: A, name: '<b>Ana</b>', rev: 0, save: g({ earned: 500 }) }); a.equal(r[0], 200); a.equal(r[1].rev, 1); a.equal(r[1].rank, 1); const idA = r[1].id;
  a.equal((await post('save', { code: A, rev: 0, save: g() }))[0], 409); a.equal((await post('save', { code: A, name: 'Ana', rev: 1, save: g({ earned: 900 }) }))[1].rev, 2);
  for (const bad of [{ cash: 'x' }, { cash: -5 }, { stage: 7 }, { racks: [] }, { racks: [{ c: [{ t: 99 }] }] }, { junk: 'x'.repeat(50000) }]) a.equal((await post('save', { code: B, rev: 0, save: g(bad) }))[0], 400, JSON.stringify(bad).slice(0, 40));
  await post('save', { code: B, name: 'Budi', rev: 0, save: g({ earned: 2000 }) }); r = (await post('top', { code: A }))[1].rows; a.deepEqual(r.map(x => [x.name, x.earned, x.me]), [['Budi', 2000, false], ['Ana', 900, true]]); a.ok(!JSON.stringify(r).includes(A)); a.ok(![...s.kv.keys()].some(k => k.includes(A)));
  { const v = await post('visit', { code: B, id: idA }); a.equal(v[1].rig.name, 'Ana'); a.equal(v[1].rig.racks.length, 1); a.ok(!('cash' in v[1].rig) && !('coins' in v[1].rig)); a.equal((await post('visit', { code: B, id: 'x' }))[0], 400); const idB = r.find(x => x.name === 'Budi').id; await post('save', { code: B, name: '', rev: 1, force: true, save: g({ earned: 2000 }) }); a.equal((await post('visit', { code: A, id: idB }))[0], 404); }
  await post('save', { code: B, name: '', rev: 2, save: g({ earned: 2100 }) }); a.equal((await post('top', { code: A }))[1].rows.length, 1); await post('forget', { code: A }); a.equal((await post('load', { code: A }))[0], 404); a.equal((await post('top', { code: B }))[1].rows.length, 0);
  let lim = 0; for (let i = 0; i < 70; i++) if ((await post('load', { code: A }))[0] === 429) lim++; a.ok(lim > 0); s.kv.clear(); s.z.clear(); s.h.clear(); console.log('OK api');
  // browser
  let code; const open = (script, q = '') => run(s.url + '/' + q, { w: 1100, h: 700, until: /draw calls/, script });
  await open(async ({ ev, sleep, logs, pic }) => {
    await sleep(1500); code = await ev(`JSON.parse(localStorage.getItem('hash-empire-code')).code`); a.match(code, /^[A-Z2-9]{16}$/); a.equal([...s.kv.keys()].filter(k => k.startsWith('save:')).length, 1); await ev(`document.getElementById('pcb').click()`); await sleep(1200); await ev(`document.querySelector('[data-site=simpan]').click()`); await sleep(300); a.equal(await ev(`document.querySelector('.acc h2').textContent`), 'Saved online');
    await ev(`(()=>{const n=document.querySelector('.nm');n.value='Tester';n.parentNode.querySelector('.go').click()})()`); await sleep(700); if (process.argv[2]) await pic(process.argv[2] + 'save.png'); await ev(`document.querySelector('[data-site=papan]').click()`); await sleep(700); a.match(await ev(`document.querySelector('li.me').textContent`), /Tester \(you\)/); if (process.argv[2]) await pic(process.argv[2] + 'board.png');
    a.ok(!logs.some(x => /ERROR/.test(x)), logs.join()); console.log('OK first device');
  });
  { const id = [...s.h.keys()][0]; await run(s.url + '/?rig=' + id, { w: 1100, h: 700, until: /draw calls/, script: async ({ ev, sleep, logs, pic }) => { await sleep(3500); a.equal(await ev(`document.querySelector('.deal b').textContent`), 'Tester'); a.equal(await ev('location.search'), ''); if (process.argv[2]) await pic(process.argv[2] + 'visit.png'); a.ok(!logs.some(x => /ERROR/.test(x)), logs.join()); console.log('OK friend link opens the rig'); } }); for (const k of s.kv.keys()) if (k.startsWith('save:') && k !== 'save:' + id) s.kv.delete(k); }
  { const k = [...s.kv.keys()].find(k => k.startsWith('save:')), v = JSON.parse(s.kv.get(k)); v.rev++; v.save.cash = 4321; v.save.sec = 500; s.kv.set(k, JSON.stringify(v)); }
  await open(async ({ ev, sleep }) => {
    await sleep(1200); await ev(`document.getElementById('pcb').click()`); await sleep(1200); await ev(`document.querySelector('[data-site=simpan]').click()`); await sleep(300); await ev(`(()=>{const n=document.querySelector('.in');n.value='${code.toLowerCase().replace(/(.{4})(?=.)/g, '$1-')}';n.parentNode.querySelector('.go').click()})()`); await sleep(1200); a.match(await ev(`document.querySelector('#pc .cash').textContent`), /4,321/); console.log('OK second device');
    await ev(`(()=>{const d=document.querySelector('.del');d.click();document.querySelector('.del').click()})()`); await sleep(700); a.match(await ev(`document.querySelector('.acc').textContent`), /Online saving is off/); console.log('OK delete online save');
  });
  s.stop(); process.exit(0);
})().catch(e => { console.error('GAGAL', e); process.exit(1); });
