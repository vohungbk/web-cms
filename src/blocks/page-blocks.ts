import type { Block } from 'payload'

import { customLinkEditor } from '@/lib/rich-text-editor'
import {
  EXPERIENCE_DESCRIPTION_MAX,
  EXPERIENCE_ORGANIZATION_MAX,
  EXPERIENCE_REQUIRED,
  EXPERIENCE_ROLE_MAX,
  SKILLS_REQUIRED,
  SKILL_GROUP_NAME_MAX,
  SKILL_NAME_MAX,
  validateExperienceDescription,
  validateExperienceEnd,
  validateExperienceOrganization,
  validateExperienceRole,
  validateExperienceStart,
  validateSkillGroupName,
  validateSkillName,
} from '@/lib/validation/profile-blocks'
import {
  CTA_TEXT_MAX,
  HERO_BUTTON_LABEL_MAX,
  HERO_HEADING_MAX,
  TESTIMONIALS_REQUIRED,
  TESTIMONIAL_NAME_MAX,
  TESTIMONIAL_QUOTE_MAX,
  TESTIMONIAL_ROLE_MAX,
  validateCtaButtonLabel,
  validateCtaButtonLink,
  validateCtaText,
  validateOptionalBlockHeading,
  validateTestimonialName,
  validateTestimonialQuote,
  validateTestimonialRole,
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

// The only block types an administrator can add to a page (CMS-F03 R4, F1 to F8).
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
        // Default call to action of the Home hero (PUB-F01 Q3). The administrator can change or clear it.
        defaultValue: 'Contact us',
        validate: validateHeroButtonLabel,
        admin: { description: 'Optional. Set the button label and link together.' },
      },
      {
        name: 'buttonLink',
        type: 'text',
        label: 'Button link',
        defaultValue: '/contact',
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
    fields: [
      {
        name: 'heading',
        type: 'text',
        validate: validateOptionalBlockHeading,
        admin: { description: `Optional. Up to ${HERO_HEADING_MAX} characters.` },
      },
      {
        name: 'mode',
        type: 'select',
        label: 'Services to show',
        required: true,
        defaultValue: 'all',
        options: [
          { label: 'All services', value: 'all' },
          { label: 'Featured services', value: 'featured' },
        ],
      },
    ],
  },
  {
    slug: 'featuredPosts',
    labels: { singular: 'Featured blog posts', plural: 'Featured blog posts' },
    fields: [
      {
        name: 'heading',
        type: 'text',
        validate: validateOptionalBlockHeading,
        admin: {
          description: `Optional. Up to ${HERO_HEADING_MAX} characters. The block shows the latest 3 published posts.`,
        },
      },
    ],
  },
  {
    slug: 'cta',
    labels: { singular: 'Call to action', plural: 'Calls to action' },
    fields: [
      {
        name: 'heading',
        type: 'text',
        required: true,
        validate: validateHeroHeading,
        admin: { description: `Up to ${HERO_HEADING_MAX} characters.` },
      },
      {
        name: 'text',
        type: 'textarea',
        validate: validateCtaText,
        admin: { description: `Optional. Up to ${CTA_TEXT_MAX} characters.` },
      },
      {
        name: 'buttonLabel',
        type: 'text',
        label: 'Button label',
        required: true,
        validate: validateCtaButtonLabel,
        admin: { description: `Up to ${HERO_BUTTON_LABEL_MAX} characters.` },
      },
      {
        name: 'buttonLink',
        type: 'text',
        label: 'Button link',
        required: true,
        validate: validateCtaButtonLink,
        admin: { description: 'A web address, email, phone, path such as /contact, or #anchor.' },
      },
    ],
  },
  {
    slug: 'testimonials',
    labels: { singular: 'Testimonials', plural: 'Testimonials' },
    fields: [
      {
        name: 'entries',
        type: 'array',
        required: true,
        minRows: 1,
        labels: { singular: 'Testimonial', plural: 'Testimonials' },
        admin: { description: TESTIMONIALS_REQUIRED },
        fields: [
          {
            name: 'quote',
            type: 'textarea',
            required: true,
            validate: validateTestimonialQuote,
            admin: { description: `Up to ${TESTIMONIAL_QUOTE_MAX} characters.` },
          },
          {
            name: 'name',
            type: 'text',
            required: true,
            validate: validateTestimonialName,
            admin: { description: `Up to ${TESTIMONIAL_NAME_MAX} characters.` },
          },
          {
            name: 'roleOrCompany',
            type: 'text',
            label: 'Role or company',
            validate: validateTestimonialRole,
            admin: { description: `Optional. Up to ${TESTIMONIAL_ROLE_MAX} characters.` },
          },
          // PRT-F05 Q1: optional. If the file is deleted from Media, the link clears itself and the
          // testimonial shows without a photo.
          {
            name: 'photo',
            type: 'upload',
            relationTo: 'media',
            label: 'Photo',
            admin: { description: 'Optional. Shown next to the name.' },
          },
        ],
      },
    ],
  },
  // PRT-F02: skills in named groups and work experience, for the Profile page.
  {
    slug: 'skills',
    labels: { singular: 'Skills', plural: 'Skills' },
    fields: [
      {
        name: 'heading',
        type: 'text',
        validate: validateOptionalBlockHeading,
        admin: { description: `Optional. Up to ${HERO_HEADING_MAX} characters.` },
      },
      {
        name: 'groups',
        type: 'array',
        labels: { singular: 'Group', plural: 'Groups' },
        // Optional in the form: a block with no group or no skill is simply left out of the page.
        admin: { description: SKILLS_REQUIRED },
        fields: [
          {
            name: 'name',
            type: 'text',
            required: true,
            validate: validateSkillGroupName,
            admin: { description: `Up to ${SKILL_GROUP_NAME_MAX} characters.` },
          },
          {
            name: 'skills',
            type: 'array',
            required: true,
            minRows: 1,
            labels: { singular: 'Skill', plural: 'Skills' },
            fields: [
              {
                name: 'name',
                type: 'text',
                required: true,
                validate: validateSkillName,
                admin: { description: `Up to ${SKILL_NAME_MAX} characters.` },
              },
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'experience',
    labels: { singular: 'Experience', plural: 'Experience' },
    fields: [
      {
        name: 'heading',
        type: 'text',
        validate: validateOptionalBlockHeading,
        admin: { description: `Optional. Up to ${HERO_HEADING_MAX} characters.` },
      },
      {
        name: 'entries',
        type: 'array',
        labels: { singular: 'Entry', plural: 'Entries' },
        admin: { description: `${EXPERIENCE_REQUIRED} The newest entry is shown first.` },
        fields: [
          {
            name: 'role',
            type: 'text',
            required: true,
            validate: validateExperienceRole,
            admin: { description: `Up to ${EXPERIENCE_ROLE_MAX} characters.` },
          },
          {
            name: 'organization',
            type: 'text',
            required: true,
            validate: validateExperienceOrganization,
            admin: { description: `Up to ${EXPERIENCE_ORGANIZATION_MAX} characters.` },
          },
          {
            name: 'startDate',
            type: 'date',
            label: 'Start date',
            required: true,
            validate: validateExperienceStart,
            admin: { date: { pickerAppearance: 'monthOnly', displayFormat: 'MMM yyyy' } },
          },
          {
            name: 'current',
            type: 'checkbox',
            label: 'Present',
            defaultValue: false,
            admin: { description: 'Tick when the role is still going on. No end date is needed.' },
          },
          {
            name: 'endDate',
            type: 'date',
            label: 'End date',
            validate: (value: unknown, { siblingData }: { siblingData: unknown }) =>
              validateExperienceEnd(
                value,
                siblingData as Parameters<typeof validateExperienceEnd>[1],
              ),
            admin: {
              date: { pickerAppearance: 'monthOnly', displayFormat: 'MMM yyyy' },
              condition: (_data: unknown, sibling: { current?: boolean }) => !sibling?.current,
            },
          },
          {
            name: 'description',
            type: 'textarea',
            required: true,
            validate: validateExperienceDescription,
            admin: { description: `Up to ${EXPERIENCE_DESCRIPTION_MAX} characters.` },
          },
        ],
      },
    ],
  },
  // No fields of its own: the values come from Site Settings (CMS-F03-S09).
  {
    slug: 'contactDetails',
    labels: { singular: 'Contact details', plural: 'Contact details' },
    fields: [],
  },
]

export const PAGE_BLOCK_SLUGS: string[] = PAGE_BLOCKS.map((block) => block.slug)
