'use client'

// Last resort when the site layout itself fails, for example when Site Settings cannot be read.
// It is its own document without the site styles, so it has no data, no error details and no
// import from the site (PUB-F11-S10). The page is never blank.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', margin: 0, padding: '4rem 1rem' }}>
        <main style={{ maxWidth: '40rem', margin: '0 auto', textAlign: 'center' }}>
          <h1>Something didn’t go as planned.</h1>
          <p>We’re sorry, this page couldn’t be loaded. Please try again in a moment.</p>
          <button type="button" onClick={() => retry()}>
            Try again
          </button>
        </main>
      </body>
    </html>
  )
}
