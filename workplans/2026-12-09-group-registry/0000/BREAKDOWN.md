# Breakdown

1. Write md5(string) in site/assets/js/core/md5.js from RFC 1321:
   encode the string with TextEncoder, pad to 448 mod 512 bits and
   append the 64-bit little-endian bit length, run the four rounds
   with the standard shift amounts and sine-derived constants on
   32-bit words (using `| 0` and `>>> 0`), and return the four words
   as little-endian hex. A header comment says why it is written here
   (Web Crypto has no MD5) and that it is not for security.
2. Write groupId(wards, vintage) in site/assets/js/core/groupid.js:
   copy and sort the codes with the default sort, throw `ward <code> is
   listed twice` on a repeat, build the object with `wards` first and
   `vintage` second, and return md5(JSON.stringify(object)).
3. Write aliasOf(name) as described, and a header comment stating the
   id recipe and that the ETL and the page both use this module.
4. Write tests/core/md5.test.mjs and tests/core/groupid.test.mjs with
   node:test and node:assert, as the effects list.
5. Add both modules to the layout in README.md.
