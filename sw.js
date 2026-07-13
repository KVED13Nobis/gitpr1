/* Service Worker приложения «Оценим».
   Стратегия: предкэш оболочки при установке; навигация — сеть с откатом в кэш;
   статика — кэш с фоновым обновлением. Все данные пользователя живут в
   localStorage, поэтому приложение полностью работает офлайн. */

const CACHE = 'ocenim-v2.6.0';

const ASSETS = [
  './',
  './index.html',
  './css/styles.css',
  './js/app.js',
  './js/cloud.js',
  './js/firebase-config.js',
  './js/yandex-config.js',
  './manifest.webmanifest',
  './icons/favicon.svg',
  './icons/logo-mark.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Навигация: пробуем сеть, при офлайне отдаём оболочку из кэша.
  // Обновляем кэш оболочки ТОЛЬКО для корня приложения — иначе переход,
  // например, на /docs/ANALYSIS.md подменил бы офлайн-версию приложения.
  if (req.mode === 'navigate') {
    const appRoot = new URL('./', self.location.href).pathname;
    // Нормализуем путь: убираем trailing slash для сравнения
    const normPath = url.pathname.replace(/\/index\.html$/, '/');
    const isAppRoot = normPath === appRoot || url.pathname === appRoot + 'index.html';
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && isAppRoot) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('./index.html', copy)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: true })
            .then((hit) => hit || caches.match('./index.html'))
        )
    );
    return;
  }

  // Статика: кэш в первую очередь, обновление в фоне (stale-while-revalidate)
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      const refresh = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || refresh;
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
