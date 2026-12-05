// The public-wording check with a site's own rules (src/wording.mjs).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INTERNAL_HOSTS, wordingCheck } from '../src/wording.mjs';

const { lineProblems, documentProblems } = wordingCheck({ prose: [[/\bDynamoDB\b/, 'a cloud service']] });

test('prose rules apply outside code, and the host rules everywhere', () => {
  assert.deepEqual(lineProblems('Answers are stored in DynamoDB.'), ['mentions a cloud service: "Answers are stored in DynamoDB."']);
  assert.deepEqual(lineProblems('Run `aws dynamodb` with DynamoDB off.').length, 1);
  assert.deepEqual(lineProblems('`DynamoDB`'), []);
  assert.equal(lineProblems('See `https://git.customd.com/x`')[0], 'names an internal host: "See `https://git.customd.com/x`"');
  assert.equal(lineProblems('Fixed in sdk!123.', { prose: false })[0], 'names a merge request: "Fixed in sdk!123."');
});

test('a document is checked key by key, and its code samples for hosts only', () => {
  const problems = documentProblems({ a: 'DynamoDB holds it', 'x-codeSamples': [{ source: 'DynamoDB at git.customd.com' }] });
  assert.equal(problems.length, 2);
  assert.match(problems[0], /^\/a: mentions a cloud service/);
  assert.match(problems[1], /^\/x-codeSamples\[0\]\/source: names an internal host/);
});

test('with no rules of its own a site still has the host rules', () => {
  assert.equal(wordingCheck().lineProblems('mr-12.labs.caitlyn.ai').length, 1);
  assert.equal(INTERNAL_HOSTS.length, 2);
});
