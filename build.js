// Bundles everything into one standalone index.html.  Usage: node build.js [out] [test-hook.js]
const fs = require('fs'), p = require('path'), D = __dirname, src = f => fs.readFileSync(p.join(D, 'src', f), 'utf8');
const out = process.argv[2] || p.join(D, 'index.html'), hook = process.argv[3] ? fs.readFileSync(process.argv[3], 'utf8') : '';
const script = s => s ? '<script>\n' + s.replace(/<\/script/gi, '<\\/script') + '\n</script>\n' : '';
const game = process.env.HE_GAME ? fs.readFileSync(process.env.HE_GAME, 'utf8') : src('game.js');
// link preview and tab icon; the picture needs a full address, which Vercel provides at build time
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : '', desc = 'Build a mining rig by hand, plug it in, and grow it from a garage to the top of a tower. Free, plays in the browser.';
const head = `<meta name="description" content="${desc}"><meta property="og:title" content="Hash Empire"><meta property="og:description" content="${desc}"><meta property="og:type" content="website">` + (site ? `<meta property="og:url" content="${site}"><meta property="og:image" content="${site}/cover.jpg"><meta name="twitter:card" content="summary_large_image">` : '')
  + `<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='15' fill='%23f2bd3d'/%3E%3Cpath d='M10 8h4v6h4V8h4v16h-4v-6h-4v6h-4z' fill='%231d1604'/%3E%3C/svg%3E">\n`;
fs.mkdirSync(p.dirname(p.resolve(out)), { recursive: true }); if (process.env.VERCEL) fs.copyFileSync(p.join(D, 'art', 'cover.jpg'), p.join(p.dirname(out), 'cover.jpg'));
fs.writeFileSync(out, '<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hash Empire</title>\n' + head + '<style>\n' + src('style.css') + '\n</style></head><body>\n<div id="app"></div>\n'
  + script(fs.readFileSync(p.join(D, 'vendor', 'three.min.js'), 'utf8')) + ['past.js', 'layout.js', 'sim.js', 'models.js', 'cities.js', 'heights.js', 'world.js', 'cards.js', 'facade.js', 'cars.js', 'shops.js', 'mine.js', 'street.js', 'people.js', 'corner.js', 'decor.js', 'sound.js', 'clutter.js', 'cloud.js', 'gate.js', 'lab.js', 'medals.js', 'icons.js', 'stubs.js'].map(f => script(src(f))).join('') + script(hook) + script(game) + '</body></html>');
console.log('built', p.basename(out), Math.round(fs.statSync(out).size / 1024) + ' KB');
