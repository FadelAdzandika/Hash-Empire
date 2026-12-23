// Nickname and password, no email. The password is never stored: it only opens the box that holds the save code.
const crypto = require('crypto'), { promisify } = require('util'), scrypt = promisify(crypto.scrypt);
const { redis, endpoint, cleanName, hash, CODE, KEEP } = require('../server/db.js');
const key = n => 'acc:' + n.toLowerCase(), passOk = p => typeof p === 'string' && p.length >= 6 && p.length <= 100;
async function seal(code, pass) { const s = crypto.randomBytes(16), iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', await scrypt(pass.normalize('NFKC'), s, 32), iv), d = Buffer.concat([c.update(code), c.final()]); return { s: s.toString('base64'), iv: iv.toString('base64'), d: d.toString('base64'), t: c.getAuthTag().toString('base64') }; }
async function open(x, pass) { try { const B = v => Buffer.from(v, 'base64'), c = crypto.createDecipheriv('aes-256-gcm', await scrypt(pass.normalize('NFKC'), B(x.s), 32), B(x.iv)); c.setAuthTag(B(x.t)); return Buffer.concat([c.update(B(x.d)), c.final()]).toString(); } catch (e) { return null; } }
// true when this happened more than max times in the last few minutes
const often = async (name, max, sec) => { const k = 'tr:' + hash(name) + ':' + Math.floor(Date.now() / 1000 / sec), [n] = await redis(['INCR', k], ['EXPIRE', k, sec]); return n > max; }, SLOW = [429, { error: 'Too many tries. Wait a few minutes' }];

module.exports = endpoint(async (b, id, ip) => {
  const nick = cleanName(b.nick), k = key(nick);
  if (b.do === 'login') { // the only call without a save code: it hands the code out
    if (nick.length < 3 || !passOk(b.pass)) return [403, { error: 'Wrong nickname or password' }];
    if (await often('in' + k + ip, 10, 600) || await often('in' + k, 100, 3600)) return SLOW;
    const [v] = await redis(['GET', k]), a = v && JSON.parse(v), code = a && await open(a, b.pass); if (!code) return [403, { error: 'Wrong nickname or password' }];
    return [200, { code, nick: a.nick }];
  }
  if (!CODE.test(b.code || '')) return [400, { error: 'Bad code' }];
  if (b.do === 'join') {
    if (nick.length < 3) return [400, { error: 'A nickname needs 3 letters or more' }]; if (!passOk(b.pass)) return [400, { error: 'A password needs 6 characters or more' }];
    if (await often('new' + ip, 20, 3600)) return SLOW; const [has, save] = await redis(['GET', 'own:' + id], ['GET', 'save:' + id]); if (has) return [409, { error: 'This game already has an account' }]; if (!save) return [404, { error: 'No save yet' }];
    const [ok] = await redis(['SET', k, JSON.stringify({ nick, id, ...await seal(b.code, b.pass) }), 'NX', 'EX', KEEP]); if (!ok) return [409, { error: 'That nickname is taken' }];
    await redis(['SET', 'own:' + id, k, 'EX', KEEP]); return [200, { nick }];
  }
  if (b.do === 'pass') { // whoever still has the game open can set a new password
    if (!passOk(b.pass)) return [400, { error: 'A password needs 6 characters or more' }]; if (await often('pw' + id, 10, 3600)) return SLOW;
    const [k0] = await redis(['GET', 'own:' + id]); if (!k0) return [404, { error: 'No account' }]; const [v] = await redis(['GET', k0]), a = v && JSON.parse(v); if (!a || a.id !== id) return [404, { error: 'No account' }];
    await redis(['SET', k0, JSON.stringify({ nick: a.nick, id, ...await seal(b.code, b.pass) }), 'EX', KEEP]); return [200, { nick: a.nick }];
  }
  return [400, { error: 'Bad request' }];
}, true);
