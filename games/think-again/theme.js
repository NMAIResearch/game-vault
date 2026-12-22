// Sets the day or night colours before the page is drawn. A saved choice wins; otherwise the system setting is followed.
(function () {
  'use strict';
  const root = document.documentElement;
  const dark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  // The choice as the browser holds it. Unavailable or unreadable storage leaves the system setting in charge.
  const kept = () => {
    try { const raw = JSON.parse(localStorage.getItem('think-again:preferences:v1')); return raw && ['day', 'night'].includes(raw.theme) ? raw.theme : 'system'; }
    catch { return 'system'; }
  };
  let choice = kept();
  const current = () => choice === 'system' ? (dark && dark.matches ? 'night' : 'day') : choice;
  const apply = () => { root.dataset.theme = current(); };
  apply();
  window.ThinkAgainTheme = {
    choice: () => choice,
    kept,
    current,
    set(to) { choice = to; apply(); },
    toggle() { choice = current() === 'day' ? 'night' : 'day'; apply(); },
    follow(listener) {
      if (dark && dark.addEventListener) dark.addEventListener('change', () => { if (choice === 'system') { apply(); listener(); } });
    }
  };
})();
