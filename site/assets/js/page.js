// Entry module for document pages (about.html, data.html, privacy.html):
// UI wiring only. Analytics are set up by analytics.js on import.
import './analytics.js';
import { loadVersion } from './load/version.js';
import { versionInfo } from './core/version.js';
import { renderFooter } from './render/footer.js';

const footer = document.getElementById('siteFooter');
if (footer) loadVersion().then(file => renderFooter(footer, versionInfo(file)));
