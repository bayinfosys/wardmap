# Compute group ids and aliases in core modules, with MD5 in its own

Two new pure modules give a group its id and its generated alias, per
decisions 2 to 4. site/assets/js/core/md5.js exports md5(string), the
MD5 of the string's UTF-8 bytes as 32 lower-case hex characters,
written from RFC 1321, since Web Crypto has no MD5.
site/assets/js/core/groupid.js imports it and exports groupId(wards,
vintage), the md5 of `JSON.stringify({wards: <codes sorted>,
vintage})`, which throws, naming the code, when a code is listed
twice; and aliasOf(name), the name in lower case with each run of
characters other than a-z and 0-9 replaced by one `_`, and none at
either end. Nothing uses them yet.

Effects:

- site/assets/js/core/md5.js and site/assets/js/core/groupid.js exist,
  with no DOM and no fetch; md5.js imports nothing, groupid.js only
  md5.js; groupid.js's header comment gives the id recipe exactly
- tests/core/md5.test.mjs checks md5 against the seven RFC 1321 test
  strings, and against Node's crypto MD5 on strings of lengths 0 to
  200 and on non-ASCII text
- tests/core/groupid.test.mjs checks groupId on the Hawarden wards and
  "2022-05" is 7912772636b78bb425b7650581da84e5, whatever order the
  wards are given in; that groupId refuses a code listed twice; that
  aliasOf("Ancient Parish of Hawarden") is ancient_parish_of_hawarden,
  and aliasOf(" -- A&B -- ") is a_b
- README.md's layout lists both modules

Depends: none
Change: feat
Audience: developers
