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
    highlight: cssVar('--map-highlight'),
    scale: [1, 2, 3, 4, 5].map(i => cssVar('--map-scale-' + i)),
    noValue: cssVar('--map-no-value')
  };

  // The zoom buttons sit top right: the open Explore column lies over the
  // map's left edge.
  const map = L.map(el, { zoomSnap: 0.5, zoomControl: false }).setView(WALES_CENTRE, 8);
  L.control.zoom({ position: 'topright' }).addTo(map);
  // crossOrigin: tiles are fetched in anonymous CORS mode, so no cookie
  // is sent with them or stored from them (workplans/PRINCIPLES.md).
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    crossOrigin: true,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);

  // The legend: a control in the bottom-right corner, which
  // render/legend.js fills through legendElement(); style.css hides it
  // while it is empty. Clicks and scrolls on it stop there, so reading or
  // scrolling the legend never moves the map or drops a pin.
  const legendEl = L.DomUtil.create('div', 'map-legend');
  legendEl.setAttribute('aria-live', 'polite');
  L.DomEvent.disableClickPropagation(legendEl);
  L.DomEvent.disableScrollPropagation(legendEl);
  const LegendControl = L.Control.extend({ options: { position: 'bottomright' }, onAdd: () => legendEl });
  new LegendControl().addTo(map);

  map.createPane('authorities').style.zIndex = 420;
  map.createPane('outline').style.zIndex = 430;

  const wardLayers = new Map();   // authority code -> L.GeoJSON
  const featureLayers = new Map(); // ward code -> { layer, parent }
  let overview = null, outline = null, pin = null, highlighted = null;
  let fillOf = null; // code -> colour, 'no-value' or null; null: no colouring

  // A ward's style: coloured while fillOf is set, else the group fill for
  // a ward in the group.
  function wardStyle(code, isInGroup) {
    if (fillOf) {
      const fill = fillOf(code);
      if (fill === 'no-value') {
        return { color: theme.noValue, weight: 1, dashArray: '4 3', fillColor: theme.noValue, fillOpacity: 0.15 };
      }
      if (fill) return { color: theme.ward, weight: 0.8, dashArray: null, fillColor: fill, fillOpacity: 0.7 };
    } else if (isInGroup(code)) {
      return { color: theme.ward, weight: 1, dashArray: null, fillColor: theme.groupFill, fillOpacity: 0.3 };
    }
    return { color: theme.ward, weight: 0.8, dashArray: null, fillColor: theme.ward, fillOpacity: 0.03 };
  }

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

    // isInGroup(wardCode) decides the fill when no colouring is set; the
    // map knows nothing of groups.
    showWards(authorityCode, geojson, isInGroup) {
      if (wardLayers.has(authorityCode)) return;
      const parent = L.geoJSON(geojson, {
        style: f => wardStyle(f.properties.code, isInGroup),
        onEachFeature: function (f, layer) {
          layer.bindTooltip(textNode(f.properties.name), { sticky: true });
          featureLayers.set(f.properties.code, { layer: layer, parent: null });
        }
      }).addTo(map);
      geojson.features.forEach(f => { featureLayers.get(f.properties.code).parent = parent; });
      wardLayers.set(authorityCode, parent);
      if (highlighted) applyHighlight();
    },

    // fillOf(code) gives a ward's colour, 'no-value' for a ward with none,
    // or null for the default style; it applies to every drawn ward and to
    // wards drawn later. setFill(null) clears the colouring, and the group
    // fill returns. The group outline is drawn either way.
    setFill(fn) {
      fillOf = fn;
      featureLayers.forEach(entry => entry.parent.resetStyle(entry.layer));
      if (highlighted) applyHighlight();
    },

    // The colours setFill expects, read from style.css: scale, lightest
    // first, and noValue.
    colours() { return { scale: theme.scale.slice(), noValue: theme.noValue }; },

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

    clearPin() {
      if (pin) pin.remove();
      pin = null;
    },

    // coverLeft: the width in pixels, from the map's left edge, that the
    // open Explore column lies over (0 when nothing does). focus centres
    // the point in the part of the map left in view; fitBbox keeps the
    // box clear of the covered part.
    focus(lat, lng, zoom, coverLeft = 0) {
      const z = Math.max(map.getZoom(), zoom);
      map.setView(map.unproject(map.project([lat, lng], z).subtract([coverLeft / 2, 0]), z), z);
    },

    fitBbox(bbox, coverLeft = 0) {
      map.fitBounds([[bbox[1], bbox[0]], [bbox[3], bbox[2]]],
        { paddingTopLeft: [20 + coverLeft, 20], paddingBottomRight: [20, 20] });
    },

    viewBbox: viewBbox,
    zoom() { return map.getZoom(); },

    // The element the legend is drawn in, on the map.
    legendElement() { return legendEl; },

    // After the map's container changes size (a panel column opening or
    // closing), so the map fills it.
    resize() { map.invalidateSize(); }
  };
}
