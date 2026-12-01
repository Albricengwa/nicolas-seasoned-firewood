/* Nicola’s Seasoned Firewood for Sale — frontend scripts */

(() => {
  'use strict';

  // --- Mobile navigation toggle ---
  const navToggle = document.querySelector('.nav-toggle');
  const siteNav = document.querySelector('.site-nav');
  if (navToggle && siteNav) {
    navToggle.addEventListener('click', () => {
      const open = siteNav.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
    // Close menu when clicking a link
    siteNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        siteNav.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // --- Footer year ---
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // --- Sold-out styling on product cards (belt and suspenders for server-rendered badges) ---
  document.querySelectorAll('.product-card[data-status="sold_out"]').forEach((card) => {
    const orderBtn = card.querySelector('.btn-messenger');
    if (orderBtn) {
      orderBtn.disabled = true;
      orderBtn.textContent = 'Sold Out';
      orderBtn.classList.remove('btn-messenger');
      orderBtn.classList.add('btn-outline');
    }
  });

  // --- Messenger links: ensure they open in a new tab (no-op for server-rendered target=_blank, kept for safety) ---
  document.querySelectorAll('a[href*="facebook.com"], a[href*="m.me"]').forEach((link) => {
    if (!link.target) link.setAttribute('target', '_blank');
    if (!link.rel) link.setAttribute('rel', 'noopener');
  });

})();
