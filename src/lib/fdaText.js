/** Strip SPL heading and numeric section cites. Do not reword the remaining text. */
export function cleanIndicationText(text) {
  if (!text) return ''
  return String(text)
    .replace(/<[^>]+>/g, ' ')
    .replace(/^\s*\d+\s+INDICATIONS AND USAGE\s*/i, '')
    .replace(/\(\s*\d+(?:\.\d+)*\s*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function summarizeIndication(text, maxLen = 220) {
  if (!text) return ''
  const clean = cleanIndicationText(text)
  const first = clean.split(/[.!?]\s+/)[0] || clean
  if (first.length <= maxLen) return first
  return first.slice(0, maxLen).replace(/\s+\S*$/, '') + '…'
}
