// Ekspor daftar pilihan (dropdown) untuk template Excel
global.PSA = require('../src/engine.js');
const D = require('../src/docgen.js'), fs = require('fs'), path = require('path');
const keys = Object.keys(PSA.PASAL).filter(k => k !== 'other');
fs.writeFileSync(path.join(__dirname, '..', 'template', 'lists.json'), JSON.stringify({ pasal: D.pasalOptions(), pasalKeys: keys, cols: D.COLS }));
console.log('lists.json ok');
