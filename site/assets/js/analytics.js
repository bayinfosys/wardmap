// clientlog, set up once for every page. Loaded after clientlog.js and
// before each page's own module. Records nothing when the browser sends
// Do Not Track or Global Privacy Control. Keeps no browser storage of
// its own; clientlog itself keeps only a per-tab session id.
//
// Only the kind of lookup and its outcome are ever sent - never a
// postcode, address or coordinate (workplans/PRINCIPLES.md).
import { shouldRecord } from './core/analytics.js';

const ENDPOINT = 'https://api.clientlog.bayis.co.uk/v1/event';
const PROJECT = 'bayis/wardmap';

function signals() {
  const nav = window.navigator || {};
  return {
    doNotTrack: nav.doNotTrack === '1' || window.doNotTrack === '1',
    globalPrivacyControl: nav.globalPrivacyControl === true
  };
}

function createLogger() {
  if (!window.clientlog || !shouldRecord(signals())) return null;
  try {
    return window.clientlog.createLogger({
      endpoint: ENDPOINT,
      project: PROJECT,
      respectDoNotTrack: true
    });
  } catch (e) {
    return null;  // analytics never break the page
  }
}

const logger = createLogger();

// Sends one event. Never throws; does nothing without a logger.
export function logEvent(name, data) {
  if (!logger) return;
  try { (logger.event || logger.log).call(logger, name, data); } catch (e) { /* never break the page */ }
}
