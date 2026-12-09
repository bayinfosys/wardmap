// Tests for site/assets/js/core/analytics.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldRecord } from '../../site/assets/js/core/analytics.js';

test('shouldRecord: records when neither signal is set', () => {
  assert.equal(shouldRecord({ doNotTrack: false, globalPrivacyControl: false }), true);
});

test('shouldRecord: Do Not Track alone stops recording', () => {
  assert.equal(shouldRecord({ doNotTrack: true, globalPrivacyControl: false }), false);
});

test('shouldRecord: Global Privacy Control alone stops recording', () => {
  assert.equal(shouldRecord({ doNotTrack: false, globalPrivacyControl: true }), false);
});

test('shouldRecord: both signals stop recording', () => {
  assert.equal(shouldRecord({ doNotTrack: true, globalPrivacyControl: true }), false);
});

test('shouldRecord: values other than true count as no signal', () => {
  for (const value of [undefined, null, '1', 1, 'yes', {}]) {
    assert.equal(shouldRecord({ doNotTrack: value, globalPrivacyControl: value }), true, String(value));
  }
  assert.equal(shouldRecord({}), true);
  assert.equal(shouldRecord(), true);
});
