import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { isMain, request, useModel } from './gen-example-cases.mjs';

// An inline model: a GET with a label, an @httpQuery member and an @httpQueryParams map (custom filters, PROTOCOL.md 18).
const T = (s) => `smithy.api#${s}`;
useModel({
  shapes: {
    'test#FindWidgets': {
      type: 'operation',
      input: { target: 'test#FindWidgetsInput' },
      traits: { [T('http')]: { method: 'GET', uri: '/v3/things/{thingId}/widgets', code: 200 }, [T('readonly')]: {} },
    },
    'test#FindWidgetsInput': {
      type: 'structure',
      members: {
        thingId: { target: T('String'), traits: { [T('httpLabel')]: {}, [T('required')]: {} } },
        q: { target: T('String'), traits: { [T('httpQuery')]: 'q' } },
        limit: { target: T('Integer'), traits: { [T('httpQuery')]: 'limit' } },
        filters: { target: 'test#Params', traits: { [T('httpQueryParams')]: {} } },
      },
    },
    'test#Params': { type: 'map', key: { target: T('String') }, value: { target: T('String') } },
  },
});

test('an @httpQueryParams map spreads into the query, and is not a body member', () => {
  const req = request('test#FindWidgets', { thingId: 't 1', q: 'rates', limit: 5, filters: { 'filter[metadata.colour][eq]': 'red', 'filter[metadata.pages][gt]': '3' } });
  assert.deepEqual(req, {
    method: 'GET',
    path: '/v3/things/t%201/widgets',
    query: { q: 'rates', limit: '5', 'filter[metadata.colour][eq]': 'red', 'filter[metadata.pages][gt]': '3' },
    headers: {},
  });
});

test('an @httpQuery parameter wins over a key of the same name in the map', () => {
  const req = request('test#FindWidgets', { thingId: 't', q: 'rates', filters: { q: 'other', 'filter[metadata.colour][eq]': 'red' } });
  assert.equal(req.query.q, 'rates');
  assert.equal(req.query['filter[metadata.colour][eq]'], 'red');
});

test('no map, no filter parameters', () => {
  assert.deepEqual(request('test#FindWidgets', { thingId: 't', q: 'rates' }).query, { q: 'rates' });
});

test('run through a symlink, the script still runs', () => {
  const script = fs.realpathSync(path.join(import.meta.dirname, 'gen-example-cases.mjs'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gen-example-cases-'));
  try {
    const link = path.join(dir, 'gen.mjs');
    fs.symlinkSync(script, link);
    const url = pathToFileURL(script).href;
    assert.equal(isMain(url, link), true);
    assert.equal(isMain(url, script), true);
    assert.equal(isMain(url, path.join(dir, 'missing.mjs')), false);
    assert.equal(isMain(url, undefined), false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
