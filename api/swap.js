const crypto = require('crypto'), { redis, endpoint, cleanName, ID, isCard } = require('../server/db.js');
// Trading cards between friends. An offer lives 30 days under its own random id. Whoever writes `swapdone:` first settles it:
// the friend who takes it, or the owner who takes it back, so it can never be both.
const OPEN = 86400 * 30, DONE = 86400 * 120, parse = v => v ? JSON.parse(v) : null;
const both = async id => { const [o, d] = await redis(['GET', 'swap:' + id], ['GET', 'swapdone:' + id]); return [parse(o), parse(d)]; };
const settle = async (id, v) => { const k = 'swapdone:' + id, [ok] = await redis(['SET', k, JSON.stringify(v), 'NX', 'EX', DONE]); return ok ? v : parse((await redis(['GET', k]))[0]); };
const mine = d => d.off ? { state: 'off' } : { state: 'done', give: d.give, name: d.name };
module.exports = endpoint(async (b, me) => {
  if (b.do === 'new') { // want: 0 any card the owner misses, -1 a gift, or one card
    if (!isCard(b.give) || !(b.want === 0 || b.want === -1 || isCard(b.want)) || b.want === b.give) return [400, { error: 'Bad offer' }];
    const day = 'sw:' + me + ':' + Math.floor(Date.now() / 864e5), [n] = await redis(['INCR', day], ['EXPIRE', day, 90000]); if (n > 40) return [429, { error: 'Too many offers today' }];
    const id = crypto.randomBytes(9).toString('base64url'); await redis(['SET', 'swap:' + id, JSON.stringify({ from: me, name: cleanName(b.name), give: b.give, want: b.want }), 'EX', OPEN]); return [200, { id }];
  }
  if (b.do === 'check') { // the owner asks how the offers are doing
    if (!Array.isArray(b.ids) || !b.ids.length || b.ids.length > 5 || !b.ids.every(x => ID.test(x))) return [400, { error: 'Bad list' }];
    const v = await redis(...b.ids.flatMap(x => [['GET', 'swap:' + x], ['GET', 'swapdone:' + x]]));
    return [200, { rows: b.ids.map((id, i) => { const o = parse(v[i * 2]), d = parse(v[i * 2 + 1]); return d && d.from === me ? { id, ...mine(d) } : { id, state: o && o.from === me ? 'open' : 'gone' }; }) }];
  }
  if (!ID.test(b.id || '')) return [400, { error: 'Bad id' }];
  const [o, d] = await both(b.id);
  if (b.do === 'cancel') { if (d) return d.from === me ? [200, mine(d)] : [403, { error: 'Not yours' }]; if (!o) return [200, { state: 'gone' }]; if (o.from !== me) return [403, { error: 'Not yours' }]; return [200, mine(await settle(b.id, { from: me, off: 1 }))]; }
  // which cards the owner still misses, from the online save
  const need = async () => { const s = parse((await redis(['GET', 'save:' + o.from]))[0]), col = (s && s.save.col) || {}; return Array.from({ length: 24 }, (_, i) => i + 1).filter(i => !col[i]); };
  if (b.do === 'see') {
    if (d) return [200, { state: d.by === me ? 'yours' : 'done' }]; if (!o) return [404, { error: 'No offer' }];
    return [200, { state: 'open', mine: o.from === me, name: o.name, give: o.give, want: o.want, need: o.want ? [] : await need() }];
  }
  if (b.do === 'take') {
    const got = x => [200, { state: 'done', give: x.gave, paid: x.give, name: x.owner }]; // asking twice gives the same answer
    if (d) return d.by === me ? got(d) : [409, { error: 'Taken' }]; if (!o) return [404, { error: 'No offer' }]; if (o.from === me) return [400, { error: 'Your own offer' }];
    const pay = o.want < 0 ? 0 : b.give; if (o.want > 0 ? pay !== o.want : o.want === 0 && !(isCard(pay) && (await need()).includes(pay))) return [400, { error: 'Wrong card' }];
    const x = await settle(b.id, { from: o.from, by: me, give: pay, gave: o.give, name: cleanName(b.name), owner: o.name }); return x.by === me ? got(x) : [409, { error: 'Taken' }];
  }
  return [400, { error: 'Bad request' }];
});
