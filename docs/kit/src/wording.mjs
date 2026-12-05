// The public-wording check: nothing on a Caitlyn docs site points readers at how Caitlyn is built. A site gives its own
// rules for prose (checked outside code) and for anywhere (checked in code too); INTERNAL_HOSTS, the merge request
// links and internal hosts no site may name, are the default for anywhere. Each rule is [pattern, what it names].

export const INTERNAL_HOSTS = [
  [/merge_requests\/\d+|\b[\w-]+![0-9]{2,}\b/, 'a merge request'],
  [/\bgit\.customd\.com\b|\bcustomd\.com\b|\blndo\.site\b|\bmr-\d+\.labs\b/i, 'an internal host'],
];

/** The checks for a site's rules: { lineProblems, documentProblems }. */
export function wordingCheck({ prose = [], anywhere = INTERNAL_HOSTS } = {}) {
  /** The problems in one line of prose (inline code is skipped, apart from a model trait written as code). */
  function lineProblems(line, { prose: isProse = true } = {}) {
    const out = [];
    const text = isProse ? line.replace(/`[^`]*`/g, (c) => (/^`@[a-z]/.test(c) ? c : '``')) : '';
    for (const [re, what] of prose) if (re.test(text)) out.push(`mentions ${what}: "${line.trim().slice(0, 100)}"`);
    for (const [re, what] of anywhere) if (re.test(line)) out.push(`names ${what}: "${line.trim().slice(0, 100)}"`);
    return out;
  }
  /** The problems in a JSON document: every key and string, as `where: problem`. Code samples (x-codeSamples) are
   * programs, so only the anywhere rules are checked in them. */
  function documentProblems(value, where = '', { code = false } = {}) {
    if (typeof value === 'string') return lineProblems(value, { prose: !code }).map((p) => `${where}: ${p}`);
    if (Array.isArray(value)) return value.flatMap((v, i) => documentProblems(v, `${where}[${i}]`, { code }));
    if (value && typeof value === 'object') {
      return Object.entries(value).flatMap(([k, v]) => [...lineProblems(k).map((p) => `${where} key: ${p}`), ...documentProblems(v, `${where}/${k}`, { code: code || k === 'x-codeSamples' })]);
    }
    return [];
  }
  return { lineProblems, documentProblems };
}
