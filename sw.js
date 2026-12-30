// Service worker, написан вручную (без workbox). При сборке плагин из vite.config.ts
// подставляет версию и список файлов оболочки; в dev-режиме он не регистрируется.
const VERSION = 'b14bd9b363';
const SHELL = ["./","art/anomaly-absence.png","art/anomaly-catalog.png","art/anomaly-chrono.png","art/anomaly-drain.png","art/anomaly-dream.png","art/anomaly-growth.png","art/anomaly-labyrinth.png","art/anomaly-weapon.png","art/anomaly-whisper.png","art/competency-barista.png","art/competency-ceo.png","art/competency-clown.png","art/competency-gravedigger.png","art/competency-hotline.png","art/competency-intern.png","art/competency-pr.png","art/competency-reception.png","art/competency-rnd.png","art/reality-backbone.png","art/reality-caretaker.png","art/reality-creature.png","art/reality-newborn.png","art/reality-overbooked.png","art/reality-pursued.png","art/reality-romantic.png","art/reality-star.png","art/reality-struggling.png","art/thumb/anomaly-catalog.webp","art/thumb/anomaly-chrono.webp","art/thumb/anomaly-drain.webp","art/thumb/anomaly-dream.webp","art/thumb/anomaly-growth.webp","art/thumb/anomaly-weapon.webp","art/thumb/anomaly-whisper.webp","art/thumb/competency-barista.webp","art/thumb/competency-clown.webp","art/thumb/competency-gravedigger.webp","art/thumb/competency-hotline.webp","art/thumb/competency-intern.webp","art/thumb/competency-pr.webp","art/thumb/reality-backbone.webp","art/thumb/reality-caretaker.webp","art/thumb/reality-creature.webp","art/thumb/reality-newborn.webp","art/thumb/reality-pursued.webp","art/thumb/reality-romantic.webp","art/thumb/reality-star.webp","assets/idb-store-Bp47s8ZP.js","assets/index-DIS3MttX.js","assets/index-Db6Ktr-b.css","assets/relay-signal-BYMJsrib.js","assets/server-BvXSn6RW.js","assets/transfer-YXJ_TzqO.js","assets/trystero-DWApmWUz.js","assets/wire-wdAPvfUR.js","fonts/LICENSE-Manrope.txt","fonts/LICENSE-MaterialSymbols.txt","fonts/LICENSE-Montserrat.txt","fonts/manrope-cyrillic-wght-normal.woff2","fonts/manrope-latin-wght-normal.woff2","fonts/material-symbols-rounded.woff2","fonts/montserrat-cyrillic-wght-normal.woff2","fonts/montserrat-latin-wght-normal.woff2","icons/book/ab-additional-outcome.svg","icons/book/ab-failure.svg","icons/book/ab-success.svg","icons/book/ab-triscendence.svg","icons/book/ag-personal-anomaly.svg","icons/book/briefcase.svg","icons/book/burnout.svg","icons/book/chaos.svg","icons/book/commendation.svg","icons/book/demerit.svg","icons/book/dossier.svg","icons/book/escape.svg","icons/book/eye.svg","icons/book/quality-assurance.svg","icons/icon-192.png","icons/icon-512.png","img/agent-char.png","img/logo-01.svg","img/mug.png","index.html","izdeliya/kruzhka.webp","izdeliya/kurtka.webp","izdeliya/perevod.webp","izdeliya/pitanie.webp","izdeliya/podarochnaya-karta.webp","izdeliya/pozhertvovanie.webp","izdeliya/proshloe.webp","izdeliya/skrepka.webp","izdeliya/soglashenie.webp","izdeliya/transport.webp","izdeliya/vertolet.webp","manifest.webmanifest","print/best-employee.png","print/probation.png"];
const SHELL_CACHE = `ta-shell-${VERSION}`;
const DATA_CACHE = 'ta-data'; // тексты книги и прочие данные: живут между версиями оболочки

self.addEventListener('install', (event) => {
  // Новая версия ждёт: приложение покажет «Обновить» и пришлёт SKIP_WAITING.
  event.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys()) {
        if (k.startsWith('ta-shell-') && k !== SHELL_CACHE) await caches.delete(k);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
  if (event.data === 'GET_VERSION') event.source?.postMessage({ type: 'VERSION', version: VERSION });
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Переходы по страницам: сеть, при её отсутствии — оболочка из кэша.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(async () => (await caches.match('./', { ignoreSearch: true, ignoreVary: true })) ?? Response.error()),
    );
    return;
  }

  // Данные: сначала кэш, в фоне обновляем (stale-while-revalidate).
  if (url.pathname.includes('/data/')) {
    event.respondWith(
      caches.open(DATA_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        const fresh = fetch(req)
          .then((res) => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          })
          .catch(() => cached ?? Response.error());
        return cached ?? fresh;
      }),
    );
    return;
  }

  // Остальное (оболочка, шрифты, значки): кэш, затем сеть.
  event.respondWith(caches.match(req, { ignoreVary: true }).then((hit) => hit ?? fetch(req)));
});
