const fs = require('fs');
const globSync = require('glob').globSync;

const files = globSync('src/**/*.{ts,tsx}');
const japaneseRegex = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/;
// Match t('...') or t("...") or t(`...`)
const tRegex = /(?:^|[^a-zA-Z0-9_])t\(['"`](.*?)['"`]\)/g;
// Match console.log, comments, etc.
const ignoreRegex = /^\s*(\/\/|\/\*|\*|console\.)/;

const results = [];

for (const file of files) {
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (ignoreRegex.test(line)) continue;
    
    // Check if line contains Japanese
    if (japaneseRegex.test(line)) {
      // Remove all t('...') parts
      const lineWithoutT = line.replace(tRegex, '');
      // If still contains Japanese, it might be un-translated
      if (japaneseRegex.test(lineWithoutT)) {
        // Also ignore toast with some variable that might not be translated if it's already translated, wait... 
        results.push(`${file}:${i + 1}: ${line.trim()}`);
      }
    }
  }
}

fs.writeFileSync('scripts/untranslated_ja.txt', results.join('\n'));
console.log(`Found ${results.length} potentially untranslated lines.`);
