---
type: fix
scope: cli
summary: a list's columns line up across every page on a terminal, and --no-pager never asks for more
---

- **Columns that stay put:** a list longer than one page, such as `caitlyn agents list`, now draws every page at the
  first page's column widths, so the columns no longer shift from one page to the next. A later page's value too wide for
  its column ends in an ellipsis; identifiers are never shortened. Piped and `text` output is unchanged. See
  [Output formats](/cli/#output-formats).
- **`--no-pager` never waits:** on a terminal, `--no-pager` prints one page of a list (`--limit` sets its size), or up
  to `--max-items` across pages, and exits without asking for more. When there are more, its last line says these are
  the first and how to fetch the rest with `--all` or `--cursor`. See [Output formats](/cli/#output-formats).
