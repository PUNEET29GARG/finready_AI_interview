// "Today" for the daily limit is the India date (UTC+5:30).
export function istDay(now = new Date()) {
  return new Date(now.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10)
}
