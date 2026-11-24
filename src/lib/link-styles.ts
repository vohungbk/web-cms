// Links and buttons are at least 44 px high so they are easy to tap (PUB-F10-S02-AC03).
export const TOUCH_TARGET = 'inline-flex min-h-11 items-center'

export const LINK = `${TOUCH_TARGET} text-primary-600 hover:underline`

// Text link of the Figma Services frames ("Explore service", "Back to services"): Label/Button
// 16/24 semibold, 8 px between the label and its arrow.
export const TEXT_LINK = `${TOUCH_TARGET} gap-2 text-base leading-6 font-semibold text-primary-600 hover:underline`
