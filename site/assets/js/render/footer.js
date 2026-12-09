// The footer every page ends with: the site's links, the copyright and
// the deployed version. The links and their wording live here and only
// here; each page holds an empty <footer id="siteFooter">.
//
// All text goes in through textContent. Hrefs come only from FOOTER_LINKS
// and from core/version.js, which builds a commit link from a checked
// hash or none at all.

export const FOOTER_LINKS = Object.freeze([
  { text: 'About', href: 'about.html' },
  { text: 'Data', href: 'data.html' },
  { text: 'Privacy', href: 'privacy.html' },
  { text: 'www.bayis.co.uk', href: 'https://www.bayis.co.uk/' }
]);

export const OWNER = 'Bay Information Systems';

// info is versionInfo's result. The year is the deployed commit's, or
// this year by the browser's clock when there is no version file.
export function renderFooter(el, info, now = new Date()) {
  const year = info.year || now.getFullYear();

  const links = document.createElement('nav');
  links.className = 'site-footer__links';
  links.setAttribute('aria-label', 'Site');
  for (const link of FOOTER_LINKS) {
    const a = document.createElement('a');
    a.href = link.href;
    a.textContent = link.text;
    links.append(a);
  }

  const copyright = document.createElement('span');
  copyright.className = 'site-footer__copyright';
  copyright.textContent = '(c) ' + year + ' ' + OWNER;

  const version = document.createElement(info.href ? 'a' : 'span');
  version.className = 'site-footer__version';
  version.textContent = info.label;
  version.title = 'Deployed version';
  if (info.href) version.href = info.href;

  el.replaceChildren(links, copyright, version);
}
