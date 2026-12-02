// The hand-made fixture authority, prepared the way
// site/assets/js/load/boundaries.js prepares a file, and a small
// manifest to go with it.
//
// tests/fixtures/authority.json, drawn in degrees near 0,0:
//
//   1 +-------+-------+   +---+   +---+
//     |   A   |       |   | C |   | C |
//     |  +-+  |   B   |   |   |   |   |
//     |  +-+  |       |   |   |   |   |
//   0 +-------+-------+   +---+   +---+
//     0       1       2   3   4   5   6
//
// A has a hole 0.4..0.6; A and B share the edge at 1 with identical
// coordinates; C is one ward in two parts.
import fs from 'node:fs';
import { geometryBbox } from '../../site/assets/js/core/geometry.js';

export const A = 'W05000001';
export const B = 'W05000002';
export const C = 'W05000003';

export function fixtureAuthority() {
  const url = new URL('../fixtures/authority.json', import.meta.url);
  const geojson = JSON.parse(fs.readFileSync(url, 'utf8'));
  return {
    code: 'W06000001',
    name: 'Fixture',
    geojson: geojson,
    wards: geojson.features.map(f => ({
      code: f.properties.code,
      name: f.properties.name,
      bbox: geometryBbox(f.geometry),
      geometry: f.geometry
    }))
  };
}

export function ward(authority, code) {
  return authority.wards.find(w => w.code === code);
}

// Two vintages; in the newer one the boxes of X and Y overlap between
// 1.5 and 2.
export const MANIFEST = {
  layers: {
    wards: {
      vintages: {
        '2021-02': { label: 'February 2021', authorities: { X: { bbox: [0, 0, 2, 1] } } },
        '2022-05': {
          label: 'May 2022',
          authorities: {
            X: { bbox: [0, 0, 2, 1] },
            Y: { bbox: [1.5, 0, 6, 1] }
          }
        }
      }
    }
  }
};
