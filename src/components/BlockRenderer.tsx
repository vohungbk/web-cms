import { PAGE_BLOCK_SLUGS } from '@/blocks/page-blocks'
import { keepKnownBlocks } from '@/lib/blocks'
import type { Page } from '@/payload-types'

// Shows the blocks in the stored order (CMS-F03 R7). A block of a type that no longer exists is
// skipped, so old data never breaks the page (E4). The look of each block belongs to PUB-F08.
export function BlockRenderer({ blocks }: { blocks: Page['layout'] }) {
  return (
    <>
      {keepKnownBlocks(blocks, PAGE_BLOCK_SLUGS).map((block) => (
        <section key={block.id} data-block-type={block.blockType} />
      ))}
    </>
  )
}
