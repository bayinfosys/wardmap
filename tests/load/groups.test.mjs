// Tests for site/assets/js/load/groups.js, with fetch stubbed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadGroups } from '../../site/assets/js/load/groups.js';
import { stubFetch } from '../helpers/fetch.mjs';

test('loadGroups: fetches assets/data/groups.json', async () => {
  const groups = { default: 'g', groups: { g: { name: 'G', wards: [] } } };
  const calls = stubFetch([{ body: groups }]);
  assert.deepEqual(await loadGroups(), groups);
  assert.equal(calls[0].url, 'assets/data/groups.json');
});

test('loadGroups: a failed response', async () => {
  stubFetch([{ status: 404 }]);
  await assert.rejects(loadGroups(), /Could not load assets\/data\/groups.json \(404\)/);
});
