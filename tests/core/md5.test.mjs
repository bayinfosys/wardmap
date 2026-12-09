// Tests for site/assets/js/core/md5.js: MD5 of a string's UTF-8 bytes,
// as 32 lower-case hex characters. The rule: it agrees with RFC 1321's
// test suite and with Node's own MD5, including on non-ASCII text and
// at every padding boundary.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { md5 } from '../../site/assets/js/core/md5.js';

const nodeMd5 = s => createHash('md5').update(s, 'utf8').digest('hex');

test('md5: the RFC 1321 test suite', () => {
  const suite = [
    ['', 'd41d8cd98f00b204e9800998ecf8427e'],
    ['a', '0cc175b9c0f1b6a831c399e269772661'],
    ['abc', '900150983cd24fb0d6963f7d28e17f72'],
    ['message digest', 'f96b697d7cb7938d525a2f31aaf161d0'],
    ['abcdefghijklmnopqrstuvwxyz', 'c3fcd3d76192e4007dfb496cca67e13b'],
    ['ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', 'd174ab98d277d9f5a5611c2c9f419d9f'],
    ['12345678901234567890123456789012345678901234567890123456789012345678901234567890', '57edf4a22be3c955ac49da2e2107b67a']
  ];
  for (const [input, expected] of suite) assert.equal(md5(input), expected, JSON.stringify(input));
});

test('md5: agrees with Node on every length from 0 to 200', () => {
  let s = '';
  for (let n = 0; n <= 200; n++) {
    assert.equal(md5(s), nodeMd5(s), 'length ' + n);
    s += String.fromCharCode(32 + ((n * 7) % 95));
  }
});

test('md5: hashes the UTF-8 bytes of non-ASCII text', () => {
  for (const s of ['Ynys M\u00f4n', 'Caerdydd \u2013 Cardiff', '\u65e5\u672c\u8a9e', '\ud83c\udff4']) {
    assert.equal(md5(s), nodeMd5(s), JSON.stringify(s));
  }
});
