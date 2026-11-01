// Voice helpers built on the browser's own speech tools (free, nothing is stored by FinReady).
// Speech-to-text works in Chrome and Edge. Reading aloud works in most browsers.

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null
export const canListen = Boolean(SR)
export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

// Phones need different help from laptops, so we check which kind of device this is.
const ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''
export const isIOS = /iPhone|iPad|iPod/i.test(ua)
export const isChromeIOS = isIOS && /CriOS/i.test(ua) // Chrome on an iPhone is built on Apple's engine, not Google's
// "Request desktop site" makes a phone look like a laptop, so a touchscreen with a finger as the main pointer counts as a phone too.
const touchScreen =
  typeof window !== 'undefined' && (navigator.maxTouchPoints || 0) > 1 && Boolean(window.matchMedia?.('(pointer: coarse)').matches)
export const isAndroid = /Android/i.test(ua) || (!isIOS && touchScreen)
export const isMobile = isIOS || isAndroid

// Starts listening. onResult(finalText, interimText) is called as words arrive.
// Chrome stops by itself after a pause or a dropped connection, so we quietly restart
// until stop() or hardStop() is called. Returns { stop, hardStop }.
//   stop():     finish politely (keeps the last words), at most 1.5 seconds
//   hardStop(): cut the microphone at once (used when submitting)
export function listen({ onResult, onEnd, onError }) {
  const log = (...a) => console.debug('[voice]', ...a)
  const rec = new SR()
  rec.lang = 'en-IN'
  rec.continuous = true
  rec.interimResults = true
  let finalText = ''
  let stoppedByUser = false
  let ended = false
  let restarts = 0
  let networkRetries = 0
  let fatal = false
  let lastActivity = Date.now()
  const FATAL = ['not-allowed', 'service-not-allowed', 'audio-capture']
  const touch = () => (lastActivity = Date.now())

  function finish() {
    if (ended) return
    ended = true
    clearInterval(watchdog)
    onEnd()
  }

  // If nothing at all happens for 20 seconds, the session has probably hung: restart it.
  const watchdog = setInterval(() => {
    if (!stoppedByUser && !ended && Date.now() - lastActivity > 20000) {
      log('watchdog restart')
      touch()
      try {
        rec.abort()
      } catch {}
    }
  }, 5000)

  rec.onstart = rec.onaudiostart = rec.onsoundstart = rec.onspeechstart = touch
  rec.onresult = (e) => {
    touch()
    networkRetries = 0
    let interim = ''
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i]
      if (r.isFinal) finalText += r[0].transcript.trim() + ' '
      else interim += r[0].transcript
    }
    onResult(finalText, interim)
  }
  rec.onerror = (e) => {
    log('error', e.error)
    if (e.error === 'network') {
      // Often temporary: retry a few times quietly before telling the learner.
      if (++networkRetries > 3) {
        fatal = true
        onError('network')
      }
    } else if (FATAL.includes(e.error)) {
      fatal = true
      onError(e.error)
    }
    // "no-speech" and "aborted" are normal during a pause: we just restart below.
  }
  rec.onend = () => {
    log('ended', { stoppedByUser, fatal, restarts })
    if (!stoppedByUser && !fatal && restarts < 60) {
      restarts += 1
      setTimeout(() => {
        if (ended || stoppedByUser) return
        try {
          rec.start()
        } catch (err) {
          log('restart failed', err?.message)
          finish()
        }
      }, networkRetries ? 1000 : 250)
      return
    }
    finish()
  }
  rec.start()

  return {
    stop: () => {
      stoppedByUser = true
      try {
        rec.stop()
      } catch {}
      setTimeout(() => {
        if (!ended) {
          try {
            rec.abort()
          } catch {}
          finish()
        }
      }, 1500)
    },
    hardStop: () => {
      stoppedByUser = true
      rec.onresult = null
      try {
        rec.abort()
      } catch {}
      finish()
    },
  }
}

// Friendly messages for the errors the browser can report.
export function micErrorMessage(code) {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      if (isAndroid)
        return 'The microphone is blocked for this site. In Chrome, tap the three dots at the top right, then Settings, then Site settings, then Microphone. Under Blocked, tap finready-web.pages.dev and choose Allow. Then come back and reload this page. If the site is not in that list, check that Microphone is switched on there, and in your phone Settings under Apps, Chrome, Permissions, Microphone. Or type your answer.'
      if (isChromeIOS)
        return 'Voice on an iPhone uses Apple\'s speech service, which needs two things switched on. In the iPhone Settings, open General, then Keyboard, and switch on Enable Dictation. Then scroll down to Chrome and switch Microphone on. Come back, reload this page and try again. Or type your answer: typing always works.'
      if (isIOS)
        return 'Voice on an iPhone uses Apple\'s speech service, which needs two things switched on. In the iPhone Settings, open General, then Keyboard, and switch on Enable Dictation. Then in Safari tap the aA icon at the left of the address bar, then Website Settings, then Microphone, then Allow. Reload this page and try again. Or type your answer: typing always works.'
      return 'The microphone is blocked. Click the lock icon in the address bar, allow the microphone, then try again. Or type your answer.'
    case 'no-speech':
      return 'We did not hear anything. Check your microphone and try again, or type your answer.'
    case 'audio-capture':
      return 'No microphone was found. Plug one in, or type your answer.'
    case 'network':
      return 'The voice connection dropped, which can happen on a long recording. Your text so far is kept. Press the microphone to carry on, or type the rest.'
    default:
      return 'Voice did not work this time. You can try again or type your answer.'
  }
}

// Prefers a female English (India) voice when the device has one, then any Indian English voice, then any English voice.
// Devices differ, so this is best effort: some phones do not say whether a voice is male or female.
const FEMALE = /female|heera|neerja|veena|priya|aditi|kajal|swara|zira|aria|jenny|samantha|karen|tessa|moira|susan|hazel|libby|sonia|natasha|emma/i
const MALE = /\bmale\b|ravi|prabhat|david|mark|george|james|daniel|guy|ryan|rishi|alex|fred|thomas/i
function pickVoice() {
  const voices = window.speechSynthesis.getVoices()
  let best = null
  let bestScore = -1
  for (const v of voices) {
    if (!v.lang?.toLowerCase().startsWith('en')) continue
    let score = v.lang.replace('_', '-').toLowerCase() === 'en-in' ? 100 : 50
    if (FEMALE.test(v.name)) score += 30
    if (MALE.test(v.name)) score -= 40
    if (v.localService === false && /google/i.test(v.name)) score += 5
    if (score > bestScore) {
      best = v
      bestScore = score
    }
  }
  return best
}

// Speaks the text. Returns a function that cancels it (also if it has not started yet).
// opts: { onStart, onEnd, onError }. onError gets a short reason such as "no-voice".
export function speak(text, opts = {}) {
  if (!canSpeak) {
    opts.onError?.('unsupported')
    return () => {}
  }
  const synth = window.speechSynthesis
  synth.cancel()
  let started = false
  let blockTimer = null
  // Chrome can drop a line spoken right after cancel(), so wait a moment.
  const timer = setTimeout(() => {
    synth.resume()
    const u = new SpeechSynthesisUtterance(text)
    const voice = pickVoice()
    if (voice) {
      u.voice = voice
      u.lang = voice.lang
    } // no matching voice: let the browser use its own default
    u.rate = 0.95
    u.onstart = () => {
      started = true
      clearTimeout(blockTimer)
      opts.onStart?.()
    }
    u.onend = () => opts.onEnd?.()
    u.onerror = (e) => {
      if (e.error === 'canceled' || e.error === 'interrupted') return
      if (e.error === 'not-allowed') opts.onBlocked?.()
      console.warn('Speech error:', e.error)
      opts.onError?.(e.error || 'error')
    }
    if (synth.getVoices().length === 0) console.warn('This browser reports no speech voices.')
    synth.speak(u)
    // Phones often stay silent until the learner has tapped something. If nothing starts, tell the page.
    blockTimer = setTimeout(() => {
      if (!started) opts.onBlocked?.()
    }, 3500)
  }, opts.delay ?? 200)
  return () => {
    clearTimeout(timer)
    clearTimeout(blockTimer)
    synth.cancel()
  }
}

// Call this from a tap or click (for example Start interview or Next). It plays one silent
// sound, which tells a phone browser that the learner is allowed to hear the questions read aloud.
export function primeSpeech() {
  if (!canSpeak) return
  try {
    const u = new SpeechSynthesisUtterance(' ')
    u.volume = 0
    window.speechSynthesis.speak(u)
  } catch {}
}

export const voiceCount = () => (canSpeak ? window.speechSynthesis.getVoices().length : 0)

export function stopSpeaking() {
  if (canSpeak) window.speechSynthesis.cancel()
}

// Asks for the microphone before recording starts, so the phone or laptop shows its allow question.
// Returns null when all is well, or an error code for micErrorMessage.
export async function ensureMicrophone() {
  if (!navigator.mediaDevices?.getUserMedia) return null // the browser's own recording prompt will handle it
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    stream.getTracks().forEach((t) => t.stop())
    return null
  } catch (e) {
    if (e?.name === 'NotAllowedError' || e?.name === 'SecurityError') return 'not-allowed'
    if (e?.name === 'NotFoundError' || e?.name === 'OverconstrainedError') return 'audio-capture'
    return null
  }
}

// Asks the browser for the microphone once, to check it works, then lets go of it.
export async function testMicrophone() {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser cannot use a microphone.')
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  stream.getTracks().forEach((t) => t.stop())
}
