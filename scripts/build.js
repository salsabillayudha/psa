// Gabungkan src/page.html + engine + docgen + template Excel (base64) menjadi satu file index.html
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const r = p => fs.readFileSync(path.join(root, p));
let h = r('src/page.html').toString('utf8');
h = h.replace('__TPL_B64__', () => r('template/Template_Permohonan_PSA_KEP-239.xlsx').toString('base64'))
     .replace('__ENGINE__', () => r('src/engine.js').toString('utf8'))
     .replace('__DOCGEN__', () => r('src/docgen.js').toString('utf8'));
fs.writeFileSync(path.join(root, 'index.html'), h);
console.log('index.html', h.length, 'bytes');
