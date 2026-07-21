const fs = require('fs');
const path = require('path');

const p = path.join(process.cwd(), 'scripts/build_en_json.ts');
let content = fs.readFileSync(p, 'utf8');

const newTranslations = {
  "カスタム順 (並び替え)": "Custom Order",
  "名前を編集": "Edit Name",
  "タグを削除しました": "Tag deleted successfully",
  "日": "Sun",
  "月": "Mon",
  "火": "Tue",
  "水": "Wed",
  "木": "Thu",
  "金": "Fri",
  "土": "Sat",
  "AGE_OLDER": "{diff} years older",
  "AGE_YOUNGER": "{diff} years younger",
  "AGE_SAME": "Same age",
  "AGE_FORMAT": "{age} years old",
  "DATE_FORMAT_YMD": "Born {m}/{d}/{y}",
  "DATE_FORMAT_MD": "Born {m}/{d}",
  "DATE_FORMAT_MONTH_DAY_RAW": "Born {raw}"
};

// Add to keys array
const keysStart = content.indexOf('const keys = [');
const keysEnd = content.indexOf('];', keysStart);
let keysStr = content.substring(keysStart, keysEnd);
for (const k in newTranslations) {
  if (!keysStr.includes(`"${k}"`)) {
    keysStr += `,\n  "${k}"`;
  }
}
content = content.substring(0, keysStart) + keysStr + content.substring(keysEnd);

// Add to translations object
const transStart = content.indexOf('const translations: Record<string, string> = {');
const transEnd = content.indexOf('};', transStart);
let transStr = content.substring(transStart, transEnd);
for (const k in newTranslations) {
  if (!transStr.includes(`"${k}"`)) {
    transStr += `,\n  "${k}": "${newTranslations[k]}"`;
  }
}
content = content.substring(0, transStart) + transStr + content.substring(transEnd);

fs.writeFileSync(p, content, 'utf8');

// Now update en.json directly as well, to avoid needing to run tsx
const enJsonPath = path.join(process.cwd(), 'src/locales/en.json');
let existing = {};
try {
  existing = JSON.parse(fs.readFileSync(enJsonPath, 'utf-8'));
} catch (e) {
  // Ignore
}
for (const k in newTranslations) {
  existing[k] = newTranslations[k];
}
fs.writeFileSync(enJsonPath, JSON.stringify(existing, null, 2));

console.log('Added translations successfully.');
