const CACHE = 'dsi-measure-shell-v3'
const SHELL = '/purchasing/ukur'
const ASSET_PREFIXES = ['/assets/', '/build/', '/@vite/', '/@react-refresh', '/inertia/', '/node_modules/', '/@id/']

function isAsset(pathname) {
  return ASSET_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then(async (keys) => {
    await Promise.all(keys.filter((key) => key.startsWith('dsi-measure-shell-') && key !== CACHE).map((key) => caches.delete(key)))
    await self.clients.claim()
  }))
})

self.addEventListener('message', (event) => {
  if (event.data?.type !== 'CACHE_ASSETS') return
  const urls = (event.data.urls || []).filter((url) => {
    try {
      const parsed = new URL(url, self.location.origin)
      return parsed.origin === self.location.origin && isAsset(parsed.pathname)
    } catch { return false }
  })
  event.waitUntil(caches.open(CACHE).then((cache) => Promise.all(urls.map((url) => cache.add(url).catch(() => undefined)))))
})

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return
  if (url.pathname === SHELL && event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).then(async (response) => {
      if (response.ok) await (await caches.open(CACHE)).put(SHELL, response.clone())
      return response
    }).catch(() => caches.match(SHELL)))
    return
  }
  if (!isAsset(url.pathname)) return
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request).then(async (response) => {
    if (response.ok) await (await caches.open(CACHE)).put(event.request, response.clone())
    return response
  })))
})
