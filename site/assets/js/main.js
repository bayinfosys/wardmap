// UI wiring only: reads input, calls the load/core modules, hands results
// to the render modules.
import { loadGroupIndex, loadGroup } from './load/groups.js';
import { appState } from './state/state.js';
import { loadManifest, loadAuthority, loadOverview } from './load/boundaries.js';
import { loadDatasetManifest, loadDataset } from './load/datasets.js';
import { vintageEntry, vintagesOf, authoritiesAt, authoritiesInView, wardAt, boundarySources } from './core/lookup.js';
import { findGroup, groupContains, missingWards, groupOutline } from './core/groups.js';
import { distanceToSegmentsMetres, bboxUnion } from './core/geometry.js';
import { entriesFor, quantileBreaks, classOf, classRanges, scaleIndex } from './core/datasets.js';
import { locate } from './geocode/index.js';
import { createMapView } from './render/map.js';
import { renderWard, renderVerdict, renderMessage, renderVintages, formatDistance } from './render/result.js';
import { renderFigures } from './render/figures.js';
import { renderGroupOptions, renderGroupDetails } from './render/groups.js';
import { showColumn, showSection } from './render/panel.js';
import { renderColourOptions, renderLegend } from './render/legend.js';
import { logEvent } from './analytics.js';
import { loadVersion } from './load/version.js';
import { versionInfo } from './core/version.js';
import { renderFooter } from './render/footer.js';

const NEAR_BOUNDARY_M = 50;  // closer than this, ask the user to check the pin
const WARDS_MIN_ZOOM = 11;   // below this only the group and authority outlines draw
const SEARCH_ZOOM = 16;

const wardEl = document.getElementById('ward');
const verdictEl = document.getElementById('verdict');
const figuresEl = document.getElementById('figures');
const form = document.getElementById('searchForm');
const queryInput = document.getElementById('query');
const vintageSelect = document.getElementById('vintage');
const vintageRow = document.getElementById('vintageRow');
const colourSelect = document.getElementById('colourBy');
const colourRow = document.getElementById('colourRow');
const groupSelect = document.getElementById('group');
const groupDetailsEl = document.getElementById('groupDetails');
const appEl = document.getElementById('app');
const exploreEl = document.getElementById('explore');
const mapEl = document.getElementById('map');
const narrowScreen = window.matchMedia('(max-width: 760px)');

// The width in pixels that the open Explore column lies over the map:
// 0 when it is collapsed, or on a narrow screen, where it stacks.
function exploreCover() {
  if (narrowScreen.matches || !appEl.classList.contains('explore-open')) return 0;
  return Math.max(0, exploreEl.getBoundingClientRect().right - mapEl.getBoundingClientRect().left);
}

const view = createMapView(document.getElementById('map'), {
  onPick: function (lat, lng, how) { checkLocation({ lat: lat, lng: lng, source: how, label: '', serviceWardCode: null }); },
  onView: function (bbox, zoom) {
    view.setOverviewVisible(zoom < WARDS_MIN_ZOOM);
    if (zoom >= WARDS_MIN_ZOOM) drawWardsInView(bbox);
  }
});
const legendEl = view.legendElement();

// The ward vintage lookups and datasets use: the group's, or the newest
// when no group is chosen.
function lookupVintage() {
  return appState.group ? appState.group.vintage : vintagesOf(appState.manifest, 'wards')[0].id;
}

// ---- map layers ----

function isInGroup(wardCode) {
  const g = appState.group;
  return !!g && appState.displayVintage === g.vintage && groupContains(g, wardCode);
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
  const groupAuthorities = appState.group ? appState.group.authorities : [];
  await Promise.all(groupAuthorities.filter(code => entry.authorities[code]).map(drawAuthority));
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
  const vintage = lookupVintage();
  const entry = vintageEntry(appState.manifest, 'wards', vintage);
  for (const code of authoritiesAt(entry, lng, lat)) {
    const authority = await loadAuthority(appState.manifest, 'wards', vintage, code);
    const ward = wardAt(authority, lng, lat);
    if (ward) return { ward: ward, authority: authority };
  }
  return { ward: null, authority: null };
}

let lookups = 0; // the latest lookup; one cleared or overtaken stops

async function checkLocation(loc) {
  const lookup = ++lookups;
  view.setPin(loc.lat, loc.lng);
  const found = await findWard(loc.lng, loc.lat);
  if (lookup !== lookups) return;
  // With no group there is no verdict and no boundary to be near.
  const g = appState.group;
  const inside = g ? !!found.ward && groupContains(g, found.ward.code) : null;
  const distanceM = g ? distanceToSegmentsMetres(loc.lng, loc.lat, appState.outline) : null;
  const near = !!g && distanceM < NEAR_BOUNDARY_M;

  // Notes about the lookup go with the ward; notes about the group's
  // boundary go with the verdict.
  const wardNotes = [];
  if (loc.source === 'postcode' && !near) {
    wardNotes.push('A postcode gives its centre point. If the house is near the boundary, drag the pin onto it.');
  }
  if (found.ward && loc.serviceWardCode && loc.serviceWardCode !== found.ward.code) {
    wardNotes.push('The postcode service lists this postcode in a different ward, so it may straddle a ward boundary.');
  }
  const verdictNotes = [];
  if (near) {
    verdictNotes.push('This point is within ' + formatDistance(distanceM) + ' of the boundary. Drag the pin onto the house itself to be sure.');
  }
  if (g && g.note) verdictNotes.push(g.note);

  view.highlightWard(found.ward ? found.ward.code : null);
  renderWard(wardEl, {
    wardName: found.ward ? found.ward.name : null,
    authorityName: found.authority ? found.authority.name : null,
    source: loc.source,
    label: loc.label,
    notes: wardNotes
  }, clearPlace);
  renderFigures(figuresEl, appState.datasets, found.ward ? found.ward.code : null);
  renderVerdict(verdictEl, g ? { inside: inside, groupName: g.name, distanceM: distanceM, notes: verdictNotes } : null);
  logEvent('wardmap_check', { source: loc.source, inside: inside, near_boundary: near });
}

// A prompt, "Looking up..." or an error takes the ward card's place, and
// the figures and verdict of any earlier lookup go with it.
function showMessage(text, kind) {
  renderMessage(wardEl, text, kind);
  renderFigures(figuresEl, [], null);
  renderVerdict(verdictEl, null);
}

// Clears the found place: the pin, the highlighted ward, the ward card,
// figures and verdict (back to the prompt), and the search box. The group,
// the colouring and the columns stay as they are. A lookup still running
// is dropped.
function clearPlace() {
  lookups++;
  view.clearPin();
  view.highlightWard(null);
  showMessage('Enter a postcode or address, or click the map.', 'info');
  queryInput.value = '';
}

// Escape clears the found place, except in a select, where Escape closes
// the list.
document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape' || e.defaultPrevented) return;
  if (document.activeElement && document.activeElement.tagName === 'SELECT') return;
  clearPlace();
});

function showError(err) {
  console.error(err);
  showMessage(err.message || String(err), 'error');
}

form.addEventListener('submit', async function (e) {
  e.preventDefault();
  showMessage('Looking up...', 'busy');
  try {
    const loc = await locate(queryInput.value);
    view.focus(loc.lat, loc.lng, SEARCH_ZOOM, exploreCover());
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

// ---- the group ----

let selecting = 0; // the latest selectGroup call; an older one stops

// Sets the page up for a group, by its id, or for all of Wales when id is
// null: the group and its authorities, the vintage, datasets and colour
// options, the outline and fit, the wards drawn, the title and the view
// log. Used at start-up and when the drop-down changes.
async function selectGroup(id) {
  const call = ++selecting;
  const file = id ? await loadGroup(id) : null;
  if (call !== selecting) return;

  appState.groupId = id;
  appState.group = file ? Object.assign({}, file, { codes: new Set(file.wards) }) : null;
  appState.groupAuthorities = [];
  appState.outline = [];
  const g = appState.group;
  groupSelect.value = id || '';
  renderGroupDetails(groupDetailsEl, id ? appState.groups.find(e => e.id === id) : null);
  document.title = g ? g.name + ' | Ward Map' : 'Ward Map';

  const vintage = lookupVintage();
  appState.displayVintage = vintage;
  const entry = vintageEntry(appState.manifest, 'wards', vintage);  // throws, naming it, if the group's vintage is missing
  document.getElementById('sourceNote').textContent = 'Boundaries: ' + boundarySources(appState.manifest, vintage).join(' ');
  renderVintages(vintageSelect, vintageRow, vintagesOf(appState.manifest, 'wards'), vintage);

  // Wards are found in this vintage, so only datasets built on it. The
  // chosen measure stays if this vintage has it.
  const datasets = await Promise.all(entriesFor(await loadDatasetManifest(), vintage).map(loadDataset));
  if (call !== selecting) return;
  appState.datasets = datasets;
  renderColourOptions(colourSelect, colourRow, appState.datasets);
  if ([...colourSelect.options].some(o => o.value === appState.colourBy)) colourSelect.value = appState.colourBy;
  else appState.colourBy = '';

  if (g) {
    const authorities = await Promise.all(g.authorities.map(code => loadAuthority(appState.manifest, 'wards', vintage, code)));
    if (call !== selecting) return;
    appState.groupAuthorities = authorities;
    const missing = missingWards(g, authorities);
    if (missing.length) throw new Error('Group "' + id + '" lists wards not in the data: ' + missing.join(', '));

    const groupWards = [];
    authorities.forEach(a => a.wards.forEach(w => { if (groupContains(g, w.code)) groupWards.push(w); }));
    appState.outline = groupOutline(groupWards);
    view.fitBbox(bboxUnion(groupWards.map(w => w.bbox)), exploreCover());
  } else {
    view.fitBbox(bboxUnion(Object.values(entry.authorities).map(a => a.bbox)), exploreCover());
  }
  view.showOutline(appState.outline);
  await drawTimeLayer();
  applyColouring();
  logEvent('wardmap_view', { group: appState.groupId });
}

// A choice in the drop-down: the pin, highlight and result belong to the
// old group, so they go. The URL names the group by its id, or nothing.
groupSelect.addEventListener('change', function () {
  const id = groupSelect.value || null;
  view.clearPin();
  view.highlightWard(null);
  showMessage('Enter a postcode or address, or click the map.', 'info');
  const url = new URL(location.href);
  if (id) url.searchParams.set('group', id);
  else url.searchParams.delete('group');
  history.replaceState(null, '', url);
  selectGroup(id).catch(showError);
});

// ---- the panel's columns and sections ----

// Each column's header opens or collapses it. Find takes its width from
// the map, so the map is resized after it; Explore lies over the map, so
// the map stays as it is. Each section of Explore collapses on its
// header. Explore starts collapsed (index.html), and nothing here opens
// it but the user.
document.querySelectorAll('.column__head').forEach(function (button) {
  button.addEventListener('click', function () {
    showColumn(appEl, button, button.getAttribute('aria-expanded') !== 'true');
    if (button.dataset.column === 'find') view.resize();
  });
});
document.querySelectorAll('.section__toggle').forEach(function (button) {
  button.addEventListener('click', function () {
    showSection(button, button.getAttribute('aria-expanded') !== 'true');
  });
});

// ---- start-up ----

async function init() {
  const params = new URLSearchParams(location.search);
  // No default group: without ?group= the page shows all of Wales.
  // ?group= takes an id or an alias, and the URL is left as given.
  const requested = params.get('group') || null;
  const [index, manifest] = await Promise.all([loadGroupIndex(), loadManifest()]);
  appState.manifest = manifest;
  appState.groups = index.groups;
  renderGroupOptions(groupSelect, index.groups);

  let id = null;
  if (requested) {
    const entry = findGroup(index, requested);
    if (!entry) throw new Error('Unknown group "' + requested + '".');
    id = entry.id;
  }
  await selectGroup(id);
  showMessage('Enter a postcode or address, or click the map.', 'info');
}

init().catch(showError);

// The footer does not wait for the map: loadVersion never rejects, and
// versionInfo never throws.
loadVersion().then(file => renderFooter(document.getElementById('siteFooter'), versionInfo(file)));
