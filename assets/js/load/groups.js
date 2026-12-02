// Loads data/groups.json: named groups of wards, each pinned to the time
// layer it was defined against. Relative URLs resolve against the page,
// so this works the same from any module folder.
export async function loadGroups() {
  const r = await fetch('data/groups.json');
  if (!r.ok) throw new Error('Could not load data/groups.json (' + r.status + ')');
  return r.json();
}
