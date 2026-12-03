# Show a ward's figures when it is looked up or clicked

After a lookup, a map click or a dragged pin, the panel shows the
ward's figures from every dataset in the datasets manifest, with each
dataset's source, licence and census day.

Effects:

- site/assets/js/load/datasets.js: `loadDatasetManifest()` and
  `loadDataset(entry)`, fetched from assets/data/datasets/, cached as
  load/boundaries.js does, a failed request not cached
- site/assets/js/core/datasets.js, pure: `wardValues(dataset, code)`
  returns each measure's label, unit and value (null when the ward has
  none or is not in the dataset); `formatValue(value, unit)` with
  thousands separators, "no value" for null
- index.html: a `tpl-figures` template (a heading, a list of label and
  value, a source line) and a `#figures` container under the result
- render/figures.js fills it through textContent only; main.js loads
  the datasets at start-up and renders the found ward's figures after
  every check; with no ward, the figures are cleared
- tests: core/datasets.js on a hand-made dataset (a value, a null, a
  ward not listed, formatting); load/datasets.js with fetch stubbed
- README.md: How it works gains the figures step; Attribution lists
  ONS Census 2021 under the Open Government Licence

Depends: 0003
Change: feat
Audience: users
