// Tests for site/assets/js/core/version.js: what the footer shows for
// the deployed version. The rule: a well-formed version.json gives its
// describe, a link to its commit and its year; anything else gives
// "latest" with no link, never an error and never a link built from
// unchecked text.
import test from 'node:test';
import assert from 'node:assert/strict';
import { versionInfo, LATEST, REPOSITORY } from '../../site/assets/js/core/version.js';

const HASH = '2a30f56bbe91d0decc5122264ff7d05819e485e0';
const GOOD = { describe: 'v0.0.1-14-g2a30f56', commit: HASH, date: '2026-12-09T10:29:07+00:00' };

test('versionInfo: a good file gives its describe, a commit link and its year', () => {
  assert.deepEqual(versionInfo(GOOD), {
    label: 'v0.0.1-14-g2a30f56',
    href: REPOSITORY + '/commit/' + HASH,
    year: 2026
  });
});

test('versionInfo: no file (make serve) gives "latest" with no link', () => {
  assert.deepEqual(versionInfo(null), LATEST);
  assert.deepEqual(versionInfo(undefined), LATEST);
  assert.deepEqual(LATEST, { label: 'latest', href: null, year: null });
});

test('versionInfo: something other than an object gives "latest"', () => {
  for (const file of ['v0.0.1', 42, true, []]) {
    assert.deepEqual(versionInfo(file), LATEST, JSON.stringify(file));
  }
});

test('versionInfo: a link is built only from a full lower-case hex hash', () => {
  for (const commit of ['2a30f56', HASH.toUpperCase(), HASH.slice(0, 39) + 'g',
    HASH + '0', 'https://example.com/' + HASH, undefined]) {
    assert.deepEqual(versionInfo({ ...GOOD, commit }), LATEST, String(commit));
  }
});

test('versionInfo: a missing or blank describe gives "latest"', () => {
  for (const describe of [undefined, '', '   ', 7]) {
    assert.deepEqual(versionInfo({ ...GOOD, describe }), LATEST, String(describe));
  }
});

test('versionInfo: a date that is not an ISO date-time gives "latest"', () => {
  for (const date of [undefined, '', '9 December 2026', '2026-12-09', 1765276147]) {
    assert.deepEqual(versionInfo({ ...GOOD, date }), LATEST, String(date));
  }
});

test('versionInfo: surrounding space in describe is dropped', () => {
  assert.equal(versionInfo({ ...GOOD, describe: '  v0.0.2\n' }).label, 'v0.0.2');
});
