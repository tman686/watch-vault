// Opens the page. Its code is locked in app.bin, and the key is only in the owner's private link.
addEventListener('beforeinstallprompt', e => { e.preventDefault(); self.__install = e; dispatchEvent(new Event('installready')); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* works without it, online */ });
(async () => {
  const note = document.getElementById('note');
  const link = (location.hash.match(/^#([\w-]{43})$/) || [])[1];
  let key = link;
  try {
    if (link) {
      localStorage.setItem('link', link);
      history.replaceState(null, '', location.pathname);   // keeps the key out of the address bar
    } else key = localStorage.getItem('link');
  } catch { /* works for this visit only */ }
  addEventListener('hashchange', () => location.reload());
  if (!key) { note.textContent = 'This page is private. Open it with its private link.'; return; }
  self.__own = location.origin + location.pathname + '#' + key;
  if (!self.isSecureContext || !self.crypto.subtle) {        // shown inside a page that isn't secure, so the browser holds back its locks
    const a = document.createElement('a');
    a.href = self.__own; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open Watch vault';
    note.replaceChildren("Your browser won't run this inside another page here. ", a, ' in its own window.');
    return;
  }
  let locked;
  try {
    const r = await fetch('app.bin', { cache: 'no-cache' });
    if (!r.ok) throw 0;
    locked = new Uint8Array(await r.arrayBuffer());
  } catch { note.textContent = "The app couldn't load. Check your internet connection, then reload."; return; }
  let app;
  try {
    const raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const k = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    app = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: locked.subarray(0, 12) }, k, locked.subarray(12))));
  } catch {
    try { localStorage.removeItem('link'); } catch { /* nothing to remove */ }
    note.textContent = "That private link isn't right. Open the page again with the full link.";
    return;
  }
  const look = new CSSStyleSheet();
  look.replaceSync(app.css);
  document.adoptedStyleSheets = [look];
  document.body.innerHTML = app.html;
  await import(URL.createObjectURL(new Blob([app.js], { type: 'text/javascript' })));
})();
