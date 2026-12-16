// The front matter a docs site writes into each page's Markdown copy, which knowledge-base ingestion reads as the
// document's custom fields: a key equal to a field's key sets that field. Values are plain keys and numbers, or lists of
// them, so no quoting is needed and a small subset of YAML is enough. A hand-written page's front matter may also carry
// text, such as its meta description, written plain or, when it has ": " or " #" in it, in double quotes.

const list = (v) => (Array.isArray(v) ? v : v === undefined ? [] : [v]); // a single value counts as a list of one

/** YAML front matter for `m`, the keys in `fields`' order, leaving out any that are not set. */
export function frontMatter(m, fields) {
  const lines = ['---'];
  for (const k of fields) {
    if (m[k] === undefined) continue;
    if (Array.isArray(m[k])) lines.push(m[k].length ? `${k}:\n${m[k].map((v) => `  - ${v}`).join('\n')}` : `${k}: []`);
    else lines.push(`${k}: ${m[k]}`);
  }
  return `${lines.join('\n')}\n---\n`;
}

// A double-quoted YAML scalar, read as a JSON string: JSON's escapes are a subset of YAML's, and the text is kept as
// written when it uses one JSON lacks
const unquote = (v) => {
  try {
    return JSON.parse(v);
  } catch {
    return v;
  }
};

/** Reads front matter written by frontMatter() (or hand-written in the same subset of YAML); null when there is none. */
export function parseFrontMatter(markdown) {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(markdown);
  if (!m) return null;
  const out = {};
  let key = null;
  for (const line of m[1].split('\n')) {
    // A list item, indented or at the key's own column (both are YAML)
    const item = /^\s*-\s+(.*)$/.exec(line);
    if (item && key) {
      out[key] = [...list(out[key]), item[1].trim()];
      continue;
    }
    const kv = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (!kv) continue;
    key = kv[1];
    const v = kv[2].trim();
    out[key] = v === '' ? [] : v === '[]' ? [] : /^-?\d+$/.test(v) ? Number(v) : /^".*"$/.test(v) ? unquote(v) : v;
  }
  return out;
}
