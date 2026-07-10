/**
 * pwa-install.js — Service worker registration + Install button.
 * Include on every page with:
 *   <script src="pwa-install.js" defer></script>
 * and add this markup anywhere in the body (styled to match each page's
 * own dark theme — see the CSS block at the bottom of this file for a
 * drop-in default):
 *   <button id="pwaInstallBtn" class="pwa-install-btn" hidden>
 *     ⬇ Install App
 *   </button>
 */

(function () {
  'use strict';

  /* ---------------- Register the service worker ---------------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js')
        .then(reg => {
          // If a new service worker takes over (after a deploy), reload once
          // so the visitor gets the latest shell instead of a stale cache.
          reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing;
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'activated' && navigator.serviceWorker.controller) {
                window.location.reload();
              }
            });
          });
        })
        .catch(err => console.warn('Service worker registration failed:', err));
    });
  }

  /* ---------------- Standalone detection ---------------- */
  function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches
      || window.navigator.standalone === true; // iOS Safari
  }

  /* ---------------- beforeinstallprompt + Install button ---------------- */
  let deferredPrompt = null;

  function getInstallBtn() { return document.getElementById('pwaInstallBtn'); }

  function showInstallButton() {
    const btn = getInstallBtn();
    if (btn && !isStandalone()) btn.hidden = false;
  }

  function hideInstallButton() {
    const btn = getInstallBtn();
    if (btn) btn.hidden = true;
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); // stop the browser's default mini-infobar
    deferredPrompt = event;
    showInstallButton();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    hideInstallButton();
    console.log('Pro Auction installed as an app.');
  });

  document.addEventListener('DOMContentLoaded', () => {
    const btn = getInstallBtn();
    if (!btn) return;

    if (isStandalone()) {
      hideInstallButton();
      return;
    }

    btn.addEventListener('click', async () => {
      if (!deferredPrompt) {
        // No native prompt available (already dismissed once, unsupported
        // browser, or iOS Safari which has no beforeinstallprompt at all).
        alert('To install: open your browser menu and choose "Add to Home Screen" or "Install App".');
        return;
      }
      btn.disabled = true;
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      deferredPrompt = null;
      btn.disabled = false;
      if (outcome === 'accepted') hideInstallButton();
    });
  });
})();

/* ---------------------------------------------------------------
 * Optional drop-in CSS for the install button — paste into any page's
 * <style> block. Matches the dark theme used across the app.
 *
 * .pwa-install-btn {
 *   display: inline-flex; align-items: center; gap: 6px;
 *   padding: 8px 16px; border-radius: 9px; border: 1px solid #252d3d;
 *   background: #161923; color: #e8edf5; font-size: 13px; font-weight: 700;
 *   font-family: 'Inter', system-ui, sans-serif; cursor: pointer;
 * }
 * .pwa-install-btn:hover { background: #1d2330; border-color: #2e3a50; }
 * .pwa-install-btn[hidden] { display: none; }
 * ------------------------------------------------------------- */
