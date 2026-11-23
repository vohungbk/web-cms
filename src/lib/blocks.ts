// A page can have at most 30 blocks (CMS-F03 E2, Q5).
export const MAX_BLOCKS = 30

export const BLOCK_LIMIT_MESSAGE = `A page can have at most ${MAX_BLOCKS} blocks.`
export const NO_BLOCKS_MESSAGE = 'No blocks yet. Use Add Block to start building this page.'
export const UNKNOWN_BLOCKS_MESSAGE =
  'This page has blocks of a type that no longer exists. They are not shown on the page.'

type WithBlockType = { blockType?: string | null }

/** Keeps the stored order and drops blocks of a type that no longer exists (CMS-F03 E4, R7). */
export function keepKnownBlocks<T extends WithBlockType>(
  blocks: readonly T[] | null | undefined,
  knownTypes: readonly string[],
) {
  return (blocks ?? []).filter(
    (block) => typeof block.blockType === 'string' && knownTypes.includes(block.blockType),
  )
}
