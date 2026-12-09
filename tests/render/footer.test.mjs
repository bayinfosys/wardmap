// Tests for the parts of site/assets/js/render/footer.js that need no
// DOM: the footer's one link list. renderFooter itself needs a document
// (backlog: Browser tests).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FOOTER_LINKS, OWNER } from '../../site/assets/js/render/footer.js';

test('render/footer.js imports without a DOM', () => {
  assert.equal(typeof globalThis.document, 'undefined');
});

test('FOOTER_LINKS: About, Data, Privacy, then the company site', () => {
  assert.deepEqual(FOOTER_LINKS.map(l => l.text), ['About', 'Data', 'Privacy', 'www.bayis.co.uk']);
  assert.equal(OWNER, 'Bay Information Systems');
});

test('FOOTER_LINKS: every page a link names exists under site/', () => {
  for (const link of FOOTER_LINKS.filter(l => !/^https:/.test(l.href))) {
    assert.ok(fs.existsSync(path.join('site', link.href)), link.href + ' is missing');
  }
});

test('FOOTER_LINKS: every page under site/ ends with the footer element', () => {
  const pages = fs.readdirSync('site').filter(f => f.endsWith('.html'));
  assert.ok(pages.includes('index.html'));
  for (const page of pages) {
    const html = fs.readFileSync(path.join('site', page), 'utf8');
    assert.match(html, /<footer id="siteFooter" class="site-footer"><\/footer>/, page);
  }
});
