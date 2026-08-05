const fs = require('fs');
const path = require('path');
const { PDFParse } = require('pdf-parse');

function parseLine(line) {
  line = line.trim();
  if (!line || line.startsWith('字彙') || line.startsWith('==') || line.startsWith('Task') || line.startsWith('Log')) {
    return null;
  }

  let level = '';
  if (line.match(/\s+中高級(\s+L\d+)?$/)) {
    level = '中高級';
  } else if (line.match(/\s+中級(\s+L\d+)?$/)) {
    level = '中級';
  } else if (line.match(/\s+初級(\s+L\d+)?$/)) {
    level = '初級';
  }

  if (!level) return null;

  let cleanLine = line.replace(/(\s+(初級|中級|中高級))(\s+L\d+)?$/, '').trim();

  const regex = /^([A-Za-z0-9\s\.\'\-\/\(\)]+?)\s+([a-z\.\/\(\)\s\-]+?)\s+([\u4e00-\u9fa5\uff0c\u3001\u3002\u2026\uFF08\uFF09\(\)\/\s\w=\-\.\'\,\;\:\!\?\–\—\“\”\’]+)$/;
  const m = cleanLine.match(regex);

  if (m) {
    let word = m[1].trim();
    let pos = m[2].trim();
    let rest = m[3].trim();

    let meaning = rest;
    let note = '';

    if (rest.includes('=')) {
      const eqIdx = rest.indexOf('=');
      meaning = rest.substring(0, eqIdx).trim();
      note = rest.substring(eqIdx).trim();
    }

    word = word.replace(/\s+/g, ' ');

    if (word && meaning) {
      return { word, pos, meaning, note, level };
    }
  }
  return null;
}

async function parsePdf(fileName) {
  const filePath = path.join(__dirname, '..', fileName);
  const dataBuffer = fs.readFileSync(filePath);
  const parser = new PDFParse(new Uint8Array(dataBuffer));
  const result = await parser.getText();
  const lines = result.text.split('\n');

  const items = [];
  for (const line of lines) {
    const item = parseLine(line);
    if (item) {
      items.push(item);
    }
  }
  return items;
}

async function main() {
  const elemItems = await parsePdf('GEPT_Elementary.pdf');
  const interItems = await parsePdf('GEPT_Intermediate.pdf');
  const highItems = await parsePdf('GEPT_High-Intermediate.pdf');

  const dirs = [
    path.join(__dirname, '..', 'data'),
    path.join(__dirname, '..', 'static', 'data'),
    path.join(__dirname, '..', 'assets', 'data')
  ];

  for (const d of dirs) {
    if (!fs.existsSync(d)) {
      fs.mkdirSync(d, { recursive: true });
    }
    fs.writeFileSync(path.join(d, 'elementary.json'), JSON.stringify(elemItems, null, 2), 'utf8');
    fs.writeFileSync(path.join(d, 'intermediate.json'), JSON.stringify(interItems, null, 2), 'utf8');
    fs.writeFileSync(path.join(d, 'high_intermediate.json'), JSON.stringify(highItems, null, 2), 'utf8');
  }

  console.log('Successfully generated elementary.json (', elemItems.length, '), intermediate.json (', interItems.length, '), high_intermediate.json (', highItems.length, ')');
}

main().catch(console.error);
