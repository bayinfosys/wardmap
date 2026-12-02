// Maps a result object onto the <template>s in index.html. Values only
// ever go in through textContent: place names come from outside services.

function fill(root, selector, text) {
  root.querySelector(selector).textContent = text;
}

export function formatDistance(metres) {
  if (!isFinite(metres)) return 'unknown';
  if (metres < 1000) return Math.round(metres) + ' m';
  return (metres / 1000).toFixed(1) + ' km';
}

const LOCATED_FROM = {
  postcode: 'Postcode centre',
  address: 'Address search',
  click: 'Map click',
  drag: 'Pin placed by hand'
};

// r: { inside, groupName, wardName, authorityName, source, label,
//      distanceM, notes: [string] }
export function renderResult(el, r) {
  const node = document.getElementById('tpl-result').content.cloneNode(true);
  node.querySelector('.result').classList.add(r.inside ? 'result--inside' : 'result--outside');
  fill(node, '.result__verdict', (r.inside ? 'Inside ' : 'Outside ') + r.groupName);
  fill(node, '.result__ward', r.wardName || 'Not in a Welsh ward');
  fill(node, '.result__authority', r.authorityName || '-');
  fill(node, '.result__located', LOCATED_FROM[r.source] + (r.label ? ': ' + r.label : ''));
  fill(node, '.result__distance', formatDistance(r.distanceM));

  const list = node.querySelector('.result__notes');
  r.notes.forEach(function (text) {
    const li = document.createElement('li');
    li.textContent = text;
    list.appendChild(li);
  });
  if (!r.notes.length) list.remove();
  el.replaceChildren(node);
}

// kind: 'info' | 'busy' | 'error'
export function renderMessage(el, text, kind) {
  const node = document.getElementById('tpl-message').content.cloneNode(true);
  node.querySelector('.result').classList.add('result--' + kind);
  fill(node, '.result__text', text);
  el.replaceChildren(node);
}

export function renderVintages(select, row, vintages, current) {
  select.replaceChildren();
  vintages.forEach(function (v) {
    const opt = document.createElement('option');
    opt.value = v.id;
    opt.textContent = v.label;
    opt.selected = v.id === current;
    select.appendChild(opt);
  });
  // The time-travel control only appears once there is somewhere to go.
  row.hidden = vintages.length < 2;
}
