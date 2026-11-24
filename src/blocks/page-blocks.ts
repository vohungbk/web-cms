import type { Block } from 'payload'

import { customLinkEditor } from '@/lib/rich-text-editor'
import {
  HERO_HEADING_MAX,
  HERO_SUBHEADING_MAX,
  validateHeroButtonLabel,
  validateHeroButtonLink,
  validateHeroHeading,
  validateHeroSubheading,
  validateImageWithTextHeading,
  validateImageWithTextText,
  validateRequiredImage,
  validateRichTextContent,
} from '@/lib/validation/page-blocks'

// The only block types an administrator can add to a page (CMS-F03 R4, F1 to F8). The fields of
// each block come with the stories that edit it (CMS-F03-S04 and later).
export const PAGE_BLOCKS: Block[] = [
  {
    slug: 'hero',
    labels: { singular: 'Hero', plural: 'Heroes' },
    fields: [
      {
        name: 'heading',
        type: 'text',
        required: true,
        validate: validateHeroHeading,
        admin: { description: `Up to ${HERO_HEADING_MAX} characters.` },
      },
      {
        name: 'subheading',
        type: 'textarea',
        validate: validateHeroSubheading,
        admin: { description: `Optional. Up to ${HERO_SUBHEADING_MAX} characters.` },
      },
      { name: 'image', type: 'upload', relationTo: 'media', label: 'Image' },
      {
        name: 'buttonLabel',
        type: 'text',
        label: 'Button label',
        validate: validateHeroButtonLabel,
        admin: { description: 'Optional. Set the button label and link together.' },
      },
      {
        name: 'buttonLink',
        type: 'text',
        label: 'Button link',
        validate: validateHeroButtonLink,
        admin: { description: 'A web address, email, phone, path such as /contact, or #anchor.' },
      },
    ],
  },
  {
    slug: 'richText',
    labels: { singular: 'Rich text', plural: 'Rich text' },
    fields: [
      {
        name: 'content',
        type: 'richText',
        required: true,
        editor: customLinkEditor,
        validate: validateRichTextContent,
      },
    ],
  },
  {
    slug: 'imageWithText',
    labels: { singular: 'Image with text', plural: 'Images with text' },
    fields: [
      // Shown only when the saved block lost its image because the file was deleted (CMS-F03 E1).
      {
        name: 'imageWarning',
        type: 'ui',
        admin: {
          components: { Field: '/components/DeletedImageWarning#DeletedImageWarning' },
        },
      },
      {
        name: 'image',
        type: 'upload',
        relationTo: 'media',
        required: true,
        validate: validateRequiredImage,
      },
      { name: 'heading', type: 'text', validate: validateImageWithTextHeading },
      {
        name: 'text',
        type: 'textarea',
        required: true,
        validate: validateImageWithTextText,
      },
      {
        name: 'imagePosition',
        type: 'select',
        label: 'Image position',
        required: true,
        defaultValue: 'left',
        options: [
          { label: 'Left', value: 'left' },
          { label: 'Right', value: 'right' },
        ],
      },
    ],
  },
  {
    slug: 'servicesList',
    labels: { singular: 'Services list', plural: 'Services lists' },
    fields: [],
  },
  {
    slug: 'featuredPosts',
    labels: { singular: 'Featured blog posts', plural: 'Featured blog posts' },
    fields: [],
  },
  { slug: 'cta', labels: { singular: 'Call to action', plural: 'Calls to action' }, fields: [] },
  {
    slug: 'testimonials',
    labels: { singular: 'Testimonials', plural: 'Testimonials' },
    fields: [],
  },
  {
    slug: 'contactDetails',
    labels: { singular: 'Contact details', plural: 'Contact details' },
    fields: [],
  },
]

export const PAGE_BLOCK_SLUGS: string[] = PAGE_BLOCKS.map((block) => block.slug)
