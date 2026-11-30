// Keeps personal data out of the server log (CMS-F13-S11-AC02).
//
// A failed database query throws an error whose message holds the SQL and the values of its
// parameters (Drizzle, "Failed query: ... params: ..."), for example an email address or a contact
// message. PostgreSQL adds "Key (column)=(value)" to a constraint error. Payload and Next.js print
// these errors themselves, so the text is cleaned at both places: the Payload logger and
// console.error (see installSafeConsole).
const PARAMETER_VALUES = /params:[\s\S]*?(?=\n\s+at |\n\s*\n|$)/g
const KEY_VALUE = /Key \([^)]*\)=\([^)]*\)/g

export const redactLogText = (text: string) =>
  text.replace(PARAMETER_VALUES, 'params: [removed]').replace(KEY_VALUE, 'Key ([removed])')

// The stack starts with the name and the message, so it is the one text to clean. The cause is
// kept because it often names the real problem, for example a constraint of the database.
const redactedStack = (error: Error): string =>
  redactLogText(error.stack ?? `${error.name}: ${error.message}`) +
  (error.cause instanceof Error ? `\nCaused by: ${redactedStack(error.cause)}` : '')

/** For the `err` field of the Payload (pino) logger. */
export function serializeLogError(error: unknown) {
  if (!(error instanceof Error)) return { type: 'UnknownError' }
  const { code } = error as { code?: unknown }
  return {
    type: error.name,
    message: redactLogText(error.message),
    stack: redactedStack(error),
    code: typeof code === 'string' ? code : undefined,
  }
}

const safeArgument = (argument: unknown) => {
  if (typeof argument === 'string') return redactLogText(argument)
  return argument instanceof Error ? redactedStack(argument) : argument
}

const INSTALLED = Symbol.for('web-cms.safe-console')

/** Makes console.error clean its text before it prints. Safe to call more than once. */
export function installSafeConsole(target: Pick<Console, 'error'> = console) {
  const original = target.error
  if (Object.hasOwn(original, INSTALLED)) return

  const safe = (...args: unknown[]) => original.apply(target, args.map(safeArgument))
  Object.defineProperty(safe, INSTALLED, { value: true })
  target.error = safe
}
