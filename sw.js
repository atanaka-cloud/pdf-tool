// アプリ本体を端末に置き、電波がなくても開けるようにする。版(VERSION)は build.mjs が入れる
const CACHE = 'pdftool-app-355ea7b325df', PAGE = '67db8e12553f3558bf98238c2ef36411be2f5fcec07505bfea5c7a0bd06f7397', FILES = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
// 本体は、この sw.js と組になった中身かを確かめてから入れ替える(古い写しや壊れたものなら、今の版のまま次の機会にやり直す)
async function install() {
  const r = await fetch('./?v=' + PAGE.slice(0, 12), { cache: 'reload' }), body = await r.arrayBuffer();
  const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', body))].map(b => b.toString(16).padStart(2, '0')).join('');
  if (!r.ok || sha !== PAGE) throw new Error('本体が sw.js と合いません');
  const c = await caches.open(CACHE);
  await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  await c.put('./', new Response(body, { headers: { 'content-type': 'text/html; charset=utf-8' } }));
  await self.skipWaiting();
}
self.addEventListener('install', e => e.waitUntil(install()));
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
  if (!u.href.startsWith(self.registration.scope) || u.pathname.endsWith('/version.json')) return; // version.json はいつもネットから
  if (e.request.method === 'POST' && u.pathname.endsWith('/share')) return e.respondWith(share(e.request));
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(async c => await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }) || fetch(e.request)));
});
