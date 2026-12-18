#!/usr/bin/env node
// Saves caitlyn.ai's footer as Storyblok holds it now into src/footer/caitlyn-ai-footer.json, the copy a build shows
// when it has no STORYBLOK_TOKEN or can't read Storyblok (README.md, "caitlyn.ai's footer").
//   STORYBLOK_TOKEN=… node scripts/footer-save.mjs
import fs from 'node:fs';
import { fetchCaitlynFooter } from '../src/footer/storyblok.mjs';

const footer = await fetchCaitlynFooter({ token: process.env.STORYBLOK_TOKEN });
const file = new URL('../src/footer/caitlyn-ai-footer.json', import.meta.url);
fs.writeFileSync(file, `${JSON.stringify(footer, null, 2)}\n`);
console.log(`Saved caitlyn.ai's footer (${footer.columns.length} columns) to src/footer/caitlyn-ai-footer.json.`);
