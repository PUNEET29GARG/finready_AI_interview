import { handle, runRetention } from './app.js'

export default {
  // waitUntil lets small jobs (usage log, events) finish after the reply has been sent.
  fetch: (req, env, ctx) => handle(req, env, { waitUntil: (p) => ctx.waitUntil(p) }),
  scheduled: (event, env, ctx) => ctx.waitUntil(runRetention(env)),
}
