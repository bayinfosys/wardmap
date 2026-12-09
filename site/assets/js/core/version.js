// The deployed version, for the footer, from site/version.json as the
// pages workflow writes it: { describe, commit, date }. Pure: the caller
// fetches the file (load/version.js).
//
// Anything missing or malformed gives "latest" with no link, so a page
// served without the file (make serve) or with a bad one still shows a
// footer. A link is only ever built from a full 40-character lower-case
// hex commit hash, so the file can never steer it elsewhere.

export const REPOSITORY = 'https://github.com/bayinfosys/wardmap';
export const LATEST = Object.freeze({ label: 'latest', href: null, year: null });

const COMMIT = /^[0-9a-f]{40}$/;
const ISO_DATE = /^(\d{4})-\d{2}-\d{2}T/;

export function versionInfo(file) {
  if (!file || typeof file !== 'object') return LATEST;
  const { describe, commit, date } = file;
  if (typeof describe !== 'string' || !describe.trim()) return LATEST;
  if (typeof commit !== 'string' || !COMMIT.test(commit)) return LATEST;
  const m = typeof date === 'string' ? ISO_DATE.exec(date) : null;
  if (!m) return LATEST;
  return { label: describe.trim(), href: REPOSITORY + '/commit/' + commit, year: Number(m[1]) };
}
