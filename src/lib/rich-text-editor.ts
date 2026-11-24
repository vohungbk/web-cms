import { HeadingFeature, LinkFeature, lexicalEditor } from '@payloadcms/richtext-lexical'

// The page title is the only h1, so the editor offers H2 to H4 only (PUB-F10-S05-AC02).
const headings = HeadingFeature({ enabledHeadingSizes: ['h2', 'h3', 'h4'] })

// Editor used by every rich text field that has no editor of its own (the post content).
export const defaultRichTextEditor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...defaultFeatures.filter((feature) => feature.key !== 'heading'),
    headings,
  ],
})

// Links in rich text are custom URLs only, so the public page never has to look up a document.
export const customLinkEditor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...defaultFeatures.filter((feature) => feature.key !== 'link' && feature.key !== 'heading'),
    LinkFeature({ enabledCollections: [] }),
    headings,
  ],
})
