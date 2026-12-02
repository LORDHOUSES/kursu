// KÜRSÜ derleme: client/shell.html + base.css + motor dosyaları -> public/index.html (tek dosya)
import { readFileSync, writeFileSync } from 'node:fs';
const r = p => readFileSync(new URL(p, import.meta.url), 'utf8');
let h = r('./client/shell.html');
const parts = { '/*CSS*/': r('./client/base.css'), '/*MOD*/': r('./src/mod.js'), '/*ENGINE*/': r('./src/engine.js'), '/*GOV*/': r('./src/gov.js'), '/*ROOM*/': r('./src/room.js'), '/*MAP*/': r('./src/map.json'), '/*APP*/': r('./client/app.js') + '\n' + r('./client/fx.js') };
for (const [k, v] of Object.entries(parts)) { if (!h.includes(k)) throw new Error('yer tutucu yok: ' + k); h = h.split(k).join(v.replace(/<\/script/gi, '<\\/script')); }
writeFileSync(new URL('./public/index.html', import.meta.url), h);
writeFileSync(new URL('./public/robots.txt', import.meta.url), 'User-agent: *\nAllow: /\nDisallow: /api/\n');
console.log('public/index.html', (h.length / 1024).toFixed(0) + ' KB');
