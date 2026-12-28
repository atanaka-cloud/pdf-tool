// アプリ本体を端末に置き、電波がなくても開けるようにする。版(VERSION)は build.mjs が入れる
const CACHE = 'pdftool-app-63c69ea794e1', FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('pdftool-app-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
async function share(req) {
  await caches.delete('pdftool-share');
  const c = await caches.open('pdftool-share'), files = (await req.formData()).getAll('files');
  for (const [i, f] of files.entries()) await c.put('share-' + String(i).padStart(3, '0'), new Response(f, { headers: { 'content-type': f.type || 'application/octet-stream', 'x-name': encodeURIComponent(f.name) } }));
  return Response.redirect('./?share', 303);
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (!u.href.startsWith(self.registration.scope)) return;
  if (e.request.method === 'POST' && u.pathname.endsWith('/share')) return e.respondWith(share(e.request));
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(async c => await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }) || fetch(e.request)));
});
