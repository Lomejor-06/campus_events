// Checks every translation against the English master file (src/i18n/locales/en.ts).
//
//   npm run check:i18n
//
// TypeScript already makes sure every language has exactly the same keys as
// English. This script catches the mistakes TypeScript cannot see:
//   • a {{placeholder}} that is missing, misspelt or extra
//   • an empty string, or a month/day list of the wrong length
//   • a straight quote (' or ") where a curly one (’ “ ”) belongs
//
// Needs Node.js 22.18 or newer, which can load .ts files directly.

import { readdir } from 'node:fs/promises';

const dir = new URL('../src/i18n/locales/', import.meta.url);
const load = async (file) => (await import(new URL(file, dir).href)).default;

function flatten(obj, prefix = '', out = {}) {
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) flatten(value, path, out);
    else out[path] = value;
  }
  return out;
}

const placeholders = (text) =>
  [...String(text).matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]).sort().join(', ');

const en = flatten(await load('en.ts'));
const files = (await readdir(dir)).filter((f) => f.endsWith('.ts') && f !== 'en.ts').sort();
let total = 0;

// Every file must be in the language list (src/i18n/languages.ts), and every listed language needs a file.
const { LANGUAGE_CODES } = await import(new URL('../src/i18n/languages.ts', import.meta.url).href);
const fileCodes = ['en', ...files.map((f) => f.replace(/.ts$/, ''))];
for (const code of LANGUAGE_CODES.filter((c) => !fileCodes.includes(c))) {
  console.log(`✗ ${code}: listed in languages.ts but src/i18n/locales/${code}.ts is missing`);
  total++;
}
for (const code of fileCodes.filter((c) => !LANGUAGE_CODES.includes(c))) {
  console.log(`✗ ${code}: has a file but is not listed in languages.ts`);
  total++;
}

for (const file of files) {
  const lang = file.replace(/\.ts$/, '');
  const strings = flatten(await load(file));
  const problems = [];

  for (const [key, source] of Object.entries(en)) {
    const text = strings[key];
    if (text === undefined) {
      problems.push(`${key}: missing`);
    } else if (Array.isArray(source)) {
      if (!Array.isArray(text) || text.length !== source.length || text.some((t) => !String(t).trim())) {
        problems.push(`${key}: needs ${source.length} non-empty items`);
      }
    } else if (typeof text !== 'string' || !text.trim()) {
      problems.push(`${key}: empty`);
    } else {
      if (placeholders(source) !== placeholders(text)) {
        problems.push(`${key}: placeholders should be {{${placeholders(source)}}}, found {{${placeholders(text)}}}`);
      }
      if (/['"]/.test(text)) problems.push(`${key}: use ’ “ ” instead of straight quotes`);
    }
  }
  for (const key of Object.keys(strings)) if (!(key in en)) problems.push(`${key}: not in English`);

  total += problems.length;
  console.log(`${problems.length ? '✗' : '✓'} ${lang}: ${Object.keys(strings).length} strings, ${problems.length} problem(s)`);
  for (const p of problems) console.log(`    ${p}`);
}

if (total) {
  console.error(`\n${total} problem(s) found.`);
  process.exit(1);
}
console.log(`\nAll ${files.length} translations match English (${Object.keys(en).length} strings).`);
