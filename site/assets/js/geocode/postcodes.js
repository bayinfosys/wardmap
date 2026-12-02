// postcodes.io: free, no key, CORS-enabled. Returns the postcode's
// centroid, which may not be the house - hence the draggable pin.
const POSTCODE_RE = /^[A-Z]{1,2}[0-9][A-Z0-9]? ?[0-9][A-Z]{2}$/;

export function normalisePostcode(text) {
  return text.trim().toUpperCase().replace(/\s+/g, ' ');
}

export function looksLikePostcode(text) {
  return POSTCODE_RE.test(normalisePostcode(text));
}

export async function lookupPostcode(text) {
  const pc = normalisePostcode(text);
  const r = await fetch('https://api.postcodes.io/postcodes/' + encodeURIComponent(pc));
  if (r.status === 404) throw new Error('Postcode ' + pc + ' was not found.');
  if (!r.ok) throw new Error('The postcode service is not responding (' + r.status + ').');
  const result = (await r.json()).result;
  if (result.latitude === null || result.longitude === null) {
    throw new Error('Postcode ' + pc + ' has no location on record. Try the address, or click the map.');
  }
  return {
    lat: result.latitude,
    lng: result.longitude,
    label: result.postcode,
    source: 'postcode',
    // Kept as a cross-check: if postcodes.io puts the postcode in a
    // different ward, the postcode probably straddles a boundary.
    serviceWardCode: result.codes ? result.codes.admin_ward : null
  };
}
