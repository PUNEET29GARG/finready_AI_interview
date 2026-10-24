// A tiny router so the Worker needs no libraries.
export function createRouter() {
  const routes = []
  return {
    add(method, path, handler, opts = {}) {
      const keys = []
      const re = new RegExp('^' + path.replace(/:([a-zA-Z]+)/g, (_, k) => (keys.push(k), '([^/]+)')) + '/?$')
      routes.push({ method, re, keys, handler, auth: opts.auth !== false })
    },
    match(method, pathname) {
      for (const r of routes) {
        if (r.method !== method) continue
        const m = r.re.exec(pathname)
        if (!m) continue
        const params = {}
        r.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])))
        return { route: r, params }
      }
      return null
    },
  }
}
