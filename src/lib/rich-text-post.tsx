import type {
  SerializedHeadingNode,
  SerializedParagraphNode,
  SerializedUploadNode,
} from '@payloadcms/richtext-lexical'
import type { JSXConverters } from '@payloadcms/richtext-lexical/react'

import { MediaImage } from '@/components/MediaImage'
import { safeLinkConverters } from '@/lib/safe-link-converter'
import { usableMedia } from '@/lib/usable-media'
import type { Media } from '@/payload-types'

// The editor lets the author align and indent a paragraph or a heading (PUB-F05-S01-AC03). The
// default converters drop both, so a post would not show as written. One indent step is 2.5 rem.
const ALIGNMENT: Record<string, string> = {
  left: 'text-left',
  start: 'text-start',
  center: 'text-center',
  right: 'text-right',
  end: 'text-end',
  justify: 'text-justify',
}
const INDENT_STEP_REM = 2.5

function blockProps(node: { format?: string | number; indent?: number }) {
  return {
    className: typeof node.format === 'string' ? ALIGNMENT[node.format] : undefined,
    style: node.indent ? { marginInlineStart: `${node.indent * INDENT_STEP_REM}rem` } : undefined,
  }
}

const paragraph: JSXConverters<SerializedParagraphNode> = {
  paragraph: ({ node, nodesToJSX }) => {
    const children = nodesToJSX({ nodes: node.children })
    return <p {...blockProps(node)}>{children?.length ? children : <br />}</p>
  },
}

// The page title is the only h1, so a heading saved as h1 shows as an h2 (PUB-F10-S05-AC02).
const heading: JSXConverters<SerializedHeadingNode> = {
  heading: ({ node, nodesToJSX }) => {
    const Tag = node.tag === 'h1' ? 'h2' : node.tag
    return <Tag {...blockProps(node)}>{nodesToJSX({ nodes: node.children })}</Tag>
  },
}

// An image in the content goes through next/image like every other public image, so the original
// file is never sent and it never grows past the column. Another kind of file shows as a link.
const upload: JSXConverters<SerializedUploadNode> = {
  upload: ({ node }) => {
    // Payload fills in the media item of an upload node when the post is read with depth 1.
    const doc = node.value as number | Media
    const image = usableMedia(doc)
    if (image?.mimeType?.startsWith('image')) {
      const alt = node.fields && 'alt' in node.fields ? String(node.fields.alt ?? '') : ''
      return (
        <MediaImage
          media={{ ...image, alt: alt || image.alt, caption: null }}
          sizes="(min-width: 1024px) 680px, 100vw"
        />
      )
    }
    if (typeof doc === 'object' && doc.url && doc.filename) {
      return (
        <a href={doc.url} rel="noopener noreferrer">
          {doc.filename}
        </a>
      )
    }
    return null
  },
}

// Converters of a post: aligned and indented blocks, links that are safe, images that fit, and
// nothing for a node the page cannot show (the default shows the words "unknown node").
export const postConverters: JSXConverters = {
  ...safeLinkConverters,
  ...paragraph,
  ...heading,
  ...upload,
  unknown: () => null,
}
