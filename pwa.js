// Registers the service worker and wires up the install button, if the page has one.
(() => {
  const status = document.getElementById('offline-status');
  const setStatus = (text) => { if (status) status.textContent = text; };

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => setStatus(''));
    navigator.serviceWorker.ready.then(() => setStatus('✓ Ready to play offline'));
  }

  const btn = document.getElementById('install-btn');
  const hint = document.getElementById('install-hint');
  if (!btn) return;

  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (standalone) return;

  let deferred = null;
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    btn.hidden = false;
  });
  btn.addEventListener('click', async () => {
    if (!deferred) return;
    deferred.prompt();
    await deferred.userChoice;
    deferred = null;
    btn.hidden = true;
  });
  addEventListener('appinstalled', () => { btn.hidden = true; if (hint) hint.hidden = true; });

  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (ios && hint) hint.hidden = false;
})();
