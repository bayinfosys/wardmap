// The load step: fetches static boundary files from the site's own origin
// and prepares them for lookup. Each file is fetched at most once; the
// prepared result is never modified afterwards.
import { geometryBbox } from '../core/geometry.js';
import { vintageEntry } from '../core/lookup.js';

const BASE = 'assets/data/boundaries/';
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

export function loadManifest() {
  return cached(BASE + 'manifest.json', m => m);
}

// Resolves to { code, name, geojson, wards: [{ code, name, bbox, geometry }] }.
export function loadAuthority(manifest, layer, vintage, code) {
  const info = vintageEntry(manifest, layer, vintage).authorities[code];
  if (!info) return Promise.reject(new Error('No authority ' + code + ' in ' + layer + '/' + vintage));
  return cached(BASE + info.file, function (geojson) {
    return {
      code: code,
      name: info.name,
      geojson: geojson,
      wards: geojson.features.map(f => ({
        code: f.properties.code,
        name: f.properties.name,
        bbox: geometryBbox(f.geometry),
        geometry: f.geometry
      }))
    };
  });
}

export function loadOverview(manifest, vintage) {
  const entry = vintageEntry(manifest, 'authorities', vintage);
  return cached(BASE + entry.file, g => g);
}
