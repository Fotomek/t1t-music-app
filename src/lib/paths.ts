export const BASE_PATH = "/t1t-music-app"

export function assetPath(path: string): string {
  if (!path || path.startsWith("http") || path.startsWith("data:")) return path
  const normalized = path.startsWith("/") ? path : `/${path}`
  if (normalized === BASE_PATH || normalized.startsWith(`${BASE_PATH}/`)) {
    return normalized
  }
  return `${BASE_PATH}${normalized}`
}
