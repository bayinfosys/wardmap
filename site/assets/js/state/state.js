// The app's only mutable state. Everything derived (which ward, inside or
// outside, distance) is recomputed from these on every check.
export const appState = {
  manifest: null,
  groups: [],            // the group index's entries, for the drop-down and details
  groupId: null,         // the group's id; null when no group is chosen
  group: null,           // assets/data/groups/<id>.json with codes, a Set; null for all of Wales
  groupAuthorities: [],  // prepared authorities the group spans
  outline: [],           // group boundary segments, for distance checks
  displayVintage: null,  // the time layer shown on the map
  datasets: [],          // dataset files on the ward vintage in use
  colourBy: ''           // "<dataset index>:<measure id>", or '' for none
};
