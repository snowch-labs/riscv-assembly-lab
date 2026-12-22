// SPDX-License-Identifier: MIT
// What every page has: the Theme button, and the Source and licences line, which a link to it opens.
// It runs before the page is drawn, so a chosen theme never flashes.
(() => {
  const root = document.documentElement, key = 'riscv-assembly:theme';
  try { const saved = localStorage.getItem(key); if (saved === 'dark' || saved === 'light') root.dataset.theme = saved; } catch { /* Follow the device. */ }
  const dark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('[data-theme-button]');
    const show = () => button.setAttribute('aria-label', `Switch to ${dark() ? 'light' : 'dark'} theme`);
    button.hidden = false;
    show();
    button.addEventListener('click', () => {
      root.dataset.theme = dark() ? 'light' : 'dark';
      try { localStorage.setItem(key, root.dataset.theme); } catch { /* Kept for this page only. */ }
      show();
    });
    const sources = document.querySelector('.source-details');
    const reveal = () => {
      sources.open = true;
      sources.scrollIntoView({block: 'start'});
      document.getElementById('source-and-licences').focus({preventScroll: true});
    };
    for (const link of document.querySelectorAll('a[href="#source-and-licences"]')) link.addEventListener('click', event => {
      // The address stays: in a lesson it names the step.
      event.preventDefault();
      reveal();
    });
    if (location.hash === '#source-and-licences') reveal();
    // On paper it is open.
    let closed = false;
    addEventListener('beforeprint', () => { closed = !sources.open; sources.open = true; });
    addEventListener('afterprint', () => { if (closed) sources.open = false; });
  });
})();
