// One log line for an error that no code handled (PUB-F11-S05). No message, stack or query string:
// they can hold a connection string or personal data. The digest links the line to the error id
// of Next.js.
type RequestInfo = { path: string; method: string }
type ErrorContext = { routePath: string; routeType: string }

const text = (value: unknown) => (typeof value === 'string' ? value : undefined)

export function describeRequestError(
  error: unknown,
  request: RequestInfo,
  context: ErrorContext,
): string {
  const details =
    typeof error === 'object' && error !== null ? (error as Record<string, unknown>) : {}
  const fields = {
    error: error instanceof Error ? error.name : 'UnknownError',
    code: text(details.code),
    digest: text(details.digest),
    method: request.method,
    path: request.path.split('?')[0],
    route: context.routePath,
    type: context.routeType,
  }
  const parts = Object.entries(fields).flatMap(([key, value]) => (value ? [`${key}=${value}`] : []))
  return `[server-error] ${parts.join(' ')}`
}
