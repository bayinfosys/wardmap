// The app's only mutable state. Everything derived (which ward, inside or
// outside, distance) is recomputed from these on every check.
export const appState = {
  manifest: null,
  groupId: null,
  group: null,           // entry from data/groups.json
  groupAuthorities: [],  // prepared authorities the group spans
  outline: [],           // group boundary segments, for distance checks
  displayVintage: null,  // the time layer shown on the map
  datasets: [],          // dataset files on the group's ward vintage
  colourBy: ''           // "<dataset index>:<measure id>", or '' for none
};
