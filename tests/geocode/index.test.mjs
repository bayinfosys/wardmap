// Tests for site/assets/js/geocode/index.js, with fetch stubbed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { locate } from '../../site/assets/js/geocode/index.js';
import { stubFetch } from '../helpers/fetch.mjs';

test('locate: empty text is refused without a request', async () => {
  const calls = stubFetch([]);
  await assert.rejects(locate(''), /Enter a postcode or an address/);
  await assert.rejects(locate('   '), /Enter a postcode or an address/);
  assert.equal(calls.length, 0);
});

test('locate: a postcode goes to postcodes.io', async () => {
  const calls = stubFetch([{ body: { status: 200, result: { postcode: 'CH5 3NS', latitude: 53.2, longitude: -3.0 } } }]);
  await locate('CH5 3NS');
  assert.equal(new URL(calls[0].url).host, 'api.postcodes.io');
});

test('locate: anything else goes to Nominatim', async () => {
  const calls = stubFetch([{ body: [{ lat: '53.18', lon: '-3.02', display_name: 'Hawarden' }] }]);
  await locate('Hawarden Castle');
  assert.equal(new URL(calls[0].url).host, 'nominatim.openstreetmap.org');
});
