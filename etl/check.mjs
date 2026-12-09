// Reads back what the ETL wrote, checks it, and prints a short report.
// The last step of `make data`.
//
//   node check.mjs [data dir] [landmarks] [ward mappings]
//
// Defaults are site/assets/data, etl/definitions/landmarks.json and
// etl/definitions/ward-mappings.csv, run from the repository root. Only what the page reads is read: the
// manifest and the files it names. Landmarks are resolved with the
// page's own lookup code from site/assets/js/core, not a copy. Every
// check runs; any failure is listed at the end and the exit code is
// non-zero.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { readCsv } from './csv.mjs';

const dataDir = process.argv[2] || 'site/assets/data';
const landmarksPath = process.argv[3] || 'etl/definitions/landmarks.json';
const mappingsPath = process.argv[4] || 'etl/definitions/ward-mappings.csv';
const boundariesDir = path.join(dataDir, 'boundaries');
const coreDir = path.resolve('site/assets/js/core');
const { vintageEntry, authoritiesAt, wardAt } = await import(pathToFileURL(path.join(coreDir, 'lookup.js')));
const { geometryBbox } = await import(pathToFileURL(path.join(coreDir, 'geometry.js')));

// Anything outside this is not in Wales: a missed reprojection leaves
// coordinates in metres, swapped axes put Wales in the Indian Ocean.
const WALES = { west: -5.9, south: 51.2, east: -2.5, north: 53.6 };
const WARD_CODE = /^W05\d{6}$/;

const failures = [];
const fail = message => failures.push(message);
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));

function rings(geometry) {
  if (geometry.type === 'Polygon') return geometry.coordinates;
  if (geometry.type === 'MultiPolygon') return geometry.coordinates.flat();
  return null;
}

// Checks one ward's geometry; returns its bbox and position count.
function checkGeometry(where, geometry) {
  const rs = geometry && rings(geometry);
  if (!rs) { fail(where + ': geometry is ' + (geometry ? geometry.type : 'missing')); return null; }
  const bbox = [Infinity, Infinity, -Infinity, -Infinity];
  let positions = 0, outside = 0, firstOutside = null;
  for (const ring of rs) {
    const first = ring[0], last = ring[ring.length - 1];
    if (ring.length < 4) fail(where + ': a ring has ' + ring.length + ' positions');
    else if (first[0] !== last[0] || first[1] !== last[1]) fail(where + ': a ring is not closed');
    for (const [lng, lat] of ring) {
      positions++;
      if (lng < WALES.west || lng > WALES.east || lat < WALES.south || lat > WALES.north) {
        outside++;
        if (!firstOutside) firstOutside = [lng, lat];
      }
      if (lng < bbox[0]) bbox[0] = lng;
      if (lat < bbox[1]) bbox[1] = lat;
      if (lng > bbox[2]) bbox[2] = lng;
      if (lat > bbox[3]) bbox[3] = lat;
    }
  }
  if (outside) fail(where + ': ' + outside + ' coordinate(s) outside Wales, first ' + JSON.stringify(firstOutside));
  return { bbox, positions };
}

const contains = (outer, inner) =>
  outer[0] <= inner[0] + 1e-6 && outer[1] <= inner[1] + 1e-6 &&
  outer[2] >= inner[2] - 1e-6 && outer[3] >= inner[3] - 1e-6;

const manifest = readJson(path.join(boundariesDir, 'manifest.json'));
const groupsIndex = path.join(dataDir, 'groups', 'index.json');
const groups = fs.existsSync(groupsIndex) ? readJson(groupsIndex).groups : [];
// A code the mappings file recodes must never reach the files.
const recodedFrom = new Map(readCsv(mappingsPath).records.map(r => [r.from_code, r.to_code]));
// The example ward is the first ward of the first group in the index, if any.
const exampleCode = groups.length ? readJson(path.join(dataDir, 'groups', groups[0].id + '.json')).wards[0] : null;
const report = [];

// Every layer's every vintage names its source: the page shows it, and
// the Data page lists it (workplans/PRINCIPLES.md).
for (const [layerId, layer] of Object.entries(manifest.layers)) {
  for (const [vintage, v] of Object.entries(layer.vintages || {})) {
    if (typeof v.source !== 'string' || !v.source.trim()) fail(layerId + ' ' + vintage + ': no source in the manifest');
  }
}

for (const [vintage, entry] of Object.entries(manifest.layers.wards.vintages).sort()) {
  const seen = new Map(); // ward code -> authority code
  let wards = 0, positions = 0, bytes = 0;
  let fewest = null, most = null, example = null;

  for (const [laCode, info] of Object.entries(entry.authorities)) {
    const file = path.join(boundariesDir, info.file);
    const where = vintage + ' ' + laCode;
    if (!fs.existsSync(file)) { fail(where + ': ' + info.file + ' is missing'); continue; }

    const size = fs.statSync(file).size;
    if (size !== info.bytes) fail(where + ': manifest says ' + info.bytes + ' bytes, file is ' + size);
    bytes += size;

    const features = readJson(file).features;
    if (features.length !== info.wards) fail(where + ': manifest says ' + info.wards + ' wards, file has ' + features.length);

    for (const f of features) {
      const p = f.properties || {};
      const id = where + ' ' + (p.code || '?') + ' ' + (p.name || '');
      if (!WARD_CODE.test(p.code || '')) fail(id + ': not a ward code');
      if (recodedFrom.has(p.code)) fail(id + ': should have been recoded to ' + recodedFrom.get(p.code));
      if (seen.has(p.code)) fail(id + ': also in ' + seen.get(p.code));
      seen.set(p.code, laCode);
      if (p.la_code !== laCode) fail(id + ': la_code is ' + p.la_code);
      if (!p.name) fail(id + ': no name');

      const g = checkGeometry(id, f.geometry);
      if (!g) continue;
      if (!contains(info.bbox, g.bbox)) fail(id + ': outside the manifest bbox of ' + laCode);
      wards++;
      positions += g.positions;
      const summary = { code: p.code, name: p.name, authority: info.name, positions: g.positions, bbox: g.bbox };
      if (!fewest || g.positions < fewest.positions) fewest = summary;
      if (!most || g.positions > most.positions) most = summary;
      if (p.code === exampleCode) example = summary;
    }
  }

  // The overview must cover the same authorities.
  const overviewEntry = manifest.layers.authorities && manifest.layers.authorities.vintages[vintage];
  if (!overviewEntry) fail(vintage + ': no authorities overview in the manifest');
  else {
    const overview = new Set(readJson(path.join(boundariesDir, overviewEntry.file)).features.map(f => f.properties.code));
    const expected = new Set(Object.keys(entry.authorities));
    const missing = [...expected].filter(c => !overview.has(c));
    const extra = [...overview].filter(c => !expected.has(c));
    if (missing.length) fail(vintage + ': overview lacks ' + missing.join(', '));
    if (extra.length) fail(vintage + ': overview has ' + extra.join(', ') + ', not in the manifest');
  }

  const fmt = n => n.toLocaleString('en-GB');
  const round = bbox => '[' + bbox.map(v => v.toFixed(4)).join(', ') + ']';
  report.push('wards ' + vintage + ': ' + fmt(wards) + ' wards in ' + Object.keys(entry.authorities).length +
    ' authorities, ' + fmt(positions) + ' positions, ' + (bytes / 1048576).toFixed(2) + ' MB');
  if (fewest) report.push('  fewest positions: ' + fewest.code + ' ' + fewest.name + ' (' + fewest.authority + '), ' + fmt(fewest.positions));
  if (most) report.push('  most positions:   ' + most.code + ' ' + most.name + ' (' + most.authority + '), ' + fmt(most.positions));
  if (example) {
    report.push('  example: ' + example.code + ' ' + example.name + ', ' + example.authority + ', ' +
      fmt(example.positions) + ' positions, bbox ' + round(example.bbox));
  }
}

report.push('ward mappings: ' + recodedFrom.size + ' code(s) recoded by ' + mappingsPath);

// ---- landmarks: known points through the page's lookup ----

if (fs.existsSync(landmarksPath)) {
  const spec = readJson(landmarksPath);
  const entry = vintageEntry(manifest, spec.layer, spec.vintage);
  const prepared = new Map(); // authority code -> { wards } as the page prepares it
  const authority = function (code) {
    if (!prepared.has(code)) {
      const features = readJson(path.join(boundariesDir, entry.authorities[code].file)).features;
      prepared.set(code, { wards: features.map(f => ({
        code: f.properties.code, name: f.properties.name, geometry: f.geometry, bbox: geometryBbox(f.geometry)
      })) });
    }
    return prepared.get(code);
  };

  let resolved = 0;
  for (const l of spec.landmarks) {
    let found = null;
    for (const code of authoritiesAt(entry, l.lng, l.lat)) {
      found = wardAt(authority(code), l.lng, l.lat);
      if (found) break;
    }
    const got = found ? found.code + ' ' + found.name : 'no ward';
    const want = l.ward ? l.ward + ' ' + l.ward_name : 'no ward';
    if (got === want) resolved++;
    else fail('landmark ' + l.name + ' [' + l.lng + ', ' + l.lat + ']: expected ' + want + ', found ' + got);
  }
  report.push('landmarks ' + spec.vintage + ': ' + resolved + ' of ' + spec.landmarks.length + ' resolve as expected');
} else {
  fail('no landmarks file at ' + landmarksPath);
}

console.log('== check: ' + dataDir);
console.log(report.join('\n'));
if (failures.length) {
  console.error(failures.join('\n'));
  console.error(failures.length + ' check(s) failed.');
  process.exit(1);
}
console.log('all checks passed');
