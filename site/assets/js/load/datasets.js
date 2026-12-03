// The load step for datasets: fetches the files in assets/data/datasets/
// from the site's own origin. Each file is fetched at most once, as in
// load/boundaries.js; a failed request is not cached, so it can be tried
// again.
const BASE = 'assets/data/datasets/';
const cache = new Map(); // url -> Promise

function cached(url, prepare) {
  if (!cache.has(url)) {
    const p = fetch(url)
      .then(function (r) {
        if (!r.ok) throw new Error('Could not load ' + url + ' (' + r.status + ')');
        return r.json();
      })
      .then(prepare);
    p.catch(function () { cache.delete(url); }); // allow a retry later
    cache.set(url, p);
  }
  return cache.get(url);
}

export function loadDatasetManifest() {
  return cached(BASE + 'manifest.json', m => m);
}

// entry: one item of the manifest's datasets. A file whose value arrays
// do not line up with its codes is refused, rather than show one ward's
// figures against another.
export function loadDataset(entry) {
  const url = BASE + entry.file;
  return cached(url, function (dataset) {
    dataset.measures.forEach(function (m) {
      const values = dataset.values[m.id];
      if (!Array.isArray(values) || values.length !== dataset.codes.length) {
        throw new Error(url + ': measure ' + m.id + ' has ' + (values ? values.length : 'no') +
          ' values for ' + dataset.codes.length + ' wards');
      }
    });
    return dataset;
  });
}
