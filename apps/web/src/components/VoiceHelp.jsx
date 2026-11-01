import { canListen, isAndroid, isChromeIOS, isIOS } from '../lib/voice.js'

// Short, plain-English help for voice answers. Shown on the setup page and the interview page.
export default function VoiceHelp({ defaultOpen = false }) {
  return (
    <details open={defaultOpen} className="rounded-[14px] border border-line-soft bg-white px-4 py-3 text-sm text-ink-body">
      <summary className="cursor-pointer text-[13px] font-bold text-ink">How voice works and what to do if it does not</summary>
      <div className="mt-3 flex flex-col gap-3 leading-[1.55]">
        {!canListen && (
          <p className="m-0 rounded-xl bg-orange-tint px-3 py-2 font-semibold text-orange-deep">
            This browser cannot take voice answers. Open FinReady in Google Chrome, or type your answers.
          </p>
        )}
        <div>
          <strong>Best browser:</strong> Google Chrome, on a laptop or an Android phone. Voice works best there. Other browsers, such as Edge, may drop the connection, and Firefox and some iPhone or Safari versions cannot turn speech into text. You can always switch to Type.
        </div>
        <ol className="m-0 flex list-decimal flex-col gap-1.5 pl-[18px]">
          <li>Press the microphone button once. It says Recording.</li>
          <li>Speak in short, clear sentences. A pause is fine, it keeps listening.</li>
          <li>Press the microphone button again to stop. Keep each recording to about a minute. If the connection drops, press the microphone again: your text is kept.</li>
          <li>Read the text. Fix any wrong words, then press Submit answer.</li>
        </ol>
        <div>
          <strong>Microphone blocked?</strong>{' '}
          {isAndroid
            ? 'On your phone, in Chrome tap the three dots at the top right, then Settings, then Site settings, then Microphone. Under Blocked, tap finready-web.pages.dev and choose Allow, then reload this page. You may also see a small icon at the left of the web address: tap it, then Permissions. Still stuck: open the phone Settings, then Apps, then Chrome, then Permissions, then Microphone, and choose Allow.'
            : isIOS
              ? isChromeIOS
                ? 'On iPhone, voice needs Apple\'s speech service. Open the iPhone Settings, then General, then Keyboard, and switch on Enable Dictation. Then scroll down to Chrome and switch Microphone on, and reload this page. Voice on an iPhone is less reliable than on an Android phone or a laptop, so typing is always a good choice.'
                : 'On iPhone, voice needs Apple\'s speech service. Open the iPhone Settings, then General, then Keyboard, and switch on Enable Dictation. Then in Safari tap the aA icon at the left of the address bar, then Website Settings, then Microphone, then Allow, and reload this page. Voice on an iPhone is less reliable than on an Android phone or a laptop, so typing is always a good choice.'
              : 'Click the lock icon at the left of the address bar, open Site settings, set Microphone to Allow, then reload the page.'}
        </div>
        {(isAndroid || isIOS) && (
          <div>
            <strong>Question not read aloud on your phone?</strong> Phones often stay silent until you tap something. Press Play question once and it will work for the rest of the interview.
          </div>
        )}
        <div>
          <strong>Cannot hear the question?</strong> Turn up your volume and press Play question again. You can test sound on the Interview practice page, in the Quick voice check box.
        </div>
        <div>Do not worry about punctuation. Your browser may add full stops or question marks by itself. Your answer is judged on what you say, not on punctuation or spelling.</div>
        <div>FinReady never saves recordings. Only the text you submit is kept. Please do not include personal details such as phone numbers, email addresses or ID numbers in your answers.</div>
      </div>
    </details>
  )
}
