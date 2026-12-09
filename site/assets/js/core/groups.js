// Pure helpers for groups: named sets of wards such as an ancient parish.
// At run time a group is its published file (assets/data/groups/<id>.json)
// with `codes`, a Set of its ward codes.
import { forEachRing } from './geometry.js';

// The index entry whose id or one of whose aliases is value, or null.
export function findGroup(index, value) {
  return index.groups.find(g => g.id === value || g.aliases.includes(value)) || null;
}

export function groupContains(group, wardCode) {
  return group.codes.has(wardCode);
}

// The group's ward codes missing from the loaded authorities. A file that
// does not match the boundaries should fail loudly, not silently shrink
// the boundary.
export function missingWards(group, authorities) {
  const present = new Set();
  authorities.forEach(a => a.wards.forEach(w => present.add(w.code)));
  return [...group.codes].filter(code => !present.has(code));
}

// The group's outer boundary as a list of segments. The build keeps
// neighbouring wards exactly flush, so an edge shared by two wards in the
// group appears twice with identical coordinates; dropping those leaves
// only the edges that separate the group from everything else.
export function groupOutline(groupWards) {
  const counts = new Map();
  const segments = new Map();
  for (const ward of groupWards) {
    forEachRing(ward.geometry, function (ring) {
      for (let i = 1; i < ring.length; i++) {
        const a = ring[i - 1], b = ring[i];
        if (a[0] === b[0] && a[1] === b[1]) continue;
        const ka = a[0] + ',' + a[1], kb = b[0] + ',' + b[1];
        const key = ka < kb ? ka + '|' + kb : kb + '|' + ka;
        counts.set(key, (counts.get(key) || 0) + 1);
        segments.set(key, [a, b]);
      }
    });
  }
  const outline = [];
  counts.forEach(function (n, key) { if (n === 1) outline.push(segments.get(key)); });
  return outline;
}
