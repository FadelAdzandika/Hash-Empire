const { redis, endpoint, cleanSave, cleanName, KEEP } = require('../server/db.js');
module.exports = endpoint(async (b, id) => {
  const save = cleanSave(b.save); if (!save) return [400, { error: 'Bad save' }];
  let name = cleanName(b.name); const [old, own, acc] = await redis(['GET', 'save:' + id], ['GET', 'own:' + id], ['GET', 'acc:' + name.toLowerCase()]), prev = old ? JSON.parse(old) : null;
  if (prev && !b.force && prev.rev !== b.rev) return [409, { rev: prev.rev, save: prev.save }]; // another device saved in between
  const rev = (prev ? prev.rev : 0) + 1, taken = !!(name && acc && JSON.parse(acc).id !== id), grade = [1, 2, 3, 4, 5].includes(save.gr?.[save.stage]) ? save.gr[save.stage] : 0;
  if (taken) name = ''; // a nickname with an account belongs to that account
  const cmds = [['SET', 'save:' + id, JSON.stringify({ rev, name, save }), 'EX', KEEP]];
  // no name means not on the board
  if (name) cmds.push(['ZADD', 'top', 'GT', Math.floor(save.earned), id], ['HSET', 'who', id, JSON.stringify({ name, stage: save.stage, grade })], ['ZREVRANK', 'top', id]); else cmds.push(['ZREM', 'top', id], ['HDEL', 'who', id]);
  if (own) cmds.push(['EXPIRE', 'own:' + id, KEEP], ['EXPIRE', own, KEEP]);
  const out = await redis(...cmds); return [200, { ...(taken && { taken }), rev, id: name ? id : '', rank: name ? out[3] + 1 : 0 }];
});
