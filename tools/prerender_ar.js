// Writes the Arabic text straight into index.html, so the default (Arabic) page needs no
// re-translation in the browser. English is still applied by app.js when chosen.
// Usage: node tools/prerender_ar.js
const fs = require('fs');
const src = fs.readFileSync('assets/js/i18n.js', 'utf8');
const translations = new Function(src + '; return translations;')();
const ar = translations.ar;
let html = fs.readFileSync('index.html', 'utf8');
let n = 0, missing = [];
html = html.replace(/(<([a-zA-Z0-9]+)\b[^>]*\sdata-i18n="([^"]+)"[^>]*>)([^<]*)(<\/\2>)/g, (m, open, tag, key, text, close) => {
    if (ar[key] === undefined) { missing.push(key); return m; }
    n++;
    const t = ar[key].replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return open + t + close;
});
html = html.replace(/<html lang="[^"]*" dir="[^"]*"/, '<html lang="ar" dir="rtl"');
if (!/data-prerendered/.test(html)) html = html.replace('<html lang="ar"', '<html data-prerendered="ar" lang="ar"');
fs.writeFileSync('index.html', html);
console.log('translated', n, 'missing', missing.length, missing.slice(0, 10));
