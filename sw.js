/* ═══════════════════════════════════════════════
   PIETRO & EMILLY — sw.js v125
   Service Worker · Cache · Offline Support

   BUGS CORRIGIDOS nesta versão (v57):
   BUG-SW1: manifest link não tinha href → PWA não instalável.
             Criado manifest.json estático; adicionado ao STATIC_ASSETS.
   BUG-SW2: /emojis/Merida/Merida_Happy.png duplicado no STATIC_ASSETS
             (listado 2× na versão anterior) → duplo fetch desnecessário no install.
             Duplicata removida.
   BUG-SW3: Estratégia única network-first para tudo substituída por:
             · Imagens      → cache-first  (offline-first, instantâneo)
             · HTML         → network-first (sempre tenta versão fresca)
             · JS           → network-first (garante código novo a cada deploy)
             · CSS/JSON     → stale-while-revalidate (rápido + atualiza bg)
   BUG-SW5: JS usava stale-while-revalidate → browser servia JS antigo após deploy.
             Corrigido para network-first: código novo entregue imediatamente.
   BUG-SW4: Cache de imagens não tinha limite → crescia indefinidamente.
             Implementado trim LRU com máximo de 120 entradas.

   O catálogo legado de filmes/séries foi removido; o Cinema em Dupla mantém
   convites, notificações e links do YouTube escolhidos pelo casal.

   CORREÇÕES MANTIDAS de versões anteriores:
   BUG-1:  externalHosts usa hostname real (gstatic.com, não substring firebasejs).
   BUG-5:  skipWaiting() só via mensagem SKIP_WAITING (evita tela em branco).
  BUG-11: /emojis/Rapunzel/ Angry e Happy removidos — stickers.js usa /Princesas/.
  BUG-R:  todos os domínios de streaming PT-BR em externalHosts.
  ═══════════════════════════════════════════════ */

const CACHE_VERSION = 'v125'; // Acabamento visual e progresso interativo dos Awards
const CACHE_STATIC  = `pe-static-${CACHE_VERSION}`;
const CACHE_DYNAMIC = `pe-dynamic-${CACHE_VERSION}`;
const CACHE_IMAGES  = `pe-images-${CACHE_VERSION}`;

const MAX_IMAGE_CACHE = 120;

const STATIC_ASSETS = [
  '/css/retrospectiva.css',
  '/css/piano-3d-touch.css',
  '/piano-3d.html',
  '/assets/piano-kittens.png',
  '/manifest.json',
  '/assets/cinema-inbox-placeholder.webp',
  '/assets/hero-nossa-historia.webp',
  '/assets/album-memories-art.webp',
  '/assets/time-capsule-art.webp',
  '/assets/soso-avatar-soft.png',
  '/assets/interactive-kitten-resting.png',
  '/assets/soso-welcome-morning.webp',
  '/css/main.css',
  '/css/components.css',
  '/css/modals.css',
  '/css/animations.css',
  '/css/stickers.css',
  '/css/home.css',
  '/css/mobile.css',
  '/css/games.css',
  '/css/companion.css',
  '/css/mural.css',
  '/css/performance.css',
  '/css/time-capsule.css',
  '/css/redesign.css',
  '/css/visual-refresh.css',
  '/css/date-passport.css',
  '/css/study-hub.css',
  '/css/family-areas.css',
  '/css/cantinho.css',
  '/css/art-direction.css',
  '/css/awards.css',
  '/js/app.js',
  '/js/awards.js',
  '/js/companion/welcome-art-state.js',
  '/js/local-db.js',
  '/js/local-media.js',
  '/js/data-manager.js',
  '/js/config.js',
  '/js/ui.js',
  '/js/occasion-countdown.js',
  '/js/music.js',
  '/js/stickers.js',
  '/js/visual-preferences.js',
  '/js/motion-preferences.js',
  '/js/home.js',
  '/js/love-city-core.js',
];

// ── INSTALL ──
// Áreas grandes seguem sob demanda: networkFirst as guarda em CACHE_DYNAMIC
// quando cada import() é solicitado, sem baixá-las na instalação inicial.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_STATIC)
      .then((cache) =>
        Promise.allSettled(
          STATIC_ASSETS.map(url =>
            cache.add(url).catch(() => console.warn('[SW] Falha ao cachear:', url))
          )
        )
      )
      .then(() => {
        console.log('[SW] Instalação completa —', CACHE_VERSION);
        // Assume controle imediatamente: garante que o novo SW (com o JS correto)
        // entra em ação sem esperar o usuário fechar e reabrir todas as abas.
        return self.skipWaiting();
      })
  );
});

// ── ACTIVATE ──
self.addEventListener('activate', (event) => {
  const valid = [CACHE_STATIC, CACHE_DYNAMIC, CACHE_IMAGES];
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(k => !valid.includes(k))
            .map(k => { console.log('[SW] Cache antigo removido:', k); return caches.delete(k); })
        )
      )
      .then(async () => {
        await self.clients.claim();
        const clients = await self.clients.matchAll({ type: 'window' });
        if (clients.length > 0) {
          clients.forEach(c => c.postMessage({ type: 'SW_UPDATED' }));
        }
      })
  );
});

// ── Mensagens ──
self.addEventListener('push', event => {
  let payload = {};
  try { payload = event.data?.json() || {}; } catch (_) {}
  event.waitUntil(self.registration.showNotification(payload.title || 'Convite do Cinema 🎬', {
    body: payload.body || 'Alguém te chamou para assistir no Nosso-tempo.',
    icon: '/assets/icon-192.png',
    badge: '/assets/icon-192.png',
    tag: payload.tag || 'nosso-tempo-watchparty',
    data: { url: payload.url || '/?watchparty=1' },
    renotify: true
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || '/?watchparty=1', self.location.origin).href;
  event.waitUntil((async () => {
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clients) {
      if (new URL(client.url).origin === self.location.origin) {
        await client.focus();
        client.postMessage({ type: 'WATCHPARTY_INVITE_OPEN' });
        return;
      }
    }
    await self.clients.openWindow(target);
  })());
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

// ── Domínios externos (SW não intercepta) ──
const EXTERNAL_HOSTS = [
  'gstatic.com', 'googleapis.com',
  'cdnjs.cloudflare.com',
  'fonts.googleapis.com', 'fonts.gstatic.com',
  'youtube.com', 'youtu.be', 'ytimg.com',
  'nominatim.openstreetmap.org', 'tile.openstreetmap.org',
];

// ── FETCH: estratégias diferenciadas por tipo ──
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== 'GET') return;
  if (EXTERNAL_HOSTS.some(h => url.hostname.includes(h))) return;
  if (url.hostname !== self.location.hostname) return;

  const path = url.pathname;
  const ext  = path.split('.').pop().toLowerCase();

  // A arte do Piano foi autorizada para armazenamento offline neste navegador.
  if (path === '/assets/piano-kittens.png') {
    event.respondWith(cacheFirst(request));
    return;
  }

  // As demais imagens e mídias do site são privadas: nunca usar cache offline.
  // A requisição de rede passa pelo middleware de autenticação da Vercel.
  if (['png','jpg','jpeg','gif','webp','svg','ico','mp4','webm','mp3','m4a','wav','pdf'].includes(ext)) {
    event.respondWith(fetchWithTimeout(request, 8000).catch(() => new Response('', { status: 503, statusText: 'Conexão necessária' })));
    return;
  }

  // JS: network-first — garante que cada deploy entrega o código novo imediatamente.
  // stale-while-revalidate servia JS antigo do cache e só atualizava em background,
  // fazendo o app carregar com código desatualizado a cada deploy.
  if (ext === 'js') {
    event.respondWith(networkFirst(request));
    return;
  }

  // CSS e manifesto público podem usar cache; JSON de dados não.
  if (ext === 'css' || path === '/manifest.json') {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  // A página do Piano foi autorizada para abrir offline após o pré-cache.
  if (path === '/piano-3d.html') {
    event.respondWith(networkFirst(request));
    return;
  }

  // As demais páginas HTML privadas nunca entram no cache offline do service worker.
  // A autenticação precisa ser validada pela Vercel em cada navegação.
  if (request.mode === 'navigate' || ext === 'html' || path === '/') {
    event.respondWith(fetchWithTimeout(request, 8000).catch(() => new Response(
      '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Conexão necessária</title><body><p>Conecte-se à internet para validar seu acesso ao Nosso-tempo.</p></body></html>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }
    )));
    return;
  }

  // Qualquer outro arquivo pode conter dados privados: rede obrigatória, sem cache.
  event.respondWith(fetchWithTimeout(request, 8000).catch(() => new Response('', { status: 503, statusText: 'Conexão necessária' })));
});

// ── cache-first ──
async function cacheFirst(request) {
  const key    = stripQuery(request);
  const cached = await caches.match(key) || await caches.match(request);
  if (cached) return cached;

  try {
    const response = await fetchWithTimeout(request, 8000);
    if (response.ok) {
      const cache = await caches.open(CACHE_IMAGES);
      await cache.put(key, response.clone());
      trimCache(CACHE_IMAGES, MAX_IMAGE_CACHE); // async, não bloqueia
    }
    return response;
  } catch (_) {
    return new Response('', { status: 503, statusText: 'Offline' });
  }
}

// ── stale-while-revalidate ──
async function staleWhileRevalidate(request) {
  const key   = stripQuery(request);
  const cache = await caches.open(CACHE_STATIC);
  const cached = await cache.match(key) || await caches.match(request);

  const fetchPromise = fetchWithTimeout(request, 6000)
    .then(res => { if (res.ok) cache.put(key, res.clone()); return res; })
    .catch(() => null);

  return cached || await fetchPromise || new Response('', { status: 503 });
}

// ── network-first ──
async function networkFirst(request) {
  const key = stripQuery(request);
  try {
    const response = await fetchWithTimeout(request, 4000);
    if (response.ok) {
      const cache = await caches.open(CACHE_DYNAMIC);
      cache.put(key, response.clone());
    }
    return response;
  } catch (_) {
    const cached =
      await caches.match(key) ||
      await caches.match(request) ||
      await caches.match('/index.html');

    return cached || new Response(
      '<!DOCTYPE html><html lang="pt-br"><head><meta charset="UTF-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>Pietro & Emilly 💕</title>' +
      '<style>body{font-family:"DM Sans",sans-serif;text-align:center;padding:4rem 2rem;' +
      'background:#fff8f9;color:#590d22;}h1{font-size:2rem;margin-bottom:1rem;}' +
      'p{color:#7a3045;line-height:1.7;max-width:400px;margin:0 auto 1.5rem;}' +
      'button{background:#e8536f;color:#fff;border:none;padding:.8rem 2rem;' +
      'border-radius:50px;font-size:1rem;cursor:pointer;}</style></head>' +
      '<body><h1>💕 Pietro & Emilly</h1>' +
      '<p>Você está offline no momento.<br>Reconecte-se para acessar nosso cantinho especial.</p>' +
      '<button onclick="location.reload()">Tentar novamente 💕</button></body></html>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
}

// ── Helpers ──
function stripQuery(request) {
  const url = new URL(request.url);
  if (url.hostname !== self.location.hostname) return request;
  url.search = '';
  return new Request(url.toString());
}

function fetchWithTimeout(request, ms) {
  const ctrl  = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  return fetch(request, { signal: ctrl.signal }).finally(() => clearTimeout(timer));
}

async function trimCache(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys  = await cache.keys();
  if (keys.length <= max) return;

  // BUG-L8: cache.keys() não garante ordem cronológica em todos os browsers
  // Busca a data de cada entrada e ordena da mais antiga para a mais nova antes de apagar
  const entries = await Promise.all(
    keys.map(async req => {
      const res  = await cache.match(req);
      const date = res?.headers?.get('date');
      return { req, ts: date ? new Date(date).getTime() : 0 };
    })
  );
  entries.sort((a, b) => a.ts - b.ts); // mais antigas primeiro
  const toDelete = entries.slice(0, entries.length - max);
  await Promise.all(toDelete.map(e => cache.delete(e.req)));
}
