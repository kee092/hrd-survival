// 오프라인 실행용. 온라인이면 항상 최신 파일을 쓰고, 끊기면 저장본을 씁니다.
const CACHE = 'hrd-survival-v1';
const CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
const SHELL = ['./', './index.html', './manifest.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(SHELL);
    await fetch(CDN, { mode: 'no-cors' }).then(r => c.put(CDN, r)).catch(() => {});
  }));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k.startsWith('hrd-survival-') && k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const { request } = e;
  const url = new URL(request.url);
  // Supabase 요청 등은 캐시하지 않습니다
  if (request.method !== 'GET' || (url.origin !== location.origin && request.url !== CDN)) return;
  e.respondWith(
    fetch(request).then(res => {
      if (res.ok || res.type === 'opaque') {
        const copy = res.clone();
        e.waitUntil(caches.open(CACHE).then(c => c.put(request, copy)));
      }
      return res;
    }).catch(() => caches.match(request, { ignoreSearch: true }).then(hit => hit || Response.error()))
  );
});
