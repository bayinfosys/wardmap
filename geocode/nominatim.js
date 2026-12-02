// OpenStreetMap Nominatim: free, no key. Its usage policy allows at most
// one request per second and no autocomplete, so it is only called when
// the form is submitted. House numbers are patchy in Wales; the pin can
// always be dragged to the right spot.
const ENDPOINT = 'https://nominatim.openstreetmap.org/search';
const WALES_VIEWBOX = '-5.7,53.5,-2.6,51.3'; // prefer, not restrict to, Wales

export async function searchAddress(text) {
  const params = new URLSearchParams({
    q: text.trim(),
    format: 'jsonv2',
    countrycodes: 'gb',
    viewbox: WALES_VIEWBOX,
    limit: '1'
  });
  const r = await fetch(ENDPOINT + '?' + params.toString(), { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error('The address service is not responding (' + r.status + ').');
  const hits = await r.json();
  if (!hits.length) throw new Error('No match for that address. Try the postcode, or click the map.');
  return {
    lat: Number(hits[0].lat),
    lng: Number(hits[0].lon),
    label: hits[0].display_name,
    source: 'address',
    serviceWardCode: null
  };
}
