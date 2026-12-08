---
type: feat
scope: python
breaking: true
summary: the Python asynchronous client's pages read the next one with `await page.next_page()`
---

- **`next_page()` on every page:** a page from `AsyncCaitlyn` is read on with `await page.next_page()`, as every other
  asynchronous call keeps its name; `next_page_async()` is gone. Its pages are their own classes, `Async` followed
  by the page's name (`AsyncListDocumentsPage`), with the same members. Change `await page.next_page_async()` to
  `await page.next_page()`. An asynchronous page is no longer a `ListDocumentsPage` or a `CaitlynPage`: change type
  hints and `isinstance` checks on the asynchronous client's pages to `AsyncListDocumentsPage` (or
  `AsyncCaitlynPage`, from `caitlyn_core`), and code that takes either client's pages to `CaitlynPage | AsyncCaitlynPage`. The synchronous
  client's `page.next_page()` and its classes are unchanged. See
  [Read the next page](/pagination/#read-the-next-page).
