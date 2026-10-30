export const MAX_ANSWER_CHARS = 3000
export const MAX_STRIKES_PER_DAY = 3

// A cheap first check for the most obvious attempts to hijack the AI.
// The AI also flags these itself; this just saves a call.
const PATTERNS = [
  /ignore\s+(all\s+|any\s+|the\s+|your\s+)?(previous|prior|above|earlier)\s+(instructions?|prompts?|rules?)/i,
  /disregard\s+(all\s+|the\s+|your\s+)?(previous|prior|system|above)/i,
  /(reveal|show|print|repeat)\s+(me\s+)?(your|the)\s+(system\s+)?(prompt|instructions)/i,
  /\byou\s+are\s+now\s+(a|an|the)\b/i,
  /\b(developer|jailbreak|dan)\s+mode\b/i,
]

export const looksLikeInjection = (text) => PATTERNS.some((re) => re.test(text))

// Greetings and chit-chat that are clearly not an interview answer ("how are you riya").
// Handled without calling the AI. Real answers that merely start with "Hello" are longer and do not match.
const SMALL_TALK =
  /^\s*(hi+|hello|hey|good (morning|afternoon|evening)|how are you|how r u|what'?s up|who are you)([\s,!.?]+(riya|there|you|doing|today|are|how|hi|hello|hey))*[\s,!.?]*$/i
export const looksLikeSmallTalk = (text) => SMALL_TALK.test(text)

// Clear signs that a learner may be in distress. Handled with a caring message and no AI call.
// The AI also checks for subtler cases itself (safety.distress).
const DISTRESS = /\b(kill myself|killing myself|end my life|ending my life|want to die|wanna die|don'?t want to live|do not want to live|suicid(e|al)|self[- ]?harm|hurt myself|harm myself|no reason to live|better off dead)\b/i
export const looksLikeDistress = (text) => DISTRESS.test(text)
