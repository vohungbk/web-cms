const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

// "21 Oct 2026" of the post page (PUB-F05-S03-AC02). The month names are fixed, because the short
// name of September differs between environments ("Sep" or "Sept"). UTC, like the long format.
export function formatShortDate(value: string) {
  const date = new Date(value)
  return `${date.getUTCDate()} ${SHORT_MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`
}

// One fixed format and time zone, so the server and the browser never disagree.
export function formatPublishedDate(value: string) {
  return new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

// "Mar 2022" of an experience entry (PRT-F02-S02). Month and year only, in UTC, with the same fixed
// month names as the other short dates.
export function formatMonthYear(value: string) {
  const date = new Date(value)
  return `${SHORT_MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`
}
