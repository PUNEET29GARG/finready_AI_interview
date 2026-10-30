// The instruction for reviewing a learner's answer to a FOLLOW-UP question.
// It is the main feedback prompt with three changes: what the learner did, the expert-answer rule
// (the expert answer belongs to the main question, not to the follow-up), and no further follow-up.
import { SYSTEM_PROMPT } from './feedback_v2.js'

export const FOLLOWUP_PROMPT_VERSION = 'followup_v2'

function swap(text, from, to) {
  if (!text.includes(from)) throw new Error('followup prompt: expected text not found: ' + from.slice(0, 40))
  return text.replace(from, () => to)
}

let p = SYSTEM_PROMPT
p = swap(
  p,
  'A learner has answered one practice interview question. Review the answer.',
  'A learner answered a main practice interview question, and the interviewer then asked one follow-up question. The learner has now answered the follow-up. Review the follow-up answer only. The main question and the main answer are given as context.',
)
p = swap(
  p,
  "11. If an expert reference answer is given, treat it as the authority on the topic: judge the learner's answer against it and never contradict it. The learner sees the expert answer separately, so in that case leave \"model_explanation\" as an empty string. If common mistakes are listed, watch for them.",
  '11. An expert reference answer for the MAIN question may be given as background. Never contradict it. There is no expert answer for the follow-up question, so always write "model_explanation" (2 to 4 sentences) explaining a strong answer to the follow-up. Never ask another follow-up: set follow_up.ask to false and follow_up.question to an empty string.',
)
p = swap(
  p,
  '"model_explanation": "2 to 4 sentences explaining the strong answer to this question, or an empty string if an expert reference answer was given"',
  '"model_explanation": "2 to 4 sentences explaining a strong answer to the follow-up question"',
)

export const FOLLOWUP_SYSTEM_PROMPT = p
