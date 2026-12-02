// Tests for site/assets/js/geocode/postcodes.js, with fetch stubbed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalisePostcode, looksLikePostcode, lookupPostcode } from '../../site/assets/js/geocode/postcodes.js';
import { stubFetch } from '../helpers/fetch.mjs';

const REPLY = {
  status: 200,
  result: { postcode: 'CH5 3NS', latitude: 53.2071, longitude: -3.0287, codes: { admin_ward: 'W05001610' } }
};

test('normalisePostcode: trims, upper-cases and single-spaces', () => {
  assert.equal(normalisePostcode('  ch5   3ns '), 'CH5 3NS');
});

test('looksLikePostcode: postcodes, with or without the space', () => {
  for (const text of ['CH5 3NS', 'ch53ns', 'SW1A 1AA', 'M1 1AE']) {
    assert.equal(looksLikePostcode(text), true, text);
  }
});

test('looksLikePostcode: not a place name, a half postcode or a number', () => {
  for (const text of ['Hawarden', 'CH5', '12345']) {
    assert.equal(looksLikePostcode(text), false, text);
  }
});

test('lookupPostcode: requests the encoded postcode and maps the reply', async () => {
  const calls = stubFetch([{ body: REPLY }]);
  const loc = await lookupPostcode(' ch5 3ns');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.postcodes.io/postcodes/CH5%203NS');
  assert.deepEqual(loc, {
    lat: 53.2071, lng: -3.0287, label: 'CH5 3NS', source: 'postcode', serviceWardCode: 'W05001610'
  });
});

test('lookupPostcode: no codes in the reply gives a null ward code', async () => {
  stubFetch([{ body: { status: 200, result: { ...REPLY.result, codes: undefined } } }]);
  assert.equal((await lookupPostcode('CH5 3NS')).serviceWardCode, null);
});

test('lookupPostcode: a 404 names the postcode', async () => {
  stubFetch([{ status: 404, body: { status: 404, error: 'Postcode not found' } }]);
  await assert.rejects(lookupPostcode('ch5 3zz'), /Postcode CH5 3ZZ was not found/);
});

test('lookupPostcode: another failure says the service is not responding', async () => {
  stubFetch([{ status: 500 }]);
  await assert.rejects(lookupPostcode('CH5 3NS'), /not responding \(500\)/);
});

test('lookupPostcode: a postcode with no location', async () => {
  stubFetch([{ body: { status: 200, result: { ...REPLY.result, latitude: null, longitude: null } } }]);
  await assert.rejects(lookupPostcode('CH5 3NS'), /no location on record/);
});
