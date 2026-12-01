// Fails when an error code in the model has no text in docs/error-codes.mjs. The error reference needs one for every
// code an error shape's @errorCodes lists (scripts/docs-reference.mjs), and the docs build and the release notes, the
// beta tag's GitLab release among them, read the reference pages; so a model with an undocumented code breaks them all
// once it is on main. model:main (scripts/model-main.sh) runs this before its suites, and commits nothing when it
// fails: write the text in docs/error-codes.mjs in a merge request, then run model:main again.
//   node scripts/error-code-texts.mjs [model.json]   (default: model/model.json)
import fs from 'node:fs';
import path from 'node:path';
import { ERROR_CODES } from '../docs/error-codes.mjs';

const root = path.resolve(import.meta.dirname, '..');
const file = process.argv[2] ?? path.join(root, 'model/model.json');
const shapes = JSON.parse(fs.readFileSync(file, 'utf8')).shapes;

let count = 0;
const missing = [];
for (const [id, shape] of Object.entries(shapes)) {
  if (!shape.traits?.['smithy.api#error']) continue;
  for (const code of shape.traits['ai.caitlyn.traits#errorCodes'] ?? []) {
    count++;
    if (!ERROR_CODES[code]) missing.push(`${code} (${id.split('#')[1]})`);
  }
}
if (missing.length) {
  console.error(
    `error-code-texts: the model has error codes with no text in docs/error-codes.mjs, which the docs build and the ` +
      `release notes need: ${missing.join(', ')}. Add each one's meaning and action there.`,
  );
  process.exit(1);
}
console.log(`error-code-texts: all ${count} of the model's error codes have their text in docs/error-codes.mjs`);
