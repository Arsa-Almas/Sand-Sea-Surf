// Validates all JSON templates and section groups against the theme's Liquid schemas.
// Run: node tools/theme-gen/validate.mjs   (exit code 1 on problems)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, validate, schemaProblems } from './lib.mjs';

export function loadJsonTemplate(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\s*\/\*[\s\S]*?\*\//, ''));
}

export function validateFile(file) {
  const tpl = loadJsonTemplate(file);
  const problems = [];
  try { validate({ order: tpl.order, sections: tpl.sections }); } catch (e) { problems.push(e.message); }
  problems.push(...schemaProblems(tpl));
  return problems;
}

export function themeJsonFiles() {
  return [
    ...fs.readdirSync(path.join(ROOT, 'templates')).filter((f) => f.endsWith('.json')).map((f) => path.join(ROOT, 'templates', f)),
    ...fs.readdirSync(path.join(ROOT, 'sections')).filter((f) => f.endsWith('.json')).map((f) => path.join(ROOT, 'sections', f)),
  ];
}

const isMain = path.resolve(fileURLToPath(import.meta.url)) === path.resolve(process.argv[1] || '');
if (isMain) {
  let total = 0;
  for (const f of themeJsonFiles()) {
    const p = validateFile(f);
    total += p.length;
    console.log(`${p.length ? 'FAIL' : 'ok  '} ${path.relative(ROOT, f)}${p.length ? '\n    ' + p.join('\n    ') : ''}`);
  }
  console.log(total ? `\n${total} problem(s)` : '\nall templates valid');
  process.exit(total ? 1 : 0);
}
