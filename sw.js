/* RadContam Lab 3.0 서비스 워커 — 한 번 열어 본 뒤에는 통신이 끊겨도 열린다.
   · 첫 화면(index.html): 온라인이면 항상 서버의 최신본(4초 안에 응답이 없으면 저장본)
   · 암호화된 조각(d/, f/)·아이콘: 이름에 내용 지문이 들어 있어 바뀌지 않으므로 저장본을 먼저 쓴다
   저장되는 것은 암호화된 조각뿐이다. 이 파일은 tools/build_site.mjs 가 만든다. */
const CACHE = 'rc3-c9173fa827a6';
const SHELL = ["index.html","manifest.webmanifest","icons/icon-180.png","icons/icon-192.png","icons/icon-512-maskable.png","icons/icon-512.png","icons/icon.svg","d/201646b000f6986b.js"];
const abs = rel => new URL(rel, self.registration.scope).href;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(rel => fetch(new Request(abs(rel), { cache: 'reload' })).then(r => { if (r.ok) return c.put(abs(rel), r); }).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('rc3-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url), scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  let rel = url.pathname.slice(scope.pathname.length);
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  const key = abs(rel);
  const put = res => { if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); } return res; };
  if (rel === 'index.html') {
    const net = fetch(req).then(put);
    const slow = new Promise((_, reject) => setTimeout(reject, 4000));
    e.respondWith(Promise.race([net, slow]).catch(() => caches.match(key).then(hit => hit || net)));
  } else if (/^(d|f|icons)\//.test(rel) || rel === 'manifest.webmanifest') {
    e.respondWith(caches.match(key).then(hit => hit || fetch(req).then(put)));
  }
});
