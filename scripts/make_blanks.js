// Buat format kosong surat permohonan dan surat pernyataan (.docx) ke folder template/
global.PSA = require('../src/engine.js'); global.docx = require('docx');
const DocGen = require('../src/docgen.js'), fs = require('fs'), path = require('path');
(async () => {
  for (const f of DocGen.blank()) {
    fs.writeFileSync(path.join(__dirname, '..', 'template', f.name), await docx.Packer.toBuffer(f.doc));
    console.log('template/' + f.name);
  }
})();
