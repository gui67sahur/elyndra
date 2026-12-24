// Elyndra para iPhone, sem internet. Guarda o jogo inteiro na primeira visita; depois responde sempre do que está guardado.
// As jornadas ficam no IndexedDB e nunca passam por aqui.
const CARIMBO = '2.1.2-f50f1b0914',
  PREFIXO = 'iphone-elyndra-', // próprio: outros jogos no mesmo endereço não se misturam
  CACHE = PREFIXO + CARIMBO,
  ARQUIVOS = ['index.html', 'app.js', 'estilo.css', 'imagens.bin', 'manifest.json', 'icone-180.png', 'icone-192.png', 'icone-512.png'];
self.addEventListener('install', e =>
  e.waitUntil(
    (async () => {
      const c = await caches.open(CACHE),
        velho = (await caches.keys()).some(k => k.startsWith(PREFIXO) && k !== CACHE);
      const pega = async (u, n = 0) => {
        try {
          const r = await fetch(new Request(u, { cache: 'no-cache' }));
          if (!r.ok) throw Error(r.status + ' ' + u);
          await c.put(u, r);
        } catch (x) {
          if (n < 2) return pega(u, n + 1);
          throw x;
        }
      };
      for (const u of ARQUIVOS) await pega(u); // um por vez: o iPhone derruba downloads grandes em paralelo
      if (!velho) await self.skipWaiting(); // atualização espera o jogador aceitar
    })(),
  ),
);
self.addEventListener('activate', e =>
  e.waitUntil(
    (async () => {
      const velhos = (await caches.keys()).filter(k => k.startsWith(PREFIXO) && k !== CACHE);
      for (const k of velhos) await caches.delete(k);
      await self.clients.claim();
      for (const c of await self.clients.matchAll()) c.postMessage({ t: 'pronto', v: CARIMBO, novo: !velhos.length });
    })(),
  ),
);
self.addEventListener('message', e => e.data === 'assumir' && self.skipWaiting());
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  const nav = e.request.mode === 'navigate';
  e.respondWith(
    caches
      .open(CACHE)
      .then(c => c.match(nav ? 'index.html' : e.request, { ignoreSearch: true }))
      .then(r => r || fetch(e.request)),
  );
});
