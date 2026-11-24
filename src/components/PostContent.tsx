import { RichText } from '@payloadcms/richtext-lexical/react'

import { postConverters } from '@/lib/rich-text-post'
import type { Post } from '@/payload-types'

// Body of a post as the Figma Blog detail frames draw it (PUB-F05-S01): blocks 28 px apart, body
// text 16/26 in text-600, the opening paragraph 18/29 in text-900, headings 24/31 semibold (the
// design has one heading style for h2 to h4), bullet lists, and a quote with a 3 px primary bar.
// The frames show no alignment, numbered or check list, rule, inline code, link or inline image,
// so those use the same tokens. Long words wrap, an image never grows past the column and a code
// block scrolls inside itself, so the page never scrolls sideways (PUB-F05-S08).
const STYLE = [
  'flex min-w-0 flex-col gap-7 text-base leading-[1.625rem] text-text-600 [overflow-wrap:anywhere]',
  '[&>p:first-child]:text-lg [&>p:first-child]:leading-[1.8125rem] [&>p:first-child]:text-text-900',
  '[&_:is(h2,h3,h4)]:text-2xl [&_:is(h2,h3,h4)]:leading-[1.9375rem] [&_:is(h2,h3,h4)]:font-semibold [&_:is(h2,h3,h4)]:text-text-900',
  '[&_ul]:list-disc [&_ol]:list-decimal [&_:is(ul,ol)]:pl-5',
  '[&_li[role=checkbox]_input]:mr-2 [&_li[role=checkbox]_br]:hidden',
  '[&_blockquote]:border-l-[3px] [&_blockquote]:border-primary-600 [&_blockquote]:py-3 [&_blockquote]:pl-6 [&_blockquote]:text-2xl [&_blockquote]:leading-[1.9375rem] [&_blockquote]:font-semibold [&_blockquote]:text-text-900',
  '[&_hr]:border-border-200',
  '[&_code]:rounded-control [&_code]:bg-surface-50 [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.875em]',
  '[&_pre]:overflow-x-auto',
  '[&_a]:text-primary-600 [&_a]:underline [&_a:hover]:text-primary-700',
  '[&_img]:h-auto [&_img]:max-w-full',
].join(' ')

export function PostContent({ data }: { data: NonNullable<Post['content']> }) {
  return (
    <RichText
      className={STYLE}
      data={data}
      converters={({ defaultConverters }) => ({ ...defaultConverters, ...postConverters })}
    />
  )
}
