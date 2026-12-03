// The "Colour wards by" select and the legend (tpl-legend in index.html).
// Text only ever goes in through textContent; colours come from
// style.css, through render/map.js.
import { formatValue } from '../core/datasets.js';

// One option per measure of each dataset, after None, grouped by dataset.
// An option's value is "<dataset index>:<measure id>". The row stays
// hidden when there is nothing to colour by.
export function renderColourOptions(select, row, datasets) {
  const none = document.createElement('option');
  none.value = '';
  none.textContent = 'None';
  select.replaceChildren(none);
  datasets.forEach(function (dataset, i) {
    const group = document.createElement('optgroup');
    group.label = dataset.title;
    dataset.measures.forEach(function (m) {
      const opt = document.createElement('option');
      opt.value = i + ':' + m.id;
      opt.textContent = m.label;
      group.appendChild(opt);
    });
    select.appendChild(group);
  });
  row.hidden = datasets.length === 0;
}

function item(text, colour) {
  const li = document.createElement('li');
  const swatch = document.createElement('span');
  swatch.className = 'legend__swatch';
  if (colour) swatch.style.backgroundColor = colour;
  else swatch.classList.add('legend__swatch--none');
  const label = document.createElement('span');
  label.textContent = text;
  li.append(swatch, label);
  return li;
}

// legend: null to clear, or { label, unit, source, wards,
//   classes: [{ colour, min, max }] }
export function renderLegend(el, legend) {
  if (!legend) {
    el.replaceChildren();
    return;
  }
  const node = document.getElementById('tpl-legend').content.cloneNode(true);
  node.querySelector('.legend__title').textContent = legend.label + (legend.unit ? ' (' + legend.unit + ')' : '');
  const list = node.querySelector('.legend__classes');
  legend.classes.forEach(function (c) {
    const text = c.min === c.max ? formatValue(c.min, '') : formatValue(c.min, '') + ' to ' + formatValue(c.max, '');
    list.appendChild(item(text, c.colour));
  });
  list.appendChild(item('no value', null));
  node.querySelector('.legend__note').textContent = 'Classes hold about the same number of wards, across all ' +
    formatValue(legend.wards, '') + ' wards in Wales.';
  node.querySelector('.legend__source').textContent = legend.source;
  el.replaceChildren(node);
}
