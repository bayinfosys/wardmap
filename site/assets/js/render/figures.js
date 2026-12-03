// Fills the tpl-figures template in index.html: a ward's figures from
// each dataset, with its source line. Text only ever goes in through
// textContent.
import { wardValues, formatValue, formatDay } from '../core/datasets.js';

// datasets: loaded dataset files; code: the ward, or null to clear.
export function renderFigures(el, datasets, code) {
  if (!code) {
    el.replaceChildren();
    return;
  }
  el.replaceChildren(...datasets.map(function (dataset) {
    const node = document.getElementById('tpl-figures').content.cloneNode(true);
    node.querySelector('.figures__title').textContent = dataset.title;
    const list = node.querySelector('.figures__list');
    wardValues(dataset, code).forEach(function (v) {
      const dt = document.createElement('dt');
      dt.textContent = v.label;
      const dd = document.createElement('dd');
      dd.textContent = formatValue(v.value, v.unit);
      if (v.value === null) dd.classList.add('figures__none');
      list.append(dt, dd);
    });
    node.querySelector('.figures__source').textContent = dataset.source + '. ' + dataset.licence +
      '. Census day ' + formatDay(dataset.census_day) + '.';
    return node;
  }));
}
