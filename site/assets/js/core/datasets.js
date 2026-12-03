// Pure queries over the dataset files in assets/data/datasets/: no DOM,
// no fetch. A dataset holds measures [{ id, label, unit }], codes (ward
// codes, sorted) and values { <measure id>: [value or null, in codes
// order] }; see the README, Tabular data.

// The manifest entries whose ward vintage is the one given: a ward code
// is only looked up in a dataset built on the same boundaries.
export function entriesFor(manifest, vintage) {
  return manifest.datasets.filter(e => e.vintage === vintage);
}

// Index of code in the sorted array codes, or -1.
function indexOf(codes, code) {
  let lo = 0, hi = codes.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (codes[mid] === code) return mid;
    if (codes[mid] < code) lo = mid + 1; else hi = mid - 1;
  }
  return -1;
}

// Each measure's id, label, unit and value for one ward, in the dataset's
// measure order. The value is null when the ward has none, or is not in
// the dataset.
export function wardValues(dataset, code) {
  const i = indexOf(dataset.codes, code);
  return dataset.measures.map(m => ({
    id: m.id,
    label: m.label,
    unit: m.unit,
    value: i < 0 || dataset.values[m.id][i] === undefined ? null : dataset.values[m.id][i]
  }));
}

// "3,222 people"; "no value" for null, never zero.
export function formatValue(value, unit) {
  if (value === null || value === undefined) return 'no value';
  const [whole, fraction] = String(Math.abs(value)).split('.');
  const text = (value < 0 ? '-' : '') + whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') +
    (fraction ? '.' + fraction : '');
  return unit ? text + ' ' + unit : text;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];

// "2021-03-21" as "21 March 2021"; anything else is returned as given.
export function formatDay(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m || +m[2] < 1 || +m[2] > 12) return iso;
  return (+m[3]) + ' ' + MONTHS[+m[2] - 1] + ' ' + m[1];
}

// Class breaks for colouring: the upper bound of each class, ascending,
// from the non-null values, so that each class holds about the same
// number of wards. Each bound is a value from the data and the last is
// the largest, so no class is empty; tied values give fewer, distinct
// bounds rather than empty classes. No values give no breaks.
export function quantileBreaks(values, classes) {
  const sorted = values.filter(v => v !== null && v !== undefined).sort((a, b) => a - b);
  const breaks = [];
  if (!sorted.length || classes < 1) return breaks;
  for (let i = 1; i <= classes; i++) {
    const bound = sorted[Math.ceil(i * sorted.length / classes) - 1];
    if (!breaks.length || bound > breaks[breaks.length - 1]) breaks.push(bound);
  }
  return breaks;
}

// The class of a value: the index of the first bound it does not exceed,
// the last class above the last bound; null for a null value, or no breaks.
export function classOf(breaks, value) {
  if (value === null || value === undefined || !breaks.length) return null;
  for (let i = 0; i < breaks.length; i++) {
    if (value <= breaks[i]) return i;
  }
  return breaks.length - 1;
}

// The smallest and largest value in each class, for the legend.
export function classRanges(values, breaks) {
  const ranges = breaks.map(() => ({ min: null, max: null }));
  values.forEach(function (v) {
    const c = classOf(breaks, v);
    if (c === null) return;
    const r = ranges[c];
    if (r.min === null || v < r.min) r.min = v;
    if (r.max === null || v > r.max) r.max = v;
  });
  return ranges;
}

// Which of size colours class i of count classes takes: all of them for
// count === size, spread from lightest to darkest for fewer, the middle
// one for a single class.
export function scaleIndex(i, count, size) {
  if (count <= 1) return Math.floor((size - 1) / 2);
  return Math.round(i * (size - 1) / (count - 1));
}
