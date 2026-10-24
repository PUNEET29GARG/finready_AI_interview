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
