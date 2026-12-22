const { redis, endpoint } = require('../server/db.js');
module.exports = endpoint(async (b, id) => { const [v] = await redis(['GET', 'save:' + id]); return v ? [200, JSON.parse(v)] : [404, { error: 'No save' }]; });
