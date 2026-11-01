// Builds a CSV file in the browser and downloads it. Excel opens it correctly (the BOM keeps names and symbols intact).
// A cell that starts with = + - or @ gets a leading apostrophe so a spreadsheet never runs it as a formula.
const cell = (v) => {
  let s = v === null || v === undefined ? '' : String(v)
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}
export const toCsv = (head, rows) => [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')
export function downloadCsv(filename, head, rows) {
  const blob = new Blob(['﻿' + toCsv(head, rows)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
