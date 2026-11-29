---
type: fix
scope: cli
commit: c8348af
summary: kb documents download saves the document to a file
---

- **Saving a document:** `caitlyn kb documents download` saves the document's bytes, to its own name in the current
  folder or to `--out <file>` (`-O`), never overwriting a file without `--force`. `--out -` writes them to stdout, but
  not to a terminal unless they're text, and `--url-only` prints the address as before. `-o` is still the output
  format, and a file name given to it says to use `--out`. See
  [knowledge-bases documents download](/cli/reference/knowledge-bases/documents/#download).
