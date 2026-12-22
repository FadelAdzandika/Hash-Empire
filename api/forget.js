const { redis, endpoint } = require('../server/db.js');
module.exports = endpoint(async (b, id) => { await redis(['DEL', 'save:' + id], ['ZREM', 'top', id], ['HDEL', 'who', id]); return [200, { ok: true }]; });
