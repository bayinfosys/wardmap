// Tests for site/assets/js/load/groups.js, with fetch stubbed. As in
// datasets.test.mjs, the module caches each URL for the life of the
// process, so each test uses URLs of its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadGroupIndex, loadGroup } from '../../site/assets/js/load/groups.js';
import { stubFetch } from '../helpers/fetch.mjs';

const INDEX = { groups: [{ id: 'aaaa', name: 'A', organisation: 'O', vintage: '2022-05',
  aliases: ['a'], wards: 1, authorities: ['W06000005'] }] };

test('loadGroupIndex: a failed request is not cached, a good one is', async () => {
  const calls = stubFetch([{ status: 404 }, { body: INDEX }]);
  await assert.rejects(loadGroupIndex(), /Could not load assets\/data\/groups\/index.json \(404\)/);
  assert.deepEqual(await loadGroupIndex(), INDEX, 'the second call asks again');
  assert.deepEqual(await loadGroupIndex(), INDEX, 'the third call is served from the cache');
  assert.deepEqual(calls.map(c => c.url), [
    'assets/data/groups/index.json',
    'assets/data/groups/index.json'
  ]);
});

test('loadGroup: fetches assets/data/groups/<id>.json', async () => {
  const group = { id: 'bbbb', name: 'B', wards: ['W05000001'] };
  const calls = stubFetch([{ body: group }]);
  assert.deepEqual(await loadGroup('bbbb'), group);
  assert.equal(calls[0].url, 'assets/data/groups/bbbb.json');
});

test('loadGroup: a failed response', async () => {
  stubFetch([{ status: 404 }]);
  await assert.rejects(loadGroup('cccc'), /Could not load assets\/data\/groups\/cccc.json \(404\)/);
});
