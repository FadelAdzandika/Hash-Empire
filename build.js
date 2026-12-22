// Bundles everything into one standalone index.html.  Usage: node build.js [out] [test-hook.js]
const fs = require('fs'), p = require('path'), D = __dirname, src = f => fs.readFileSync(p.join(D, 'src', f), 'utf8');
const out = process.argv[2] || p.join(D, 'index.html'), hook = process.argv[3] ? fs.readFileSync(process.argv[3], 'utf8') : '';
const script = s => s ? '<script>\n' + s.replace(/<\/script/gi, '<\\/script') + '\n</script>\n' : '';
const game = process.env.HE_GAME ? fs.readFileSync(process.env.HE_GAME, 'utf8') : src('game.js');
fs.writeFileSync(out, '<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hash Empire</title>\n<style>\n' + src('style.css') + '\n</style></head><body>\n<div id="app"></div>\n'
  + script(fs.readFileSync(p.join(D, 'vendor', 'three.min.js'), 'utf8')) + ['layout.js', 'sim.js', 'models.js', 'world.js', 'icons.js', 'stubs.js'].map(f => script(src(f))).join('') + script(hook) + script(game) + '</body></html>');
console.log('built', p.basename(out), Math.round(fs.statSync(out).size / 1024) + ' KB');
