/*
 * Service worker da Missão c (escopo /relatividade/): o jogo abre sem internet.
 * Rede primeiro, cache como reserva, igual ao do site principal.
 * Mudou a lista do núcleo? Aumente VERSAO para limpar o cache antigo.
 */
const VERSAO = "v1";
const CACHE = `missao-c-${VERSAO}`;
const NUCLEO = [
	"./",
	"./index.html",
	"./app.css",
	"./conteudo.js",
	"./jogo.js",
	"./manifest.webmanifest",
	"./icons/icone.svg",
	"./icons/icone-192.png",
	"./icons/apple-touch-icon.png",
	"../js/estudo/relatividade-calc.js",
	"../js/config.js",
	"../js/obs.js",
];
const FONTES = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

self.addEventListener("install", (ev) => {
	ev.waitUntil(
		caches
			.open(CACHE)
			.then((c) => c.addAll(NUCLEO))
			.then(() => self.skipWaiting()),
	);
});

self.addEventListener("activate", (ev) => {
	ev.waitUntil(
		caches
			.keys()
			.then((ks) => Promise.all(ks.filter((k) => k.startsWith("missao-c-") && k !== CACHE).map((k) => caches.delete(k))))
			.then(() => self.clients.claim()),
	);
});

async function redePrimeiro(req) {
	const cache = await caches.open(CACHE);
	try {
		const r = await fetch(req);
		if (r.ok) cache.put(req, r.clone());
		return r;
	} catch (e) {
		const guardado = (await cache.match(req, { ignoreSearch: req.mode === "navigate" })) || (req.mode === "navigate" && (await cache.match("./index.html")));
		if (guardado) return guardado;
		throw e;
	}
}

async function cacheDepoisRede(req) {
	const cache = await caches.open(CACHE);
	const guardado = await cache.match(req);
	if (guardado) return guardado;
	const r = await fetch(req);
	if (r.ok || r.type === "opaque") cache.put(req, r.clone());
	return r;
}

self.addEventListener("fetch", (ev) => {
	const req = ev.request;
	if (req.method !== "GET") return;
	const url = new URL(req.url);
	if (FONTES.test(req.url)) return ev.respondWith(cacheDepoisRede(req));
	if (url.origin !== location.origin) return;
	ev.respondWith(redePrimeiro(req));
});
