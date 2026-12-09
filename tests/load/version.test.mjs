// Tests for site/assets/js/load/version.js, with fetch stubbed. The
// rule: loadVersion never rejects. Each test imports a fresh copy of the
// module (the query string makes a new instance), because the module
// keeps its one request for the life of the page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { stubFetch } from '../helpers/fetch.mjs';

let copies = 0;
const freshLoadVersion = async () =>
  (await import('../../site/assets/js/load/version.js?copy=' + (++copies))).loadVersion;

test('loadVersion: fetches version.json from the site root', async () => {
  const file = { describe: 'v0.0.1', commit: 'abc', date: '2026-12-09T10:00:00Z' };
  const calls = stubFetch([{ body: file }]);
  assert.deepEqual(await (await freshLoadVersion())(), file);
  assert.equal(calls[0].url, 'version.json');
});

test('loadVersion: no file (404) resolves null', async () => {
  stubFetch([{ status: 404 }]);
  assert.equal(await (await freshLoadVersion())(), null);
});

test('loadVersion: a failed request resolves null', async () => {
  const loadVersion = await freshLoadVersion();
  globalThis.fetch = async () => { throw new TypeError('network down'); };
  assert.equal(await loadVersion(), null);
});

test('loadVersion: a file that does not parse resolves null', async () => {
  const loadVersion = await freshLoadVersion();
  globalThis.fetch = async () => new Response('{"describe": ', { status: 200 });
  assert.equal(await loadVersion(), null);
});

test('loadVersion: two calls make one request', async () => {
  const calls = stubFetch([{ body: { describe: 'v0.0.1' } }]);
  const loadVersion = await freshLoadVersion();
  const [a, b] = await Promise.all([loadVersion(), loadVersion()]);
  assert.equal(a, b);
  assert.equal(await loadVersion(), a);
  assert.equal(calls.length, 1);
});
