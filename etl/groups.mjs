// Checks the hand-written group definitions against the built boundary
// files, then copies them to where the page loads them.
//
//   node groups.mjs [definitions] [boundaries dir] [output]
//
// Defaults are the repository paths, run from the repository root. Each
// group's layer and vintage must be in the manifest, each authority it
// names must be in that vintage, and each ward it lists must be in one of
// those authorities with the same name. Any failure names the group and
// the ward, and nothing is written.
import fs from 'node:fs';
import path from 'node:path';

const [
  definitionsPath = 'etl/definitions/groups.json',
  boundariesDir = 'site/assets/data/boundaries',
  outPath = 'site/assets/data/groups.json'
] = process.argv.slice(2);

const text = fs.readFileSync(definitionsPath, 'utf8');
const definitions = JSON.parse(text);
const manifest = JSON.parse(fs.readFileSync(path.join(boundariesDir, 'manifest.json'), 'utf8'));
const problems = [];

const groups = definitions.groups || {};
if (!groups[definitions.default]) problems.push('the default group "' + definitions.default + '" is not defined');

for (const [id, group] of Object.entries(groups)) {
  const where = 'group ' + id;
  const layer = manifest.layers[group.layer];
  const vintage = layer && layer.vintages[group.vintage];
  if (!vintage) {
    problems.push(where + ': no ' + group.layer + '/' + group.vintage + ' in the manifest');
    continue;
  }

  // Ward code -> name, from the authorities the group names.
  const wardNames = new Map();
  for (const code of group.authorities || []) {
    const info = vintage.authorities[code];
    if (!info) {
      problems.push(where + ': authority ' + code + ' is not in ' + group.layer + '/' + group.vintage);
      continue;
    }
    const geojson = JSON.parse(fs.readFileSync(path.join(boundariesDir, info.file), 'utf8'));
    geojson.features.forEach(f => wardNames.set(f.properties.code, f.properties.name));
  }
  if (!(group.wards || []).length) problems.push(where + ': lists no wards');

  const seen = new Set();
  for (const ward of group.wards || []) {
    if (seen.has(ward.code)) problems.push(where + ': ward ' + ward.code + ' is listed twice');
    seen.add(ward.code);
    if (!wardNames.has(ward.code)) {
      problems.push(where + ': ward ' + ward.code + ' (' + ward.name + ') is not in its authorities');
    } else if (wardNames.get(ward.code) !== ward.name) {
      problems.push(where + ': ward ' + ward.code + ' is "' + wardNames.get(ward.code) + '" in the data, not "' + ward.name + '"');
    }
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(problems.length + ' problem(s) in ' + definitionsPath + '; nothing written.');
  process.exit(1);
}

// A checked copy: the file the page loads is the definitions, byte for byte.
fs.writeFileSync(outPath, text);
console.log('wrote ' + outPath + ': ' + Object.keys(groups).length + ' group(s) checked');
