// Loads version.json from the site root, once. The pages workflow writes
// it at deploy time; under make serve there is none. Never rejects: a
// missing file, a failed request or a file that does not parse all
// resolve null, and core/version.js turns null into "latest".
let pending = null;

export function loadVersion() {
  if (!pending) {
    pending = fetch('version.json')
      .then(r => (r.ok ? r.json() : null))
      .catch(() => null);
  }
  return pending;
}
