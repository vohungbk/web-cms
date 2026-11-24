import { LinkFeature, lexicalEditor } from '@payloadcms/richtext-lexical'

// Links in rich text are custom URLs only, so the public page never has to look up a document.
export const customLinkEditor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...defaultFeatures.filter((feature) => feature.key !== 'link'),
    LinkFeature({ enabledCollections: [] }),
  ],
})
