import { handle, runRetention } from './app.js'

export default {
  fetch: (req, env) => handle(req, env),
  scheduled: (event, env, ctx) => ctx.waitUntil(runRetention(env)),
}
