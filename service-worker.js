const CACHE_NAME = "flippy-cat-v17";

const FILES = [
    "./",
    "./index.html",
    "./privacidade.html",
    "./style.css",
    "./js/00-idiomas.js",
    "./js/00-idiomas-textos.js",
    "./js/00-estatisticas.js",
    "./js/01-base.js",
    "./js/02-audio.js",
    "./js/03-dados.js",
    "./js/04-jogador.js",
    "./js/05-perfil.js",
    "./js/06-loja-cenarios.js",
    "./js/07-skins.js",
    "./js/08-conquistas.js",
    "./js/09-loja.js",
    "./js/10-ajustes.js",
    "./js/11-fim-de-jogo.js",
    "./js/12-menu.js",
    "./js/13-controles.js",
    "./js/14-obstaculos.js",
    "./js/15-modos.js",
    "./js/16-fisica.js",
    "./js/17-cenarios-desenho.js",
    "./js/18-cenarios-lista.js",
    "./js/19-canos.js",
    "./js/20-gato.js",
    "./js/21-partida.js",
    "./js/22-instalar.js",
    "./js/23-conta.js",
    "./js/99-inicio.js",
    "./manifest.json",
    "./icons/icon-192.png",
    "./icons/icon-512.png"
];

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache =>
            // allSettled: se um arquivo (ex.: um ícone) faltar,
            // os demais ainda são guardados e o service worker instala.
            Promise.allSettled(FILES.map(file => cache.add(file)))
        )
    );

    self.skipWaiting();
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys
                    .filter(key => key.startsWith("flippy-cat-") && key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            )
        )
    );

    self.clients.claim();
});

self.addEventListener("fetch", event => {
    if (event.request.method !== "GET") return;

    const url = new URL(event.request.url);

    if (url.origin !== self.location.origin) return;

    event.respondWith(
        fetch(event.request)
            .then(response => {
                if (response.ok) {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then(cache =>
                        cache.put(event.request, copy)
                    );
                }
                return response;
            })
            // ignoreSearch: "js/01-base.js?v=10" offline usa o "js/01-base.js" guardado.
            .catch(() => caches.match(event.request, { ignoreSearch: true }))
    );
});
