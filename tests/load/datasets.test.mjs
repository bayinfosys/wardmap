// Tests for site/assets/js/load/datasets.js, with fetch stubbed. As in
// boundaries.test.mjs, the module caches each URL for the life of the
// process, so each test uses URLs of its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadDatasetManifest, loadDataset } from '../../site/assets/js/load/datasets.js';
import { stubFetch } from '../helpers/fetch.mjs';

const MANIFEST = { datasets: [
  { id: 'population', title: 'Usual residents', census: '2021', vintage: '2022-05', file: 'population/2021/2022-05.json' }
] };

function dataset(values) {
  return {
    id: 'population',
    measures: [{ id: 'residents', label: 'Usual residents', unit: 'people', aggregation: 'sum' }],
    codes: ['W05000001', 'W05000002'],
    values: { residents: values }
  };
}

test('loadDatasetManifest: a failed request is not cached, a good one is', async () => {
  const calls = stubFetch([{ status: 404 }, { body: MANIFEST }]);
  await assert.rejects(loadDatasetManifest(), /Could not load assets\/data\/datasets\/manifest.json \(404\)/);
  assert.deepEqual(await loadDatasetManifest(), MANIFEST, 'the second call asks again');
  assert.deepEqual(await loadDatasetManifest(), MANIFEST, 'the third call is served from the cache');
  assert.deepEqual(calls.map(c => c.url), [
    'assets/data/datasets/manifest.json',
    'assets/data/datasets/manifest.json'
  ]);
});

test('loadDataset: fetches the file the entry names, once', async () => {
  const calls = stubFetch([{ body: dataset([10, null]) }]);
  const entry = MANIFEST.datasets[0];
  assert.deepEqual(await loadDataset(entry), dataset([10, null]));
  assert.deepEqual(await loadDataset(entry), dataset([10, null]));
  assert.deepEqual(calls.map(c => c.url), ['assets/data/datasets/population/2021/2022-05.json']);
});

test('loadDataset: values that do not line up with the codes are refused, and not cached', async () => {
  const entry = { file: 'short/2021/2022-05.json' };
  const calls = stubFetch([{ body: dataset([10]) }, { body: dataset([10, 20]) }]);
  await assert.rejects(loadDataset(entry),
    /assets\/data\/datasets\/short\/2021\/2022-05.json: measure residents has 1 values for 2 wards/);
  assert.deepEqual((await loadDataset(entry)).values.residents, [10, 20]);
  assert.equal(calls.length, 2);
});

test('loadDataset: a measure with no values is refused', async () => {
  const broken = dataset([1, 2]);
  delete broken.values.residents;
  stubFetch([{ body: broken }]);
  await assert.rejects(loadDataset({ file: 'none/2021/2022-05.json' }), /measure residents has no values for 2 wards/);
});
