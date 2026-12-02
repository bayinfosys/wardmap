// Tests for site/assets/js/load/boundaries.js, with fetch stubbed.
//
// The module caches each URL for the life of the process, and each test
// file runs in its own process; so the manifest tests run in order, and
// the other tests use URLs of their own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadManifest, loadAuthority, loadOverview } from '../../site/assets/js/load/boundaries.js';
import { stubFetch } from '../helpers/fetch.mjs';
import { fixtureAuthority } from '../helpers/fixture.mjs';

const MANIFEST = {
  layers: {
    wards: {
      vintages: {
        '2022-05': {
          label: 'May 2022',
          authorities: { W06000001: { name: 'Fixture', file: 'wards/2022-05/W06000001.json', bbox: [0, 0, 6, 1] } }
        }
      }
    },
    authorities: { vintages: { '2022-05': { label: 'May 2022', file: 'authorities/2022-05/wales.json' } } }
  }
};

test('loadManifest: a failed request is not cached, a good one is', async () => {
  const calls = stubFetch([{ status: 500 }, { body: MANIFEST }]);
  await assert.rejects(loadManifest(), /Could not load assets\/data\/boundaries\/manifest.json \(500\)/);
  assert.deepEqual(await loadManifest(), MANIFEST, 'the second call asks again');
  assert.deepEqual(await loadManifest(), MANIFEST, 'the third call is served from the cache');
  assert.deepEqual(calls.map(c => c.url), [
    'assets/data/boundaries/manifest.json',
    'assets/data/boundaries/manifest.json'
  ]);
});

test('loadAuthority: fetches the file the manifest names and prepares its wards', async () => {
  const calls = stubFetch([{ body: fixtureAuthority().geojson }]);
  const authority = await loadAuthority(MANIFEST, 'wards', '2022-05', 'W06000001');
  assert.equal(calls[0].url, 'assets/data/boundaries/wards/2022-05/W06000001.json');
  assert.equal(authority.code, 'W06000001');
  assert.equal(authority.name, 'Fixture');
  assert.deepEqual(authority.wards.map(w => w.code), ['W05000001', 'W05000002', 'W05000003']);
  assert.deepEqual(authority.wards.map(w => w.bbox), [[0, 0, 1, 1], [1, 0, 2, 1], [3, 0, 6, 1]]);
});

test('loadAuthority: an unknown authority is refused without a request', async () => {
  const calls = stubFetch([]);
  await assert.rejects(loadAuthority(MANIFEST, 'wards', '2022-05', 'W06009999'), /No authority W06009999 in wards\/2022-05/);
  assert.equal(calls.length, 0);
});

test('loadOverview: fetches the file the manifest names', async () => {
  const overview = { type: 'FeatureCollection', features: [] };
  const calls = stubFetch([{ body: overview }]);
  assert.deepEqual(await loadOverview(MANIFEST, '2022-05'), overview);
  assert.equal(calls[0].url, 'assets/data/boundaries/authorities/2022-05/wales.json');
});
