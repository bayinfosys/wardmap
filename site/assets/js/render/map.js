// All Leaflet calls live here. Colours come from CSS custom properties in
// style.css, read once when the map is created.
import * as L from '../../vendor/leaflet/leaflet-src.esm.js';

const WALES_CENTRE = [52.35, -3.8];

function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// Tooltip content as a text node, so a name can never be read as HTML.
function textNode(text) {
  const span = document.createElement('span');
  span.textContent = text;
  return span;
}

function toLatLng(p) { return [p[1], p[0]]; }

// handlers.onPick(lat, lng, how)  - map click or pin drag
// handlers.onView(bbox, zoom)     - after every pan/zoom
export function createMapView(el, handlers) {
  const theme = {
    ward: cssVar('--map-ward'),
    groupFill: cssVar('--map-group-fill'),
    outline: cssVar('--map-outline'),
    authority: cssVar('--map-authority'),
    highlight: cssVar('--map-highlight')
  };

  const map = L.map(el, { zoomSnap: 0.5 }).setView(WALES_CENTRE, 8);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);

  map.createPane('authorities').style.zIndex = 420;
  map.createPane('outline').style.zIndex = 430;

  const wardLayers = new Map();   // authority code -> L.GeoJSON
  const featureLayers = new Map(); // ward code -> { layer, parent }
  let overview = null, outline = null, pin = null, highlighted = null;

  function viewBbox() {
    const b = map.getBounds();
    return [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()];
  }

  function applyHighlight() {
    featureLayers.forEach(function (entry, code) {
      if (code === highlighted) entry.layer.setStyle({ color: theme.highlight, weight: 3 });
      else entry.parent.resetStyle(entry.layer);
    });
  }

  map.on('click', e => handlers.onPick(e.latlng.lat, e.latlng.lng, 'click'));
  map.on('moveend', () => handlers.onView(viewBbox(), map.getZoom()));

  return {
    showOverview(geojson) {
      if (overview) overview.remove();
      overview = L.geoJSON(geojson, {
        pane: 'authorities',
        interactive: false,
        style: { color: theme.authority, weight: 1.5, dashArray: '4 4', fill: false }
      }).addTo(map);
    },

    // The overview is simplified to 50 m, so it is only drawn when zoomed out.
    setOverviewVisible(visible) {
      if (!overview) return;
      if (visible && !map.hasLayer(overview)) overview.addTo(map);
      if (!visible && map.hasLayer(overview)) overview.remove();
    },

    hasWards(authorityCode) { return wardLayers.has(authorityCode); },

    // isInGroup(wardCode) decides the fill; the map knows nothing of groups.
    showWards(authorityCode, geojson, isInGroup) {
      if (wardLayers.has(authorityCode)) return;
      const parent = L.geoJSON(geojson, {
        style: f => isInGroup(f.properties.code)
          ? { color: theme.ward, weight: 1, fillColor: theme.groupFill, fillOpacity: 0.3 }
          : { color: theme.ward, weight: 0.8, fillColor: theme.ward, fillOpacity: 0.03 },
        onEachFeature: function (f, layer) {
          layer.bindTooltip(textNode(f.properties.name), { sticky: true });
          featureLayers.set(f.properties.code, { layer: layer, parent: null });
        }
      }).addTo(map);
      geojson.features.forEach(f => { featureLayers.get(f.properties.code).parent = parent; });
      wardLayers.set(authorityCode, parent);
      if (highlighted) applyHighlight();
    },

    clearWards() {
      wardLayers.forEach(layer => layer.remove());
      wardLayers.clear();
      featureLayers.clear();
    },

    showOutline(segments) {
      if (outline) outline.remove();
      outline = L.polyline(segments.map(s => [toLatLng(s[0]), toLatLng(s[1])]), {
        pane: 'outline', interactive: false, color: theme.outline, weight: 3
      }).addTo(map);
    },

    highlightWard(code) {
      highlighted = code;
      applyHighlight();
    },

    setPin(lat, lng) {
      if (!pin) {
        pin = L.marker([lat, lng], { draggable: true, autoPan: true, title: 'Drag onto the house' }).addTo(map);
        pin.on('dragend', function () {
          const p = pin.getLatLng();
          handlers.onPick(p.lat, p.lng, 'drag');
        });
      } else {
        pin.setLatLng([lat, lng]);
      }
    },

    focus(lat, lng, zoom) { map.setView([lat, lng], Math.max(map.getZoom(), zoom)); },

    fitBbox(bbox) { map.fitBounds([[bbox[1], bbox[0]], [bbox[3], bbox[2]]], { padding: [20, 20] }); },

    viewBbox: viewBbox,
    zoom() { return map.getZoom(); }
  };
}
