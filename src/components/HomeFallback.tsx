import Link from 'next/link'

// Safe fallback while the Home page is missing or not published (PUB-F01 E3). No stack trace and
// no CMS content, so a fresh install still answers at "/".
export function HomeFallback() {
  return (
    <main className="mx-auto flex min-h-screen max-w-site flex-col justify-center gap-4 px-4 tablet:px-6 desktop:px-8">
      <h1 className="text-[2rem] leading-tight font-bold tablet:text-[2.75rem] desktop:text-[3.5rem]">
        Web CMS
      </h1>
      <p className="text-lg text-text-600">
        The foundation is running. Pages and content come in later features.
      </p>
      <Link
        href="/admin"
        className="w-fit rounded-control bg-primary-600 px-6 py-3 font-semibold text-white hover:bg-primary-700"
      >
        Go to admin
      </Link>
    </main>
  )
}
