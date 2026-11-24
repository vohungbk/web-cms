import { RichText } from '@payloadcms/richtext-lexical/react'

import { MediaImage } from '@/components/MediaImage'
import { PAGE_BLOCK_SLUGS } from '@/blocks/page-blocks'
import { keepKnownBlocks } from '@/lib/blocks'
import { isSafeUrl, safeLinkConverters } from '@/lib/safe-link-converter'
import { usableMedia } from '@/lib/usable-media'
import type { Page } from '@/payload-types'

const HEADING = 'text-[28px] leading-tight font-bold'

type Block = NonNullable<Page['layout']>[number]
type BlockOf<T extends Block['blockType']> = Extract<Block, { blockType: T }>

// Minimal markup only: the look of each block belongs to PUB-F08. An image that was deleted or has
// no file is left out (CMS-F03 E1).
function Hero({ block }: { block: BlockOf<'hero'> }) {
  const image = usableMedia(block.image)
  const { buttonLabel, buttonLink } = block
  return (
    <>
      <h2 className={HEADING}>{block.heading}</h2>
      {block.subheading && <p className="text-text-600">{block.subheading}</p>}
      {image && <MediaImage media={image} />}
      {buttonLabel && buttonLink && isSafeUrl(buttonLink) && (
        <a href={buttonLink} className="text-primary-600 hover:underline">
          {buttonLabel}
        </a>
      )}
    </>
  )
}

function ImageWithText({ block }: { block: BlockOf<'imageWithText'> }) {
  const image = usableMedia(block.image)
  return (
    <div
      data-image-position={block.imagePosition}
      className={`flex flex-col gap-6 tablet:items-center ${
        block.imagePosition === 'right' ? 'tablet:flex-row-reverse' : 'tablet:flex-row'
      }`}
    >
      {image && (
        <div className="tablet:w-1/2">
          <MediaImage media={image} />
        </div>
      )}
      <div className="tablet:flex-1">
        {block.heading && <h2 className={HEADING}>{block.heading}</h2>}
        <p>{block.text}</p>
      </div>
    </div>
  )
}

function BlockContent({ block }: { block: Block }) {
  switch (block.blockType) {
    case 'hero':
      return <Hero block={block} />
    case 'richText':
      return (
        <RichText
          data={block.content}
          converters={({ defaultConverters }) => ({ ...defaultConverters, ...safeLinkConverters })}
        />
      )
    case 'imageWithText':
      return <ImageWithText block={block} />
    default:
      return null
  }
}

// Shows the blocks in the stored order (CMS-F03 R7). A block of a type that no longer exists is
// skipped, so old data never breaks the page (E4).
export function BlockRenderer({ blocks }: { blocks: Page['layout'] }) {
  return (
    <>
      {keepKnownBlocks(blocks, PAGE_BLOCK_SLUGS).map((block) => (
        <section key={block.id} data-block-type={block.blockType} className="py-8">
          <BlockContent block={block} />
        </section>
      ))}
    </>
  )
}
