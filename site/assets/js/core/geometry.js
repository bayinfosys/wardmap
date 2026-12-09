// Pure planar geometry on GeoJSON coordinates. No imports, no DOM.
// Every point is [lng, lat] (GeoJSON order), every bbox is
// [west, south, east, north].

const EARTH_RADIUS_M = 6371008.8;
const DEG = Math.PI / 180;

export function bboxContains(bbox, lng, lat) {
  return lng >= bbox[0] && lng <= bbox[2] && lat >= bbox[1] && lat <= bbox[3];
}

export function bboxIntersects(a, b) {
  return a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
}

// The smallest bbox holding every bbox given; [Infinity, Infinity,
// -Infinity, -Infinity] when given none.
export function bboxUnion(bboxes) {
  return bboxes.reduce((b, x) => [Math.min(b[0], x[0]), Math.min(b[1], x[1]),
    Math.max(b[2], x[2]), Math.max(b[3], x[3])], [Infinity, Infinity, -Infinity, -Infinity]);
}

export function geometryBbox(geometry) {
  const bbox = [Infinity, Infinity, -Infinity, -Infinity];
  forEachRing(geometry, function (ring) {
    for (const p of ring) {
      if (p[0] < bbox[0]) bbox[0] = p[0];
      if (p[1] < bbox[1]) bbox[1] = p[1];
      if (p[0] > bbox[2]) bbox[2] = p[0];
      if (p[1] > bbox[3]) bbox[3] = p[1];
    }
  });
  return bbox;
}

// Calls fn(ring) for every ring of a Polygon or MultiPolygon.
export function forEachRing(geometry, fn) {
  if (geometry.type === 'Polygon') geometry.coordinates.forEach(fn);
  else if (geometry.type === 'MultiPolygon') geometry.coordinates.forEach(poly => poly.forEach(fn));
  else throw new Error('Unsupported geometry type ' + geometry.type);
}

// Ray casting. A point exactly on an edge may go either way, which is why
// the app reports distance to the boundary rather than trusting a hair's
// breadth either side.
function pointInRing(lng, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1];
    const xj = ring[j][0], yj = ring[j][1];
    if ((yi > lat) !== (yj > lat) && lng < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// rings[0] is the outer ring, the rest are holes.
function pointInPolygon(lng, lat, rings) {
  if (!pointInRing(lng, lat, rings[0])) return false;
  for (let k = 1; k < rings.length; k++) {
    if (pointInRing(lng, lat, rings[k])) return false;
  }
  return true;
}

export function pointInGeometry(lng, lat, geometry) {
  if (geometry.type === 'Polygon') return pointInPolygon(lng, lat, geometry.coordinates);
  if (geometry.type === 'MultiPolygon') return geometry.coordinates.some(rings => pointInPolygon(lng, lat, rings));
  throw new Error('Unsupported geometry type ' + geometry.type);
}

// Shortest distance in metres from a point to a list of segments
// [[lng, lat], [lng, lat]]. Uses a local equirectangular projection centred
// on the point: over the few kilometres that matter here the error is far
// below a metre.
export function distanceToSegmentsMetres(lng, lat, segments) {
  const kx = Math.cos(lat * DEG) * DEG * EARTH_RADIUS_M;
  const ky = DEG * EARTH_RADIUS_M;
  let best = Infinity;
  for (const s of segments) {
    const ax = (s[0][0] - lng) * kx, ay = (s[0][1] - lat) * ky;
    const bx = (s[1][0] - lng) * kx, by = (s[1][1] - lat) * ky;
    const dx = bx - ax, dy = by - ay;
    const len2 = dx * dx + dy * dy;
    let t = len2 > 0 ? -(ax * dx + ay * dy) / len2 : 0;
    t = Math.max(0, Math.min(1, t));
    const px = ax + t * dx, py = ay + t * dy;
    const d = px * px + py * py;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}
