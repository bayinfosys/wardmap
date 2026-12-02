// Tests for site/assets/js/geocode/nominatim.js, with fetch stubbed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { searchAddress } from '../../site/assets/js/geocode/nominatim.js';
import { stubFetch } from '../helpers/fetch.mjs';

const HIT = { lat: '53.1846', lon: '-3.0262', display_name: 'Hawarden, Flintshire, Wales' };

test('searchAddress: one request with the expected parameters', async () => {
  const calls = stubFetch([{ body: [HIT] }]);
  await searchAddress('  Hawarden, Flintshire  ');
  assert.equal(calls.length, 1);
  const url = new URL(calls[0].url);
  assert.equal(url.origin + url.pathname, 'https://nominatim.openstreetmap.org/search');
  assert.equal(url.searchParams.get('q'), 'Hawarden, Flintshire');
  assert.equal(url.searchParams.get('format'), 'jsonv2');
  assert.equal(url.searchParams.get('countrycodes'), 'gb');
  assert.equal(url.searchParams.get('limit'), '1');
  assert.equal(url.searchParams.get('viewbox'), '-5.7,53.5,-2.6,51.3');
  assert.equal(calls[0].options.headers.Accept, 'application/json');
});

test('searchAddress: lat and lon strings become numbers', async () => {
  stubFetch([{ body: [HIT] }]);
  assert.deepEqual(await searchAddress('Hawarden'), {
    lat: 53.1846, lng: -3.0262, label: 'Hawarden, Flintshire, Wales', source: 'address', serviceWardCode: null
  });
});

test('searchAddress: no match', async () => {
  stubFetch([{ body: [] }]);
  await assert.rejects(searchAddress('nowhere at all'), /No match for that address/);
});

test('searchAddress: a failed response', async () => {
  stubFetch([{ status: 503 }]);
  await assert.rejects(searchAddress('Hawarden'), /not responding \(503\)/);
});
