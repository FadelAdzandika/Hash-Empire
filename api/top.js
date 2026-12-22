const { redis, endpoint } = require('../server/db.js');
module.exports = endpoint(async (b, id) => {
  const [z] = await redis(['ZREVRANGE', 'top', 0, 29, 'WITHSCORES']), ids = z.filter((_, i) => i % 2 === 0); if (!ids.length) return [200, { rows: [] }];
  const [who] = await redis(['HMGET', 'who', ...ids]);
  return [200, { rows: ids.map((k, i) => who[i] && { ...JSON.parse(who[i]), earned: +z[i * 2 + 1], id: k, me: k === id }).filter(Boolean) }];
});
