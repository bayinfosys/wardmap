// Splits the processed all-Wales ward layer into one file per local
// authority, checks it, and records the result in manifest.json.
//
//   node manifest.mjs <wards.json> <out dir> <vintage> <authorities.json> <ward-mappings.csv>
//
// The manifest is merged, not overwritten: building a second vintage adds
// an entry alongside the first. This is what the time layers hang off.
//
// Before the checks, ward codes are recoded from the mappings file: the
// rows whose mapping is datamapwales-<vintage> turn a DataMapWales code
// into the ONS code the census and other datasets use.
import fs from 'node:fs';
import path from 'node:path';
import { readCsv } from './csv.mjs';

const [wardsPath, outDir, vintage, authoritiesPath, mappingsPath] = process.argv.slice(2);
if (!wardsPath || !outDir || !authoritiesPath || !mappingsPath || !/^\d{4}-\d{2}$/.test(vintage || '')) {
  console.error('usage: manifest.mjs <wards.json> <out dir> <YYYY-MM> <authorities.json> <ward-mappings.csv>');
  process.exit(2);
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];
const [year, month] = vintage.split('-').map(Number);
const vintageLabel = MONTHS[month - 1] + ' ' + year;

const wards = JSON.parse(fs.readFileSync(wardsPath, 'utf8'));
const authorityFeatures = JSON.parse(fs.readFileSync(authoritiesPath, 'utf8')).features;
const problems = [];

// Ward data names its authority as "SIR_Y_FFLINT_-_FLINTSHIRE"; the
// English half, normalised, is matched against the authority file.
function normalise(name) {
  return String(name).trim().toUpperCase().replace(/[\s_-]+/g, ' ').replace(/^THE /, '');
}
const authorityByName = new Map();
const authorityName = new Map();
for (const f of authorityFeatures) {
  authorityByName.set(normalise(f.properties.name), f.properties.code);
  authorityName.set(f.properties.code, f.properties.name);
}

// ---- recode: DataMapWales codes to ONS codes ----

// A row whose code is not in the data, or whose name is not the ward's
// name, is a problem: the mapping no longer says what it was written for.
const mappingId = 'datamapwales-' + vintage;
const mappings = readCsv(mappingsPath);
for (const column of ['mapping', 'from_code', 'to_code', 'name']) {
  if (!mappings.columns.includes(column)) problems.push(mappingsPath + ': no ' + column + ' column');
}
const byCode = new Map(wards.features.map(f => [f.properties.code, f.properties]));
let recoded = 0;
for (const row of mappings.records.filter(r => r.mapping === mappingId)) {
  const p = byCode.get(row.from_code);
  if (!p) { problems.push(mappingId + ': ' + row.from_code + ' (' + row.name + ') is not in the data'); continue; }
  if (p.name !== row.name) {
    problems.push(mappingId + ': ' + row.from_code + ' is "' + p.name + '" in the data, "' + row.name + '" in the mapping');
    continue;
  }
  p.code = row.to_code;
  recoded++;
}
console.log(mappingId + ': ' + recoded + ' ward code(s) recoded');

// ---- checks ----

const seen = new Set();
let noJoin = 0;
for (const f of wards.features) {
  const p = f.properties;
  if (!p.code) problems.push('ward without a code: ' + p.name);
  if (seen.has(p.code)) problems.push('duplicate ward code ' + p.code);
  seen.add(p.code);

  p.la_code = authorityByName.get(normalise(String(p.source_la).split('_-_').pop()));
  if (!p.la_code) { problems.push(p.code + ' ' + p.name + ': no authority named ' + p.source_la); continue; }
  p.la_name = authorityName.get(p.la_code);

  if (!p.join_la) noJoin++;
  else if (p.join_la !== p.la_code) {
    problems.push(p.code + ' ' + p.name + ': named ' + p.la_code + ' but lies in ' + p.join_la);
  }
}
if (noJoin) console.log(noJoin + ' ward(s) had no spatial cross-check (inner point offshore); named authority used');
if (problems.length) {
  console.error(problems.join('\n'));
  console.error(problems.length + ' problem(s); nothing written.');
  process.exit(1);
}

// ---- split ----

function extendBbox(bbox, coords) {
  if (typeof coords[0] === 'number') {
    bbox[0] = Math.min(bbox[0], coords[0]); bbox[1] = Math.min(bbox[1], coords[1]);
    bbox[2] = Math.max(bbox[2], coords[0]); bbox[3] = Math.max(bbox[3], coords[1]);
    return;
  }
  for (const c of coords) extendBbox(bbox, c);
}

const byAuthority = new Map();
for (const f of wards.features) {
  const p = f.properties;
  if (!byAuthority.has(p.la_code)) byAuthority.set(p.la_code, { name: p.la_name, features: [] });
  byAuthority.get(p.la_code).features.push({
    type: 'Feature',
    properties: { code: p.code, name: p.name, la_code: p.la_code },
    geometry: f.geometry
  });
}

const relDir = path.join('wards', vintage);
fs.rmSync(path.join(outDir, relDir), { recursive: true, force: true });
fs.mkdirSync(path.join(outDir, relDir), { recursive: true });

const authorities = {};
let totalBytes = 0;
for (const code of [...byAuthority.keys()].sort()) {
  const entry = byAuthority.get(code);
  const bbox = [Infinity, Infinity, -Infinity, -Infinity];
  entry.features.forEach(f => extendBbox(bbox, f.geometry.coordinates));
  const body = JSON.stringify({ type: 'FeatureCollection', features: entry.features });
  const rel = path.join(relDir, code + '.json');
  fs.writeFileSync(path.join(outDir, rel), body);
  totalBytes += body.length;
  authorities[code] = {
    name: entry.name,
    file: rel.split(path.sep).join('/'),
    bbox: bbox.map(v => Math.round(v * 1e6) / 1e6),
    wards: entry.features.length,
    bytes: body.length
  };
  console.log(code.padEnd(10) + String(entry.features.length).padStart(4) + ' wards ' +
    (body.length / 1024).toFixed(0).padStart(6) + ' KB  ' + entry.name);
}
console.log('total ' + wards.features.length + ' wards, ' + (totalBytes / 1048576).toFixed(2) + ' MB');

// ---- manifest (merge) ----

const manifestPath = path.join(outDir, 'manifest.json');
const manifest = fs.existsSync(manifestPath)
  ? JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  : { layers: {} };

manifest.layers.wards = manifest.layers.wards || { label: 'Electoral wards', vintages: {} };
manifest.layers.wards.vintages[vintage] = {
  label: vintageLabel,
  source: 'Welsh Government, DataMapWales: Electoral Wards Wales. Open Government Licence v3.0. Contains OS data (c) Crown copyright and database right.',
  authorities: authorities
};

manifest.layers.authorities = manifest.layers.authorities || { label: 'Local authorities', vintages: {} };
manifest.layers.authorities.vintages[vintage] = {
  label: vintageLabel,
  source: 'Welsh Government, DataMapWales: Local Authorities - High Water mark. Open Government Licence v3.0. Contains OS data (c) Crown copyright and database right.',
  file: 'authorities/' + vintage + '/wales.json'
};

// The newest vintage is the default view; older ones are the time layers.
const newest = Object.keys(manifest.layers.wards.vintages).sort().pop();
manifest.default = { layer: 'wards', vintage: newest };

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log('wrote ' + manifestPath);
