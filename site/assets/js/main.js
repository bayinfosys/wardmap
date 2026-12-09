// UI wiring only: reads input, calls the load/core modules, hands results
// to the render modules.
import { loadGroups } from './load/groups.js';
import { appState } from './state/state.js';
import { loadManifest, loadAuthority, loadOverview } from './load/boundaries.js';
import { loadDatasetManifest, loadDataset } from './load/datasets.js';
import { vintageEntry, vintagesOf, authoritiesAt, authoritiesInView, wardAt, boundarySources } from './core/lookup.js';
import { groupContains, missingWards, groupOutline } from './core/groups.js';
import { distanceToSegmentsMetres } from './core/geometry.js';
import { entriesFor, quantileBreaks, classOf, classRanges, scaleIndex } from './core/datasets.js';
import { locate } from './geocode/index.js';
import { createMapView } from './render/map.js';
import { renderResult, renderMessage, renderVintages, formatDistance } from './render/result.js';
import { renderFigures } from './render/figures.js';
import { renderColourOptions, renderLegend } from './render/legend.js';
import { logEvent } from './analytics.js';
import { loadVersion } from './load/version.js';
import { versionInfo } from './core/version.js';
import { renderFooter } from './render/footer.js';

const NEAR_BOUNDARY_M = 50;  // closer than this, ask the user to check the pin
const WARDS_MIN_ZOOM = 11;   // below this only the group and authority outlines draw
const SEARCH_ZOOM = 16;

const resultEl = document.getElementById('result');
const figuresEl = document.getElementById('figures');
const form = document.getElementById('searchForm');
const queryInput = document.getElementById('query');
const vintageSelect = document.getElementById('vintage');
const vintageRow = document.getElementById('vintageRow');
const colourSelect = document.getElementById('colourBy');
const colourRow = document.getElementById('colourRow');
const legendEl = document.getElementById('legend');

const view = createMapView(document.getElementById('map'), {
  onPick: function (lat, lng, how) { checkLocation({ lat: lat, lng: lng, source: how, label: '', serviceWardCode: null }); },
  onView: function (bbox, zoom) {
    view.setOverviewVisible(zoom < WARDS_MIN_ZOOM);
    if (zoom >= WARDS_MIN_ZOOM) drawWardsInView(bbox);
  }
});

// ---- map layers ----

function isInGroup(wardCode) {
  return appState.displayVintage === appState.group.vintage && groupContains(appState.group, wardCode);
}

async function drawAuthority(code) {
  if (view.hasWards(code)) return;
  const authority = await loadAuthority(appState.manifest, 'wards', appState.displayVintage, code);
  view.showWards(code, authority.geojson, isInGroup);
}

function drawWardsInView(bbox) {
  const entry = vintageEntry(appState.manifest, 'wards', appState.displayVintage);
  authoritiesInView(entry, bbox).forEach(code => drawAuthority(code).catch(showError));
}

async function drawTimeLayer() {
  view.clearWards();
  view.showOverview(await loadOverview(appState.manifest, appState.displayVintage));
  view.setOverviewVisible(view.zoom() < WARDS_MIN_ZOOM);
  const entry = vintageEntry(appState.manifest, 'wards', appState.displayVintage);
  await Promise.all(appState.group.authorities.filter(code => entry.authorities[code]).map(drawAuthority));
  if (view.zoom() >= WARDS_MIN_ZOOM) drawWardsInView(view.viewBbox());
}

// ---- colouring by a measure ----

// Breaks are found once per choice, across every ward in the dataset, so
// a colour means the same wherever the map is panned.
function applyColouring() {
  if (!appState.colourBy) {
    view.setFill(null);
    renderLegend(legendEl, null);
    return;
  }
  const sep = appState.colourBy.indexOf(':');
  const dataset = appState.datasets[+appState.colourBy.slice(0, sep)];
  const measure = dataset.measures.find(m => m.id === appState.colourBy.slice(sep + 1));
  const values = dataset.values[measure.id];
  const colours = view.colours();
  const breaks = quantileBreaks(values, colours.scale.length);
  const colourOf = c => colours.scale[scaleIndex(c, breaks.length, colours.scale.length)];
  const index = new Map(dataset.codes.map((code, i) => [code, i]));

  view.setFill(function (code) {
    // Codes only match on the boundaries the dataset was built on.
    if (appState.displayVintage !== dataset.vintage) return null;
    const i = index.get(code);
    const c = i === undefined ? null : classOf(breaks, values[i]);
    return c === null ? 'no-value' : colourOf(c);
  });
  renderLegend(legendEl, {
    label: measure.label,
    unit: measure.unit,
    source: dataset.source + '. ' + dataset.licence + '.',
    wards: values.filter(v => v !== null).length,
    classes: classRanges(values, breaks).map((r, c) => ({ colour: colourOf(c), min: r.min, max: r.max }))
  });
}

// ---- the check ----

async function findWard(lng, lat) {
  const g = appState.group;
  const entry = vintageEntry(appState.manifest, g.layer, g.vintage);
  for (const code of authoritiesAt(entry, lng, lat)) {
    const authority = await loadAuthority(appState.manifest, g.layer, g.vintage, code);
    const ward = wardAt(authority, lng, lat);
    if (ward) return { ward: ward, authority: authority };
  }
  return { ward: null, authority: null };
}

async function checkLocation(loc) {
  view.setPin(loc.lat, loc.lng);
  const found = await findWard(loc.lng, loc.lat);
  const g = appState.group;
  const inside = !!found.ward && groupContains(g, found.ward.code);
  const distanceM = distanceToSegmentsMetres(loc.lng, loc.lat, appState.outline);

  const notes = [];
  if (distanceM < NEAR_BOUNDARY_M) {
    notes.push('This point is within ' + formatDistance(distanceM) + ' of the boundary. Drag the pin onto the house itself to be sure.');
  } else if (loc.source === 'postcode') {
    notes.push('A postcode gives its centre point. If the house is near the boundary, drag the pin onto it.');
  }
  if (found.ward && loc.serviceWardCode && loc.serviceWardCode !== found.ward.code) {
    notes.push('The postcode service lists this postcode in a different ward, so it may straddle a ward boundary.');
  }
  if (g.note) notes.push(g.note);

  view.highlightWard(found.ward ? found.ward.code : null);
  renderResult(resultEl, {
    inside: inside,
    groupName: g.name,
    wardName: found.ward ? found.ward.name : null,
    authorityName: found.authority ? found.authority.name : null,
    source: loc.source,
    label: loc.label,
    distanceM: distanceM,
    notes: notes
  });
  renderFigures(figuresEl, appState.datasets, found.ward ? found.ward.code : null);
  logEvent('wardmap_check', { source: loc.source, inside: inside, near_boundary: distanceM < NEAR_BOUNDARY_M });
}

function showError(err) {
  console.error(err);
  renderMessage(resultEl, err.message || String(err), 'error');
  renderFigures(figuresEl, [], null);
}

form.addEventListener('submit', async function (e) {
  e.preventDefault();
  renderMessage(resultEl, 'Looking up...', 'busy');
  renderFigures(figuresEl, [], null);
  try {
    const loc = await locate(queryInput.value);
    view.focus(loc.lat, loc.lng, SEARCH_ZOOM);
    await checkLocation(loc);
  } catch (err) {
    showError(err);
  }
});

colourSelect.addEventListener('change', function () {
  appState.colourBy = colourSelect.value;
  applyColouring();
});

vintageSelect.addEventListener('change', function () {
  appState.displayVintage = vintageSelect.value;
  drawTimeLayer().catch(showError);
});

// ---- start-up ----

async function init() {
  const groups = await loadGroups();
  const params = new URLSearchParams(location.search);
  appState.groupId = params.get('group') || groups.default;
  appState.group = groups.groups[appState.groupId];
  if (!appState.group) throw new Error('Unknown group "' + appState.groupId + '". Known: ' + Object.keys(groups.groups).join(', '));

  const g = appState.group;
  document.getElementById('groupName').textContent = g.name;
  document.title = g.name + ' | Ward Map';

  appState.manifest = await loadManifest();
  appState.displayVintage = g.vintage;
  vintageEntry(appState.manifest, g.layer, g.vintage);  // throws, naming it, if the group's vintage is missing
  document.getElementById('sourceNote').textContent = 'Boundaries: ' + boundarySources(appState.manifest, g.vintage).join(' ');
  renderVintages(vintageSelect, vintageRow, vintagesOf(appState.manifest, g.layer), g.vintage);

  // Wards are found in the group's vintage, so only datasets built on it.
  const datasets = entriesFor(await loadDatasetManifest(), g.vintage);
  appState.datasets = await Promise.all(datasets.map(loadDataset));
  renderColourOptions(colourSelect, colourRow, appState.datasets);

  appState.groupAuthorities = await Promise.all(g.authorities.map(code => loadAuthority(appState.manifest, g.layer, g.vintage, code)));
  const missing = missingWards(g, appState.groupAuthorities);
  if (missing.length) throw new Error('Group "' + appState.groupId + '" lists wards not in the data: ' + missing.join(', '));

  const groupWards = [];
  appState.groupAuthorities.forEach(a => a.wards.forEach(w => { if (groupContains(g, w.code)) groupWards.push(w); }));
  appState.outline = groupOutline(groupWards);
  view.showOutline(appState.outline);

  const bbox = groupWards.reduce((b, w) => [Math.min(b[0], w.bbox[0]), Math.min(b[1], w.bbox[1]),
    Math.max(b[2], w.bbox[2]), Math.max(b[3], w.bbox[3])], [Infinity, Infinity, -Infinity, -Infinity]);
  view.fitBbox(bbox);
  await drawTimeLayer();

  renderMessage(resultEl, 'Enter a postcode or address, or click the map.', 'info');
  logEvent('wardmap_view', { group: appState.groupId });
}

init().catch(showError);

// The footer does not wait for the map: loadVersion never rejects, and
// versionInfo never throws.
loadVersion().then(file => renderFooter(document.getElementById('siteFooter'), versionInfo(file)));
