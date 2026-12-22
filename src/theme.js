// SPDX-License-Identifier: MIT
// The Theme button. It runs before the page is drawn, so a chosen theme never flashes.
(() => {
  const root = document.documentElement, key = 'riscv-assembly:theme';
  try { const saved = localStorage.getItem(key); if (saved === 'dark' || saved === 'light') root.dataset.theme = saved; } catch { /* Follow the device. */ }
  const dark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('[data-theme-button]');
    const show = () => button.setAttribute('aria-label', `Theme: change to ${dark() ? 'light' : 'dark'}`);
    button.hidden = false;
    show();
    button.addEventListener('click', () => {
      root.dataset.theme = dark() ? 'light' : 'dark';
      try { localStorage.setItem(key, root.dataset.theme); } catch { /* Kept for this page only. */ }
      show();
    });
  });
})();
