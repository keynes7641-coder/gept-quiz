const fs = require('fs');
const path = require('path');
const { PDFParse } = require('pdf-parse');

const knownPos = [
  'art.', 'adv.', 'noun', 'verb', 'adj.', 'prep.', 'conj.', 'aux.', 'pron.', 'interj.',
  'determiner', 'number', 'noun/verb', 'verb/noun', 'adj./noun', 'noun/adj.',
  'adj./adv.', 'adv./adj.', 'prep./adv.', 'adv./prep.', 'prep./conj./adv.',
  'adj./pron./adv.', 'pron./adj.', 'adj./pron.', 'number/pron./noun/adj.',
  'verb/adj.', 'adj./verb', 'pron./conj.', 'determiner/conj.', 'verb/noun/adj.',
  'noun/adj./verb', 'verb/noun/aux.', 'adj./noun/adv.', 'adv./adj./noun',
  'pron./conj./adj./noun', 'noun/adj./prep./adv.', 'adj./prep./pron./noun',
  'adj./verb/adv.', 'verb/verb(aux.)', 'interj./verb/noun', 'noun/interj.',
  'adv./conj.', 'conj./adv.', 'conj./prep.', 'prep./conj.', 'prep./inf.',
  'adj./verb/noun', 'adv./adj./prep.', 'prep./adv./adj./noun', 'noun/adv./adj.',
  'verb/noun/adj.', 'adj./adv./noun', 'number/pron./noun/adj.', 'noun/verb/adj.'
];

function parseLine(line) {
  line = line.trim();
  if (!line || line.startsWith('字彙') || line.startsWith('==') || line.startsWith('Task') || line.startsWith('Log')) {
    return null;
  }

  // Check level tag at the end of line
  let level = '';
  if (line.match(/\s+中高級(\s+L\d+)?$/)) {
    level = '中高級';
  } else if (line.match(/\s+中級(\s+L\d+)?$/)) {
    level = '中級';
  } else if (line.match(/\s+初級(\s+L\d+)?$/)) {
    level = '初級';
  }

  if (!level) return null;

  // Clean trailing level tag and academic code
  let cleanLine = line.replace(/(\s+(初級|中級|中高級))(\s+L\d+)?$/, '').trim();

  // Pattern: Word POS Meaning [Note]
  // Match word (English letters, spaces, numbers, hyphen, dot, apostrophe, slash, parentheses)
  // Match pos (known pos list or English letters/slashes/dots)
  // Match meaning (Chinese characters & punctuation)
  const regex = /^([A-Za-z0-9\s\.\'\-\/\(\)]+?)\s+([a-z\.\/\(\)\s\-]+?)\s+([\u4e00-\u9fa5\uff0c\u3001\u3002\u2026\uFF08\uFF09\(\)\/\s\w=\-\.\'\,\;\:\!\?\–\—\“\”\’]+)$/;
  const m = cleanLine.match(regex);

  if (m) {
    let word = m[1].trim();
    let pos = m[2].trim();
    let rest = m[3].trim();

    let meaning = rest;
    let note = '';

    // If rest contains '=' or note pattern
    if (rest.includes('=')) {
      const eqIdx = rest.indexOf('=');
      meaning = rest.substring(0, eqIdx).trim();
      note = rest.substring(eqIdx).trim();
    }

    // Clean word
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
  const levelCounts = { '初級': 0, '中級': 0, '中高級': 0 };

  for (const line of lines) {
    const item = parseLine(line);
    if (item) {
      items.push(item);
      levelCounts[item.level] = (levelCounts[item.level] || 0) + 1;
    }
  }

  console.log(`=== ${fileName} ===`);
  console.log(`Parsed total items: ${items.length}`);
  console.log(`Level breakdown:`, levelCounts);
  return items;
}

async function main() {
  const elem = await parsePdf('GEPT_Elementary.pdf');
  const inter = await parsePdf('GEPT_Intermediate.pdf');
  const high = await parsePdf('GEPT_High-Intermediate.pdf');
}

main().catch(console.error);
