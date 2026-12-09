// Checks the group registry, groups/<id>.json, against the built
// boundary files, then publishes it where the page loads it.
//
//   node groups.mjs [groups dir] [boundaries dir] [output dir]
//
// Defaults are the repository paths, run from the repository root (the
// ETL container's working directory). Every *.json file in the groups
// dir is one group (see groups/README.md). Any problem names the file,
// every problem is listed, and nothing is written.
//
// Writes, in ASCII, with keys in a fixed order, so a rerun on the same
// inputs writes the same bytes:
//   <output>/index.json   {"groups": [{id, name, organisation, vintage,
//                          aliases, wards: <count>, authorities}]},
//                          sorted by name, then id
//   <output>/<id>.json    the group, with its id and authorities added
// and removes every other file in the output dir, so a deleted group
// goes. There is no default group: a page with no ?group= shows all of
// Wales.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// The one implementation of the id, shared with the page.
const { groupId, aliasOf } = await import(pathToFileURL(path.resolve('site/assets/js/core/groupid.js')).href);

const [
  groupsDir = 'groups',
  boundariesDir = 'site/assets/data/boundaries',
  outDir = 'site/assets/data/groups'
] = process.argv.slice(2);

const ID = /^[0-9a-f]{32}$/;
const manifest = JSON.parse(fs.readFileSync(path.join(boundariesDir, 'manifest.json'), 'utf8'));
const vintages = manifest.layers.wards.vintages;
const problems = [];

// Ward code -> authority code, per vintage, read from the boundary files
// once each.
const wardAuthorities = new Map();
function wardsOf(vintage) {
  if (!wardAuthorities.has(vintage)) {
    const map = new Map();
    for (const [code, info] of Object.entries(vintages[vintage].authorities)) {
      const geojson = JSON.parse(fs.readFileSync(path.join(boundariesDir, info.file), 'utf8'));
      geojson.features.forEach(f => map.set(f.properties.code, code));
    }
    wardAuthorities.set(vintage, map);
  }
  return wardAuthorities.get(vintage);
}

const isText = v => typeof v === 'string' && v.trim() !== '';

const groups = [];
const aliasOwner = new Map(); // alias -> file
for (const file of fs.readdirSync(groupsDir).filter(f => f.endsWith('.json')).sort()) {
  const where = path.join(groupsDir, file);
  let g;
  try {
    g = JSON.parse(fs.readFileSync(where, 'utf8'));
  } catch (err) {
    problems.push(where + ': not JSON (' + err.message + ')');
    continue;
  }
  const before = problems.length;
  for (const key of ['name', 'organisation', 'vintage']) {
    if (!isText(g[key])) problems.push(where + ': no ' + key);
  }
  if (g.note !== undefined && !isText(g.note)) problems.push(where + ': note is not text');
  if (!Array.isArray(g.wards) || !g.wards.length || !g.wards.every(isText)) problems.push(where + ': wards must be a list of ward codes');
  if (!Array.isArray(g.aliases) || !g.aliases.every(isText)) problems.push(where + ': aliases must be a list of text');
  if (isText(g.vintage) && !vintages[g.vintage]) problems.push(where + ': vintage ' + g.vintage + ' is not in the manifest');
  if (problems.length > before) continue;

  let id;
  try {
    id = groupId(g.wards, g.vintage);
  } catch (err) {
    problems.push(where + ': ' + err.message);
    continue;
  }
  if (file !== id + '.json') problems.push(where + ': its id is ' + id + ', so it must be named ' + id + '.json');

  const wards = wardsOf(g.vintage);
  const missing = g.wards.filter(code => !wards.has(code));
  if (missing.length) problems.push(where + ': not wards in ' + g.vintage + ': ' + missing.join(', '));

  if (!g.aliases.includes(aliasOf(g.name))) problems.push(where + ': aliases must include ' + aliasOf(g.name));
  for (const alias of g.aliases) {
    if (ID.test(alias)) problems.push(where + ': alias ' + alias + ' looks like an id');
    if (aliasOwner.has(alias)) problems.push(where + ': alias ' + alias + ' is also used by ' + aliasOwner.get(alias));
    else aliasOwner.set(alias, where);
  }

  const codes = [...g.wards].sort();
  const authorities = [...new Set(codes.filter(c => wards.has(c)).map(c => wards.get(c)))].sort();
  groups.push({ id, name: g.name, organisation: g.organisation, note: g.note, vintage: g.vintage,
    aliases: g.aliases, authorities, wards: codes });
}

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(problems.length + ' problem(s) in ' + groupsDir + '/; nothing written.');
  process.exit(1);
}

// JSON in ASCII: anything else as \u escapes, so names in Welsh survive
// any encoding.
const ascii = v => JSON.stringify(v).replace(/[\u007f-￿]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
// One key per line, each value on one line.
const lines = (obj, keys) => '{\n' + keys.filter(k => obj[k] !== undefined)
  .map(k => '  ' + JSON.stringify(k) + ': ' + ascii(obj[k])).join(',\n') + '\n}\n';

groups.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : a.id < b.id ? -1 : 1);

fs.mkdirSync(outDir, { recursive: true });
const written = new Set(['index.json']);
const entries = groups.map(g => ascii({ id: g.id, name: g.name, organisation: g.organisation, vintage: g.vintage,
  aliases: g.aliases, wards: g.wards.length, authorities: g.authorities }));
fs.writeFileSync(path.join(outDir, 'index.json'),
  '{\n  "groups": [\n' + entries.map(e => '    ' + e).join(',\n') + (entries.length ? '\n' : '') + '  ]\n}\n');
for (const g of groups) {
  fs.writeFileSync(path.join(outDir, g.id + '.json'),
    lines(g, ['id', 'name', 'organisation', 'note', 'vintage', 'aliases', 'authorities', 'wards']));
  written.add(g.id + '.json');
}
for (const file of fs.readdirSync(outDir)) {
  if (!written.has(file)) fs.rmSync(path.join(outDir, file), { recursive: true });
}
// The single file this registry replaced.
fs.rmSync(path.join(path.dirname(outDir), 'groups.json'), { force: true });

console.log('wrote ' + outDir + ': ' + groups.length + ' group(s) checked');
