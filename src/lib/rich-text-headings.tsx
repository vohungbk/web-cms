import type { SerializedHeadingNode } from '@payloadcms/richtext-lexical'
import type { JSXConverters } from '@payloadcms/richtext-lexical/react'

// The page title is the only h1 (PUB-F10-S05-AC02). The editor offers H2 to H4 only, and content
// saved earlier with an H1 shows as an h2, so a page never has two h1.
export const headingConverters: JSXConverters<SerializedHeadingNode> = {
  heading: ({ node, nodesToJSX }) => {
    const Tag = node.tag === 'h1' ? 'h2' : node.tag
    return <Tag>{nodesToJSX({ nodes: node.children })}</Tag>
  },
}
