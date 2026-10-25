// Voice helpers built on the browser's own speech tools (free, nothing is stored by FinReady).
// Speech-to-text works in Chrome and Edge. Reading aloud works in most browsers.

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null
export const canListen = Boolean(SR)
export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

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

function pickVoice() {
  const voices = window.speechSynthesis.getVoices()
  return voices.find((v) => v.lang === 'en-IN') || voices.find((v) => v.lang.startsWith('en')) || null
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
    u.onstart = () => opts.onStart?.()
    u.onend = () => opts.onEnd?.()
    u.onerror = (e) => {
      if (e.error === 'canceled' || e.error === 'interrupted') return
      console.warn('Speech error:', e.error)
      opts.onError?.(e.error || 'error')
    }
    if (synth.getVoices().length === 0) console.warn('This browser reports no speech voices.')
    synth.speak(u)
  }, opts.delay ?? 200)
  return () => {
    clearTimeout(timer)
    synth.cancel()
  }
}

export const voiceCount = () => (canSpeak ? window.speechSynthesis.getVoices().length : 0)

export function stopSpeaking() {
  if (canSpeak) window.speechSynthesis.cancel()
}

// Asks the browser for the microphone once, to check it works, then lets go of it.
export async function testMicrophone() {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser cannot use a microphone.')
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  stream.getTracks().forEach((t) => t.stop())
}
