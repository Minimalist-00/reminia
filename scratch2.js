const fs = require('fs');

const enJson = JSON.parse(fs.readFileSync('src/locales/en.json', 'utf-8'));
const scriptContent = fs.readFileSync('scripts/build_en_json.ts', 'utf-8');

const { execSync } = require('child_process');
const output = execSync("grep -ro \"t(['\\\"][^'\\\"]*['\\\"])\" src").toString();

const matches = output.match(/t\(['"]([^'"]+)['"]\)/g) || [];
const uniqueKeys = new Set();
matches.forEach(m => {
  const match = m.match(/t\(['"]([^'"]+)['"]\)/);
  if (match) uniqueKeys.add(match[1]);
});

const ignoreKeys = ['language', 'updated', 'T', 'birth_date', 'theme', 'tags', 'you@example.com', '••••••••', '/', '.', 'canvas', '2d', '-', '*'];
const allKeysSet = new Set(Object.keys(enJson));
uniqueKeys.forEach(k => {
  if (!ignoreKeys.includes(k)) allKeysSet.add(k);
});

allKeysSet.add('条件解除'); // Just added this

const newTranslations = {
  ...enJson,
  "後から追加できます": "Can be added later",
  "日付順 (新)": "Date (Newest)",
  "日付順 (古)": "Date (Oldest)",
  "思い出を検索...": "Search memories...",
  "カード表示に切り替え": "Switch to card view",
  "リスト表示に切り替え": "Switch to list view",
  "件": "items",
  "まだ思い出が登録されていません": "No memories registered yet",
  "条件解除": "Clear condition",
  "削除": "Delete"
};

const sortedKeys = Array.from(allKeysSet).sort();

let newScript = `import fs from 'fs';
import path from 'path';

const keys = [
${sortedKeys.map(k => `  ${JSON.stringify(k)}`).join(',\n')}
];

const translations: Record<string, string> = {
${sortedKeys.map(k => `  ${JSON.stringify(k)}: ${JSON.stringify(newTranslations[k] || k)}`).join(',\n')}
};

// Check existing en.json
const enJsonPath = path.join(process.cwd(), 'src/locales/en.json');
let existing = {};
try {
  existing = JSON.parse(fs.readFileSync(enJsonPath, 'utf-8'));
} catch (e) {
  // Ignore
}

const merged = { ...translations, ...existing };
fs.writeFileSync(enJsonPath, JSON.stringify(merged, null, 2));
console.log('en.json updated successfully.');
`;

fs.writeFileSync('scripts/build_en_json.ts', newScript);
