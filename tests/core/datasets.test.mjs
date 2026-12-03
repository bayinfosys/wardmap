// Tests for site/assets/js/core/datasets.js, on a hand-made dataset of
// three wards and two measures, in the layout export.py writes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { entriesFor, wardValues, formatValue, formatDay, quantileBreaks, classOf, classRanges, scaleIndex }
  from '../../site/assets/js/core/datasets.js';

const DATASET = {
  id: 'population',
  title: 'Usual residents',
  measures: [
    { id: 'residents', label: 'Usual residents', unit: 'people', aggregation: 'sum' },
    { id: 'in_communal', label: 'Living in communal establishments', unit: 'people', aggregation: 'sum' }
  ],
  codes: ['W05000001', 'W05000002', 'W05000003'],
  values: { residents: [1234567, 950, null], in_communal: [12, 0, null] }
};

test('wardValues: each measure in order, with label, unit and value', () => {
  assert.deepEqual(wardValues(DATASET, 'W05000001'), [
    { id: 'residents', label: 'Usual residents', unit: 'people', value: 1234567 },
    { id: 'in_communal', label: 'Living in communal establishments', unit: 'people', value: 12 }
  ]);
});

test('wardValues: zero stays zero; a null stays null', () => {
  assert.deepEqual(wardValues(DATASET, 'W05000002').map(v => v.value), [950, 0]);
  assert.deepEqual(wardValues(DATASET, 'W05000003').map(v => v.value), [null, null]);
});

test('wardValues: a ward not in the dataset has null values', () => {
  for (const code of ['W05000000', 'W05000004', 'W05000002 ', '']) {
    assert.deepEqual(wardValues(DATASET, code).map(v => v.value), [null, null], code);
  }
});

test('formatValue: thousands separators and the unit', () => {
  assert.equal(formatValue(1234567, 'people'), '1,234,567 people');
  assert.equal(formatValue(950, 'people'), '950 people');
  assert.equal(formatValue(1000, ''), '1,000');
  assert.equal(formatValue(-12345.5, 'pounds'), '-12,345.5 pounds');
});

test('formatValue: zero is a value; null and undefined are "no value"', () => {
  assert.equal(formatValue(0, 'people'), '0 people');
  assert.equal(formatValue(null, 'people'), 'no value');
  assert.equal(formatValue(undefined, 'people'), 'no value');
});

test('formatDay: an ISO date in words; anything else as given', () => {
  assert.equal(formatDay('2021-03-21'), '21 March 2021');
  assert.equal(formatDay('2011-03-27'), '27 March 2011');
  assert.equal(formatDay('March 2021'), 'March 2021');
  assert.equal(formatDay('2021-13-01'), '2021-13-01');
});

test('entriesFor: only datasets on the given ward vintage', () => {
  const manifest = { datasets: [
    { id: 'population', census: '2021', vintage: '2022-05', file: 'population/2021/2022-05.json' },
    { id: 'population', census: '2011', vintage: '2011-12', file: 'population/2011/2011-12.json' }
  ] };
  assert.deepEqual(entriesFor(manifest, '2022-05').map(e => e.file), ['population/2021/2022-05.json']);
  assert.deepEqual(entriesFor(manifest, '2017-05'), []);
});

// Ten values, 1 to 10, out of order, with nulls among them.
const TEN = [7, null, 3, 10, 1, 5, null, 9, 2, 8, 4, 6];

test('quantileBreaks: five classes of two over ten values, nulls left out', () => {
  assert.deepEqual(quantileBreaks(TEN, 5), [2, 4, 6, 8, 10]);
});

test('quantileBreaks: uneven counts put the larger classes last', () => {
  assert.deepEqual(quantileBreaks([1, 2, 3, 4, 5, 6, 7], 5), [2, 3, 5, 6, 7]);
  assert.deepEqual(quantileBreaks([1, 2, 3], 5), [1, 2, 3]);
});

test('quantileBreaks: ties give fewer distinct breaks, ascending, never empty classes', () => {
  const zeros = [0, 0, 0, 0, 0, 0, 1, 2, 30, 400];
  const breaks = quantileBreaks(zeros, 5);
  assert.deepEqual(breaks, [0, 2, 400]);
  assert.deepEqual(classRanges(zeros, breaks).map(r => [r.min, r.max]), [[0, 0], [1, 2], [30, 400]]);
  assert.deepEqual(quantileBreaks([5, 5, 5, null], 5), [5]);
});

test('quantileBreaks: no values, or only nulls, give no breaks', () => {
  assert.deepEqual(quantileBreaks([], 5), []);
  assert.deepEqual(quantileBreaks([null, null], 5), []);
});

test('quantileBreaks: does not reorder the values it is given', () => {
  const values = [3, 1, 2];
  quantileBreaks(values, 2);
  assert.deepEqual(values, [3, 1, 2]);
});

test('classOf: the first bound a value does not exceed; null for null', () => {
  const breaks = [2, 4, 6, 8, 10];
  assert.deepEqual([1, 2, 3, 4, 5, 9, 10].map(v => classOf(breaks, v)), [0, 0, 1, 1, 2, 4, 4]);
  assert.equal(classOf(breaks, 0), 0);
  assert.equal(classOf(breaks, 11), 4, 'above the last bound is the last class');
  assert.equal(classOf(breaks, null), null);
  assert.equal(classOf(breaks, undefined), null);
  assert.equal(classOf([], 3), null);
});

test('classRanges: the smallest and largest value in each class', () => {
  const breaks = quantileBreaks(TEN, 5);
  assert.deepEqual(classRanges(TEN, breaks), [
    { min: 1, max: 2 }, { min: 3, max: 4 }, { min: 5, max: 6 }, { min: 7, max: 8 }, { min: 9, max: 10 }
  ]);
});

test('scaleIndex: five classes take all five colours; fewer spread out; one takes the middle', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(i => scaleIndex(i, 5, 5)), [0, 1, 2, 3, 4]);
  assert.deepEqual([0, 1, 2, 3].map(i => scaleIndex(i, 4, 5)), [0, 1, 3, 4]);
  assert.deepEqual([0, 1].map(i => scaleIndex(i, 2, 5)), [0, 4]);
  assert.equal(scaleIndex(0, 1, 5), 2);
});
