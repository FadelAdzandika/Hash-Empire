const { redis, endpoint, cleanSave, cleanName, KEEP } = require('../server/db.js');
module.exports = endpoint(async (b, id) => {
  const save = cleanSave(b.save); if (!save) return [400, { error: 'Bad save' }];
  const [old] = await redis(['GET', 'save:' + id]), prev = old ? JSON.parse(old) : null;
  if (prev && !b.force && prev.rev !== b.rev) return [409, { rev: prev.rev, save: prev.save }]; // another device saved in between
  const rev = (prev ? prev.rev : 0) + 1, name = cleanName(b.name), grade = [1, 2, 3, 4, 5].includes(save.gr?.[save.stage]) ? save.gr[save.stage] : 0;
  const cmds = [['SET', 'save:' + id, JSON.stringify({ rev, name, save }), 'EX', KEEP]];
  // no name means not on the board
  if (name) cmds.push(['ZADD', 'top', 'GT', Math.floor(save.earned), id], ['HSET', 'who', id, JSON.stringify({ name, stage: save.stage, grade })], ['ZREVRANK', 'top', id]); else cmds.push(['ZREM', 'top', id], ['HDEL', 'who', id]);
  const out = await redis(...cmds); return [200, { rev, id: name ? id : '', rank: name ? out[3] + 1 : 0 }];
});
