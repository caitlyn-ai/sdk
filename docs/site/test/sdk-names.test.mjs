// The docs name things as the SDKs do: Go's initialisms and Rust's reserved names are read from the generators'
// own lists (scripts/docs-model.mjs), and every error page's Go constant is one the Go SDK declares.
// Run: npm test (in docs/site).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { loadModel, names, namingLists, root } from '../../../scripts/docs-model.mjs';
import { referencePages } from '../../../scripts/docs-reference.mjs';

const reference = referencePages(loadModel());
const goClient = fs.readFileSync(path.join(root, 'go/client.go'), 'utf8');

test('every error page gives the Go constant the Go SDK declares', () => {
  const pages = reference.pages.filter((p) => p.group === 'errors');
  assert.ok(pages.length > 0);
  let checked = 0;
  for (const p of pages) {
    // The routing codes' pages (PROTOCOL.md 9) have no constant to give.
    const constant = /caitlyn\.(ErrorCode\w+)/.exec(p.body)?.[1];
    if (!constant) continue;
    checked++;
    assert.match(goClient, new RegExp(`^\\t${constant} ErrorCode = `, 'm'), `${p.slug}: go/client.go has no ${constant}`);
  }
  assert.ok(checked > 40, `only ${checked} error pages give a Go constant`);
  const rbac = pages.find((p) => p.slug === 'errors/RBAC_NOT_GUEST_SAFE');
  assert.ok(rbac?.body.includes('caitlyn.ErrorCodeRBACNotGuestSafe'));
});

test('member names follow the generators: Go initialisms, and Rust renames no member for its own locals', () => {
  assert.equal(names.go('mcpServerId'), 'MCPServerID');
  assert.equal(names.go('ASSEMBLY_AI'), 'AssemblyAI');
  assert.equal(names.rust('input'), 'input');
  assert.equal(names.rust('self'), 'self_');
  assert.equal(names.rust('type'), 'r#type');
  assert.equal(names.goParam('type'), 'type_');
  assert.equal(names.goParam('conversationId'), 'conversationID');
  assert.equal(names.python('from'), 'from_');
});

test('the generators\' naming lists are read whole from their Names.java', () => {
  // A reshaped list would read short or empty: these are today's sizes, at least.
  assert.ok(Object.keys(namingLists.goInitialisms()).length >= 31);
  assert.ok(namingLists.goKeywords().has('type') && namingLists.goKeywords().has('ctx'));
  assert.ok(namingLists.pyKeywords().size >= 37);
  assert.ok(namingLists.rustKeywords().size >= 48);
  assert.deepEqual([...namingLists.rustReserved()].sort(), ['Self', 'crate', 'self', 'super']);
});
