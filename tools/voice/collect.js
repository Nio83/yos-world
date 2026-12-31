// Writes voice/script.json: every sentence the narrator needs, in groups.
// node tools/voice/collect.js   (needs playwright, acorn and acorn-walk)
const fs = require('fs'), path = require('path'), http = require('http'), acorn = require('acorn'), walk = require('acorn-walk'), { chromium } = require('playwright'), ROOT = path.join(__dirname, '../..');
// Sentences written straight into the code. Pieces with a changing word in them are listed in lines.js instead.
const src = { goals: [] }, ok = s => /^["“]?[A-Z0-9]/.test(s) && /[.!?]["”]?$/.test(s) && /[a-z]{2}/i.test(s) && !/[<>{}=*+_;\u0001]|diffuseColor|Factor|smoothstep|\w\(\w/.test(s), cut = t => (t.match(/[^.!?]+[.!?]+["”]?|[^.!?]+$/g) || []).map(s => s.trim());
for (const f of fs.readdirSync(path.join(ROOT, 'js'))) {
  if (f === 'ferrari.js') continue; const L = src[f.slice(0, -3)] = [], ast = acorn.parse(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), { ecmaVersion: 'latest' });
  walk.full(ast, n => { if (n.type === 'Literal' && typeof n.value === 'string') L.push(...cut(n.value).filter(ok)); if (n.type === 'TemplateLiteral') L.push(...cut(n.quasis.map(q => q.value.cooked).join('\u0001')).filter(ok)); if (f === 'hints.js' && n.type === 'Property' && n.key.name === 'goal' && n.value.type === 'Literal') src.goals.push(n.value.value); });
}
(async () => {
  const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }, srv = http.createServer((q, r) => { const f = path.join(ROOT, q.url.split('?')[0].replace(/\/$/, '/index.html')); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); await p.route('**/fonts.g*/**', r => r.abort()); await p.addInitScript(() => { const raf = window.requestAnimationFrame; window.requestAnimationFrame = f => /loop/.test(f.name) ? 0 : raf(f); }); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.G && G.ready, null, { timeout: 120000 }); await p.evaluate(s => { window.voiceSrc = s; }, src); await p.addScriptTag({ path: path.join(__dirname, 'lines.js') });
  const out = await p.evaluate(() => voiceLines()); fs.writeFileSync(path.join(ROOT, 'voice/script.json'), JSON.stringify(out, null, 0).replace(/\],\[/g, '],\n[')); for (const g in out) console.log(g, out[g].length); console.log('total', Object.values(out).flat().length); process.exit();
})();
