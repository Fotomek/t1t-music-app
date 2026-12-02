const SHELL = "t1t-music-shell-v3"
const AUDIO = "t1t-music-audio-v1"
const KEEP = new Set([SHELL, AUDIO])
const BASE = self.location.pathname.replace(/\/sw\.js$/, "") || ""

const SHELL_URLS = [
  `${BASE}/`,
  `${BASE}/manifest.webmanifest`,
  `${BASE}/brand/t1t-core-music-logo.jpg`,
  `${BASE}/brand/t1t-core-music-square.jpg`,
  `${BASE}/icons/icon-192.png`,
  `${BASE}/icons/icon-512.png`,
  `${BASE}/icons/apple-touch-icon.png`,
  `${BASE}/icons/icon-maskable-512.png`,
]

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((cache) => cache.addAll(SHELL_URLS))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => !KEEP.has(key)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener("fetch", (event) => {
  const request = event.request
  if (request.method !== "GET") return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname.includes("hmr") || url.pathname.includes("__turbopack")) return

  if (url.pathname.endsWith(".mp3")) {
    event.respondWith(savedAudio(request))
    return
  }

  event.respondWith(networkFirst(request))
})

async function savedAudio(request) {
  const cache = await caches.open(AUDIO)
  const cached = await cache.match(request)
  if (cached) return cached
  return fetch(request)
}

async function networkFirst(request) {
  const cache = await caches.open(SHELL)
  try {
    const response = await fetch(request)
    if (response.ok) cache.put(request, response.clone())
    return response
  } catch {
    const cached = await cache.match(request)
    if (cached) return cached
    if (request.mode === "navigate") {
      const home = (await cache.match(`${BASE}/`)) || (await cache.match(`${BASE}/index.html`))
      if (home) return home
    }
    return new Response("Offline", { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } })
  }
}
