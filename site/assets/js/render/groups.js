// The group drop-down: "All of Wales" (an empty value), then one option
// per group in the index's order, its value the id and its text the name.
// Names go in through textContent: they are free text from group files.
export function renderGroupOptions(select, groups) {
  const all = document.createElement('option');
  all.value = '';
  all.textContent = 'All of Wales';
  select.replaceChildren(all);
  groups.forEach(function (g) {
    const opt = document.createElement('option');
    opt.value = g.id;
    opt.textContent = g.name;
    select.appendChild(opt);
  });
}

// The selected group's organisation and ward count, from its index entry;
// entry null (all of Wales) empties el.
export function renderGroupDetails(el, entry) {
  if (!entry) {
    el.replaceChildren();
    return;
  }
  const organisation = document.createElement('div');
  organisation.textContent = entry.organisation;
  const wards = document.createElement('div');
  wards.textContent = entry.wards + (entry.wards === 1 ? ' ward' : ' wards');
  el.replaceChildren(organisation, wards);
}
