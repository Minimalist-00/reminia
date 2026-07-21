const fs = require('fs');
const path = require('path');
const globSync = require('glob').globSync;

// Read the existing build_en_json.ts to extract translations
const buildEnJsonPath = path.join(process.cwd(), 'scripts/build_en_json.ts');
const buildEnJsonContent = fs.readFileSync(buildEnJsonPath, 'utf8');

// Find all t('...') in src
const files = globSync('src/**/*.{ts,tsx}');
const allKeys = new Set();

const regexes = [
  /(?:^|[^a-zA-Z0-9_])t\('([^']+)'\)/g,
  /(?:^|[^a-zA-Z0-9_])t\("([^"]+)"\)/g,
  /(?:^|[^a-zA-Z0-9_])t\(`([^`]+)`\)/g,
];

for (const file of files) {
  const content = fs.readFileSync(file, 'utf8');
  for (const regex of regexes) {
    let match;
    while ((match = regex.exec(content)) !== null) {
      allKeys.add(match[1]);
    }
  }
}

// Find keys not in buildEnJsonContent
const missingKeys = [];
for (const key of allKeys) {
  // Rough check if key is in build_en_json.ts (in keys array or translations object)
  if (!buildEnJsonContent.includes(`"${key}"`) && !buildEnJsonContent.includes(`'${key}'`)) {
    missingKeys.push(key);
  }
}

console.log(JSON.stringify(missingKeys, null, 2));
