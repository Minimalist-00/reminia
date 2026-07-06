const fs = require('fs');
const path = require('path');

const enJson = JSON.parse(fs.readFileSync('src/locales/en.json', 'utf-8'));
const allKeys = Object.keys(enJson);

const { execSync } = require('child_process');
const output = execSync("grep -ro \"t(['\\\"][^'\\\"]*['\\\"])\" src").toString();

const matches = output.match(/t\(['"]([^'"]+)['"]\)/g) || [];
const uniqueKeys = new Set();
matches.forEach(m => {
  const match = m.match(/t\(['"]([^'"]+)['"]\)/);
  if (match) uniqueKeys.add(match[1]);
});

const missing = [];
for (const key of uniqueKeys) {
  if (!allKeys.includes(key)) {
    missing.push(key);
  }
}

console.log("Missing keys:");
console.log(missing.join('\n'));
