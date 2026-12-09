// A group's id and its generated alias. Pure: no DOM, no fetch. The ETL
// (etl/groups.mjs) and the page both use this module, so an id is
// computed by one implementation.
//
// The id recipe, exactly:
//   md5(JSON.stringify({ wards: <codes sorted>, vintage: <vintage> }))
// - the object is built with `wards` first and `vintage` second;
// - the codes are sorted with the default string sort, and a code
//   listed twice is refused, never silently removed;
// - JSON.stringify with no spacing; md5 is core/md5.js, 32 lower-case
//   hex characters.
// The name, organisation, note and aliases are outside the hash, so
// correcting them never changes the id.

import { md5 } from './md5.js';

export function groupId(wards, vintage) {
  const codes = [...wards].sort();
  for (let i = 1; i < codes.length; i++) {
    if (codes[i] === codes[i - 1]) throw new Error('ward ' + codes[i] + ' is listed twice');
  }
  return md5(JSON.stringify({ wards: codes, vintage: vintage }));
}

// The name in lower case, each run of characters other than a-z and 0-9
// replaced by one "_", with none at either end:
// "Ancient Parish of Hawarden" -> "ancient_parish_of_hawarden".
export function aliasOf(name) {
  return String(name).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}
