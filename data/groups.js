// Pure data: named groups of wards. Nothing in this file calls a function.
//
// Each group is pinned to the time layer it was defined against. A new
// group is a data addition; ?group=<id> in the URL selects it.

export const DEFAULT_GROUP = 'hawarden-ancient-parish';

export const GROUPS = {
  'hawarden-ancient-parish': {
    name: 'Ancient Parish of Hawarden',
    note: 'Approximated from current electoral wards, so the historic parish line will differ in places.',
    layer: 'wards',
    vintage: '2022-05',
    authorities: ['W06000005'], // Flintshire
    wardCodes: [
      'W05001573', // Broughton North East
      'W05001579', // Buckley: Pentrobin
      'W05001592', // Hawarden: Aston
      'W05001593', // Hawarden: Ewloe
      'W05001594', // Hawarden: Mancot
      'W05001610', // Queensferry and Sealand
      'W05001611', // Saltney Ferry
      'W05001612', // Shotton East and Shotton Higher
      'W05001613'  // Shotton West
    ]
  }
};
