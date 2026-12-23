const { redis, endpoint } = require('../server/db.js');
module.exports = endpoint(async (b, id) => { const [own] = await redis(['GET', 'own:' + id]); await redis(...(own ? [['DEL', own], ['DEL', 'own:' + id]] : []), ['DEL', 'save:' + id], ['ZREM', 'top', id], ['HDEL', 'who', id]); return [200, { ok: true }]; });
