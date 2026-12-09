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
