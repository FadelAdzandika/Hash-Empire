// Redis over HTTP (Upstash). Vercel sets the two variables when the database is connected to the project.
const crypto = require('crypto');
const url = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL, token = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const CODE = /^[A-HJ-NP-Z2-9]{16}$/, MAX = 40000, KEEP = 60 * 60 * 24 * 365;

async function redis(...cmds) {
  const r = await fetch(url() + '/pipeline', { method: 'POST', headers: { authorization: 'Bearer ' + token(), 'content-type': 'application/json' }, body: JSON.stringify(cmds) });
  if (!r.ok) throw Error('database ' + r.status);
  return (await r.json()).map(x => { if (x.error) throw Error(x.error); return x.result; });
}
const ID = /^[\w-]{12}$/, isCard = x => Number.isInteger(x) && x > 0 && x < 25;
const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 32);
const num = (v, lo, hi) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi;
const cleanName = n => String(n || '').normalize('NFKC').replace(/[^\p{L}\p{N} _.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);

// only the shape the game writes is stored
function cleanSave(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return null;
  if (!num(s.cash, 0, 1e60) || !num(s.coins, 0, 1e60) || !num(s.earned, 0, 1e60) || ![0, 1, 2, 3].includes(s.stage) || !num(s.goal, 0, 1e4) || !num(s.tune ?? 0, 0, 1000) || ![0, 1, 2, 3].includes(s.mine ?? 0)) return null;
  const spec = x => x === undefined || (Number.isInteger(x) && x >= 0 && x <= 16), int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, line = (v, n) => typeof v === 'string' && v.length <= n, card = c => c === null || (c && num(c.t, 1, 6) && Number.isInteger(c.t) && spec(c.s) && (c.m === undefined || (int(c.m, 1, 2) && int(c.k, 0, 11) && int(c.l, 0, 7) && line(c.n, 14)))), deal = c => c && int(c.c, 0, 3) && num(c.n, 0, 1e60) && num(c.pay, 0, 1e60), swap = x => x && ID.test(x.id) && isCard(x.give), list = (a, n, f) => Array.isArray(a) && a.length <= n && a.every(f);
  if (!list(s.racks, 40, r => r && list(r.c, 6, card)) || !s.racks.length || !list(s.boxes, 8, b => b && num(b.t, 1, 6) && num(b.n, 1, 6)) || !list(s.ways ?? [], 8, w => w && num(w.eta, 0, 60) && num(w.d, 1, 60) && num(w.v, 0, 1e60) && list(w.b, 8, b => b && num(b.t, 1, 6) && num(b.n, 1, 6))) || !list(s.hand, 6, c => c && card(c)) || !list(s.alb ?? [], 16, x => x && spec(x)) || !(s.col === undefined || (s.col && typeof s.col === 'object' && !Array.isArray(s.col) && Object.entries(s.col).every(([k, n]) => /^\d\d?$/.test(k) && +k > 0 && +k <= 24 && num(n, 1, 1e6)))) || !list(s.tr ?? [], 5, swap) || !list(s.inv ?? [], 5, swap) || !list(s.tk ?? [], 40, x => ID.test(x)) || !list(s.own ?? [], 60, x => /^[a-z]{3,6}\.\d\d?$/.test(x)) || !list(s.reg ?? [], 8, x => num(x, 0, 1e6)) || !(s.dec === undefined || (s.dec && typeof s.dec === 'object' && !Array.isArray(s.dec) && Object.entries(s.dec).every(([k, n]) => /^[a-z]{3,6}$/.test(k) && Number.isInteger(n) && num(n, 0, 20)))) || !list(s.show ?? [], 6, x => Number.isInteger(x) && x >= 0 && x <= 24) || !(s.job === undefined || s.job === null || (num(s.job.w, 0, 20) && num(s.job.t, 1, 6) && num(s.job.n, 1, 6) && num(s.job.pay, 0, 1e60))) || !list(s.news ?? [], 5, n => n && typeof n === 'object') || !num(s.stars ?? 0, 0, 1e5) || !num(s.runs ?? 0, 0, 1e5) || !num(s.base ?? 0, 0, 1e60)) return null;
  if ((s.con && !(deal(s.con) && num(s.con.got, 0, 1e60) && num(s.con.due, 0, 1e9))) || (s.deals && !(list(s.deals.o, 3, deal) && num(s.deals.day, 0, 1e9))) || !num(s.cons ?? 0, 0, 1e6) || (s.nick !== undefined && !line(s.nick, 14)) || (s.me && !(typeof s.me === 'object' && !Array.isArray(s.me) && Object.keys(s.me).length <= 40 && Object.entries(s.me).every(([k, v]) => /^[a-z]{1,2}$/.test(k) && (int(v, 0, 100) || int(v, 0x1000000, 0x1ffffff)))))) return null;
  const tally = (o, hi) => o === undefined || (o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length <= 60 && Object.entries(o).every(([k, v]) => /^[a-z]{2,6}$/.test(k) && int(v, 0, hi))); if (!tally(s.ach, 3) || !tally(s.cn, 1e9)) return null;
  if (s.cat && !(typeof s.cat.n === 'string' && s.cat.n.length <= 12 && [0, 1, 2, 3].includes(s.cat.c))) return null;
  return JSON.stringify(s).length <= MAX ? s : null;
}

// wraps an endpoint: POST and JSON only, checks the code, limits requests per address
// open: the endpoint checks the code by itself
function endpoint(fn, open) {
  return async (req, res) => {
    const send = (status, body) => { res.statusCode = status; res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(body)); };
    if (req.method !== 'POST') return send(405, { error: 'POST only' });
    if (!url() || !token()) return send(503, { error: 'No database connected' });
    try {
      let b = req.body; if (typeof b === 'string') b = JSON.parse(b);
      if (!b || (!open && !CODE.test(b.code || ''))) return send(400, { error: 'Bad code' });
      const ip = hash(String(req.headers['x-real-ip'] || (req.socket && req.socket.remoteAddress) || '')), key = 'rl:' + ip + ':' + Math.floor(Date.now() / 60000), [n] = await redis(['INCR', key], ['EXPIRE', key, 120]);
      if (n > 60) return send(429, { error: 'Too many requests' });
      const [status, body] = await fn(b, hash(String(b.code || '')), ip); send(status, body);
    } catch (e) { if (e instanceof SyntaxError) return send(400, { error: 'Bad JSON' }); console.error(e.message); send(500, { error: 'Database error' }); }
  };
}
module.exports = { hash, CODE, redis, endpoint, cleanSave, cleanName, KEEP, ID, isCard };
