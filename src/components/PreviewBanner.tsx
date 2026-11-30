import { TOUCH_TARGET } from '@/lib/link-styles'
import { isPreviewing } from '@/lib/preview'
import { PREVIEW_EXIT_PATH } from '@/lib/preview-item'

// Tells the administrator the page is a draft preview (CMS-F10-S02). It sits at the very top, above
// the header, so it is in view when the page opens, and it is never drawn for visitors. Close turns
// Draft Mode off and returns to the editor (CMS-F10-S05).
export async function PreviewBanner() {
  if (!(await isPreviewing())) return null
  return (
    <div data-testid="preview-banner" className="border-b border-border-200 bg-primary-50 px-4">
      <div className="mx-auto flex max-w-site flex-col gap-1 py-2 text-sm leading-5 tablet:flex-row tablet:items-center tablet:justify-between tablet:gap-4">
        <p>
          <strong className="font-semibold">Preview:</strong> this is the last saved draft. Visitors
          cannot see it.
        </p>
        <form action={PREVIEW_EXIT_PATH} method="post">
          <button
            type="submit"
            className={`${TOUCH_TARGET} cursor-pointer font-semibold text-primary-600 hover:underline`}
          >
            Close preview
          </button>
        </form>
      </div>
    </div>
  )
}
