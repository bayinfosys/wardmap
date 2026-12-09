// Pure queries against the manifest and loaded authority files.
// Nothing here fetches; see load/boundaries.js for that.
import { bboxContains, bboxIntersects, pointInGeometry } from './geometry.js';

// The manifest entry for one time layer, or a loud failure.
export function vintageEntry(manifest, layer, vintage) {
  const l = manifest.layers[layer];
  if (!l) throw new Error('No layer "' + layer + '" in manifest');
  const v = l.vintages[vintage];
  if (!v) throw new Error('No vintage "' + vintage + '" for layer "' + layer + '"');
  return v;
}

// The sources of every boundary layer drawn at a vintage, for the map's
// boundary note: each layer that has the vintage, in manifest order,
// each distinct source once. A layer without the vintage, or without a
// source, adds nothing; etl/check.mjs refuses a vintage with no source,
// so the page never has to.
export function boundarySources(manifest, vintage) {
  const sources = [];
  for (const layer of Object.values(manifest.layers)) {
    const v = layer.vintages && layer.vintages[vintage];
    if (v && v.source && !sources.includes(v.source)) sources.push(v.source);
  }
  return sources;
}

export function vintagesOf(manifest, layer) {
  const vintages = manifest.layers[layer].vintages;
  return Object.keys(vintages).sort().reverse().map(id => ({ id: id, label: vintages[id].label }));
}

// Authority codes whose bounding box contains the point. Usually one,
// occasionally two along a border; the ward test settles it.
export function authoritiesAt(entry, lng, lat) {
  return Object.keys(entry.authorities).filter(code => bboxContains(entry.authorities[code].bbox, lng, lat));
}

export function authoritiesInView(entry, viewBbox) {
  return Object.keys(entry.authorities).filter(code => bboxIntersects(entry.authorities[code].bbox, viewBbox));
}

// The ward containing the point in one prepared authority, or null.
export function wardAt(authority, lng, lat) {
  for (const ward of authority.wards) {
    if (bboxContains(ward.bbox, lng, lat) && pointInGeometry(lng, lat, ward.geometry)) return ward;
  }
  return null;
}
