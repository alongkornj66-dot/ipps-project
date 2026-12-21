// copies a .docx, renaming the font TH SarabunPSK -> TH Sarabun New in every XML part
const fs = require('fs'); const JSZip = require('jszip');
(async () => {
  const z = await JSZip.loadAsync(fs.readFileSync(process.argv[2]));
  let n = 0;
  for (const name of Object.keys(z.files)) {
    if (!/\.xml$/.test(name)) continue;
    const s = await z.file(name).async('string');
    if (s.includes('TH SarabunPSK')) { z.file(name, s.split('TH SarabunPSK').join('TH Sarabun New')); n++; }
  }
  fs.writeFileSync(process.argv[3], await z.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
  console.log('parts changed', n);
})();
