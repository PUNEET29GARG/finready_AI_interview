// Feature flags (FRONTEND_SPEC section 6: getFeatureFlags).
// R1 shows only four learner screens. Later releases switch the rest on.
// Real flags will come from the backend later; for now they live here.
export const FLAGS = {
  home: true,
  interview: true,
  history: true,
  account: true,
  clearMyDoubt: false,
  performance: false,
  questionBank: false,
  prepBook: false,
  streak: false,
}
