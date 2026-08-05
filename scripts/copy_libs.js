const fs = require('fs');
const path = require('path');

const libs = [
  { name: 'xlsx.full.min.js', pkgPath: 'node_modules/xlsx/dist/xlsx.full.min.js' },
  { name: 'html2pdf.bundle.min.js', pkgPath: 'node_modules/html2pdf.js/dist/html2pdf.bundle.min.js' },
  { name: 'docx.iife.js', pkgPath: 'node_modules/docx/dist/index.iife.js' }
];

const destDir = path.join(__dirname, '..', 'static', 'js');
if (!fs.existsSync(destDir)) {
  fs.mkdirSync(destDir, { recursive: true });
}

for (const lib of libs) {
  const src = path.join(__dirname, '..', lib.pkgPath);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(destDir, lib.name));
    console.log(`Copied ${lib.name} successfully.`);
  } else {
    console.warn(`Source not found: ${src}`);
  }
}
