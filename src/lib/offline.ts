import { assetPath } from "@/lib/paths"

const AUDIO_CACHE = "t1t-music-audio-v1"

export async function savedAudioPaths(): Promise<string[]> {
  if (!("caches" in window)) return []
  const cache = await caches.open(AUDIO_CACHE)
  const keys = await cache.keys()
  return keys.map((request) => new URL(request.url).pathname)
}

export async function saveAudio(path: string): Promise<void> {
  if (!("caches" in window)) throw new Error("cache")
  if ("serviceWorker" in navigator) {
    await navigator.serviceWorker.register(assetPath("/sw.js"), { scope: assetPath("/") }).catch(() => undefined)
  }
  const response = await fetch(path)
  if (!response.ok) throw new Error("fetch")
  const cache = await caches.open(AUDIO_CACHE)
  await cache.put(path, response)
}

export async function removeAudio(path: string): Promise<void> {
  if (!("caches" in window)) return
  const cache = await caches.open(AUDIO_CACHE)
  await cache.delete(path)
}
