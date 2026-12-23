// 방문간호 PWA 자동 업데이트용 서비스워커
// 배포할 때마다 CACHE 버전을 올려 기존 앱 캐시를 교체합니다.
const CACHE = 'bangmun-ganho-v5-auto-update-20261223';
const CORE_ASSETS = ['./', './index.html', './manifest.webmanifest'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const path = url.pathname;
  const isAppShell = request.mode === 'navigate' || path.endsWith('/index.html');
  const isManifestOrIcon = path.endsWith('/manifest.webmanifest') || /\.(png|webp|jpg|jpeg|svg|ico)$/i.test(path);

  // 앱 화면, manifest, 아이콘은 네트워크의 최신 파일을 우선 사용합니다.
  if (isAppShell || isManifestOrIcon) {
    event.respondWith(
      fetch(request, { cache: 'no-store' }).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(request, copy));
        }
        return response;
      }).catch(() => caches.match(request).then(cached => cached || caches.match('./index.html') || caches.match('./')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(request, copy));
      }
      return response;
    }))
  );
});
