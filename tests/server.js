// Local copy of the online version: the page, the API, and a small in-memory stand-in for Redis.  Usage: node tests/server.js [port]
const http = require('http'), fs = require('fs'), p = require('path'), { execFileSync } = require('child_process'), D = p.join(__dirname, '..');
exports.start = async (port = 0) => {
  const kv = new Map(), z = new Map(), h = new Map(), sorted = () => [...z].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : -1));
  const run = ([c, k, ...a]) => ({ GET: () => kv.get(k) ?? null, SET: () => a.includes('NX') && kv.has(k) ? null : (kv.set(k, a[0]), 'OK'), DEL: () => +kv.delete(k), INCR: () => { kv.set(k, (+kv.get(k) || 0) + 1); return kv.get(k); }, EXPIRE: () => 1, ZADD: () => { const [, s, m] = a; if (!(z.get(m) >= s)) z.set(m, s); return 1; }, ZREM: () => +z.delete(a[0]), ZREVRANK: () => sorted().findIndex(x => x[0] === a[0]), ZREVRANGE: () => sorted().slice(a[0], a[1] + 1).flatMap(x => [x[0], String(x[1])]), HSET: () => (h.set(a[0], a[1]), 1), HDEL: () => +h.delete(a[0]), HMGET: () => a.map(f => h.get(f) ?? null) })[c]();
  const body = q => new Promise(r => { let s = ''; q.on('data', d => s += d); q.on('end', () => r(s)); });
  const db = http.createServer(async (q, s) => { const c = JSON.parse(await body(q)); s.end(JSON.stringify(c.map(x => ({ result: run(x) })))); }); await new Promise(r => db.listen(0, '127.0.0.1', r));
  process.env.KV_REST_API_URL = 'http://127.0.0.1:' + db.address().port; process.env.KV_REST_API_TOKEN = 'local';
  const out = p.join(require('os').tmpdir(), 'he-' + process.pid + '.html'); execFileSync('node', [p.join(D, 'build.js'), out]); const page = fs.readFileSync(out); fs.rmSync(out);
  const web = http.createServer(async (q, s) => { const m = /^\/api\/(save|load|top|visit|forget|swap|account)$/.exec(q.url); if (m) { q.body = await body(q); return require('../api/' + m[1] + '.js')(q, s); } if (q.url.split('?')[0] !== '/') { s.statusCode = 404; return s.end(); } s.setHeader('content-type', 'text/html'); s.end(page); });
  await new Promise(r => web.listen(port, '127.0.0.1', r)); return { url: 'http://127.0.0.1:' + web.address().port, kv, z, h, stop() { web.close(); db.close(); web.closeAllConnections(); db.closeAllConnections(); } };
};
if (require.main === module) exports.start(+process.argv[2] || 5180).then(s => console.log('Hash Empire on ' + s.url));
