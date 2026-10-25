// A tiny in-memory cache with expiry, to avoid repeating the same database call
// on every request. It lives inside one running copy of the Worker only.
const store = new Map()

export function getCached(key) {
  const hit = store.get(key)
  if (!hit) return undefined
  if (hit.until < Date.now()) {
    store.delete(key)
    return undefined
  }
  return hit.value
}

export function setCached(key, value, ttlMs) {
  store.set(key, { value, until: Date.now() + ttlMs })
}

export function clearCaches() {
  store.clear()
}
