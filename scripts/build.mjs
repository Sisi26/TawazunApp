import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { LEGAL } from '../src/legal.js';

await build({ entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'iife', target: ['es2020', 'safari15'], outfile: 'www/app.js', legalComments: 'eof' });

rmSync('www/fonts', { recursive: true, force: true });
mkdirSync('www/fonts', { recursive: true });
let fonts = '';
for (const w of [400, 500, 700, 800]) for (const sub of ['arabic', 'latin']) {
  const f = `tajawal-${sub}-${w}-normal.woff2`;
  cpSync(`node_modules/@fontsource/tajawal/files/${f}`, `www/fonts/${f}`);
  const range = sub === 'arabic' ? 'U+0600-06FF,U+0750-077F,U+08A0-08FF,U+200C-200E,U+2010-2011,U+FB50-FDFF,U+FE70-FEFF' : 'U+0000-00FF,U+2000-206F,U+2212';
  fonts += `@font-face{font-family:'Tajawal';font-weight:${w};font-display:swap;src:url(fonts/${f}) format('woff2');unicode-range:${range}}\n`;
}
for (const [dir, file] of [['regular', 'Phosphor'], ['fill', 'Phosphor-Fill'], ['bold', 'Phosphor-Bold']]) {
  const base = `node_modules/@phosphor-icons/web/src/${dir}`;
  cpSync(`${base}/${file}.woff2`, `www/fonts/${file}.woff2`);
  fonts += readFileSync(`${base}/style.css`, 'utf8').replace(/src:[^;]*?;/s, `src:url(fonts/${file}.woff2) format("woff2");`) + '\n';
}
execFileSync('npx', ['tailwindcss', '-i', 'src/styles.css', '-o', 'www/app.css', '--minify'], { stdio: 'inherit' });
writeFileSync('www/app.css', fonts + readFileSync('www/app.css', 'utf8'));

// Hostable legal pages (stores require public privacy and account-deletion URLs).
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
mkdirSync('docs/legal', { recursive: true });
for (const [key, page] of Object.entries(LEGAL)) {
  const body = ['ar', 'en'].map((l) => { const [title, lines] = page[l](); return `<section lang="${l}" dir="${l === 'ar' ? 'rtl' : 'ltr'}"><h1>${esc(title)}</h1>${lines.map((x) => `<p>${esc(x)}</p>`).join('')}</section>`; }).join('<hr>');
  writeFileSync(`docs/legal/${key}.html`, `<!DOCTYPE html><html lang="ar"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tawazun - ${key}</title><body style="font-family:sans-serif;max-width:40rem;margin:auto;padding:1rem;line-height:1.7">${body}</body></html>`);
}
