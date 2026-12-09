// Maps a lookup's result onto the <template>s in index.html: the ward card
// (tpl-ward), the same with or without a group, and the verdict card
// (tpl-verdict), only when a group is selected. Values only ever go in
// through textContent: place names come from outside services.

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

// The verdict line: "Inside <group>" or "Outside <group>", or null when
// no group is chosen, so there is nothing to be inside. Pure.
export function verdictText(inside, groupName) {
  if (!groupName) return null;
  return (inside ? 'Inside ' : 'Outside ') + groupName;
}

function fillNotes(node, notes) {
  const list = node.querySelector('.result__notes');
  notes.forEach(function (text) {
    const li = document.createElement('li');
    li.textContent = text;
    list.appendChild(li);
  });
  if (!notes.length) list.remove();
}

// w: { wardName, authorityName, source, label, notes: [string] }: the
// ward and how it was found, with the notes about the lookup. onClear is
// called when the card's clear button is pressed.
export function renderWard(el, w, onClear) {
  const node = document.getElementById('tpl-ward').content.cloneNode(true);
  node.querySelector('.result__clear').addEventListener('click', onClear);
  fill(node, '.result__ward', w.wardName || 'Not in a Welsh ward');
  fill(node, '.result__authority', w.authorityName || '-');
  fill(node, '.result__located', LOCATED_FROM[w.source] + (w.label ? ': ' + w.label : ''));
  fillNotes(node, w.notes);
  el.replaceChildren(node);
}

// v: { inside, groupName, distanceM, notes: [string] }, or null to empty
// el when no group is selected, so there is nothing to be inside.
export function renderVerdict(el, v) {
  const verdict = v ? verdictText(v.inside, v.groupName) : null;
  if (verdict === null) {
    el.replaceChildren();
    return;
  }
  const node = document.getElementById('tpl-verdict').content.cloneNode(true);
  node.querySelector('.result').classList.add(v.inside ? 'result--inside' : 'result--outside');
  fill(node, '.result__verdict', verdict);
  fill(node, '.result__distance', formatDistance(v.distanceM));
  fillNotes(node, v.notes);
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
