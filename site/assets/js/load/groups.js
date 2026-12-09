// The load step for groups: fetches the registry published by the ETL in
// assets/data/groups/ (see groups/README.md): index.json, listing every
// group, and <id>.json, one group with its wards. Each file is fetched at
// most once, as in load/datasets.js; a failed request is not cached, so it
// can be tried again. Relative URLs resolve against the page.
const BASE = 'assets/data/groups/';
const cache = new Map(); // url -> Promise

function cached(url) {
  if (!cache.has(url)) {
    const p = fetch(url).then(function (r) {
      if (!r.ok) throw new Error('Could not load ' + url + ' (' + r.status + ')');
      return r.json();
    });
    p.catch(function () { cache.delete(url); }); // allow a retry later
    cache.set(url, p);
  }
  return cache.get(url);
}

export function loadGroupIndex() {
  return cached(BASE + 'index.json');
}

// id: a group id from the index, never a value from the URL as given.
export function loadGroup(id) {
  return cached(BASE + id + '.json');
}
