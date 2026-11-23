import type { SerializedAutoLinkNode, SerializedLinkNode } from '@payloadcms/richtext-lexical'
import type { JSXConverterArgs, JSXConverters } from '@payloadcms/richtext-lexical/react'

// Payload only rejects spaces in a link, so "javascript:..." would reach the public page. Only
// these targets get a link: web, email, phone, a path on this site, or an anchor.
const SAFE_URL = /^(?:https?:|mailto:|tel:|\/|#)/i

export const isSafeUrl = (url: string) => SAFE_URL.test(url.trim())

// Footer links are custom URLs only. A link that is not safe shows its text without a link.
const toLink = ({
  node,
  nodesToJSX,
}: JSXConverterArgs<SerializedLinkNode> | JSXConverterArgs<SerializedAutoLinkNode>) => {
  const children = nodesToJSX({ nodes: node.children })
  const { url, newTab } = node.fields
  if (!url || !isSafeUrl(url)) return <>{children}</>

  return (
    <a
      href={url}
      rel={newTab ? 'noopener noreferrer' : undefined}
      target={newTab ? '_blank' : undefined}
    >
      {children}
    </a>
  )
}

export const safeLinkConverters: JSXConverters<SerializedLinkNode | SerializedAutoLinkNode> = {
  link: toLink,
  autolink: toLink,
}
