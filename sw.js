// Lets the app open with no internet, and shows messages from the owner's helpers.
const FILES = ['./', 'start.js', 'start.css', 'app.bin', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
addEventListener('install', e => e.waitUntil(caches.open('app').then(c => c.addAll(FILES)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const name = url.origin + url.pathname.replace(/index\.html$/, '');
  const kept = () => caches.open('app').then(c => c.match(name));
  const fresh = fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open('app').then(c => c.put(name, copy))); }
    return r;
  });
  // The newest version wins. A slow or missing connection falls back to the kept one.
  e.respondWith(Promise.race([fresh.catch(kept), new Promise(r => setTimeout(r, 5000)).then(kept).then(r => r || fresh)]).then(r => r || fresh));
});
addEventListener('push', e => {
  let m = {};
  try { m = e.data.json(); } catch { /* an empty message still shows something */ }
  e.waitUntil(registration.showNotification(m.title || 'Watch vault', { body: m.body || 'A helper has something for you.', icon: 'icon-192.png', tag: 'note-' + (m.id || 0) }));
});
addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(all => all.length ? all[0].focus() : clients.openWindow('./')));
});
