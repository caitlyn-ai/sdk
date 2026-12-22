import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterNote } from './docs-reference.mjs';

// @filterable's value as the model holds it, inline: the old map, the structure, and the structure with custom filters.
const OLD_MAP = { status: ['eq'], name: ['startsWith'] };
const FIXED = { fields: { status: ['eq'] } };
const CUSTOM = { fields: { status: ['eq'] }, custom: { path: 'metadata', member: 'filters', rules: 'test#GetThingFilterRules' } };
const CUSTOM_ONLY = { custom: { path: 'metadata', member: 'filters', rules: 'test#GetThingFilterRules' } };

test('an operation without @filterable has no filter line', () => {
  assert.equal(filterNote(undefined), null);
});

test('the old map and the structure without custom filters refuse anything not listed', () => {
  const line = 'Filters combine with AND. A filter or operator not listed here is refused with 400 [`UNKNOWN_FILTER`](/errors/UNKNOWN_FILTER/).';
  assert.equal(filterNote(OLD_MAP), line);
  assert.equal(filterNote(FIXED), line);
});

test('custom filters link to the rules read, which lists them', () => {
  for (const trait of [CUSTOM, CUSTOM_ONLY]) {
    const line = filterNote(trait);
    assert.match(line, /\[GetThingFilterRules\]\(\/reference\/get-thing-filter-rules\/\) lists them/);
    assert.match(line, /`filter\[metadata\.<key>\]\[<operator>\]`/);
    assert.match(line, /INVALID_FILTER_VALUE/);
    assert.doesNotMatch(line, /not listed here is refused/);
  }
});

test('a map of fixed filters with a field named custom is still the old map', () => {
  assert.doesNotMatch(filterNote({ custom: ['eq'] }), /lists them/);
});
