// One entry point for turning typed text into a location.
import { looksLikePostcode, lookupPostcode } from './postcodes.js';
import { searchAddress } from './nominatim.js';

export function locate(text) {
  if (!text || !text.trim()) return Promise.reject(new Error('Enter a postcode or an address.'));
  return looksLikePostcode(text) ? lookupPostcode(text) : searchAddress(text);
}
