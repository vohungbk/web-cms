// A page can have at most 30 blocks (CMS-F03 E2, Q5).
export const MAX_BLOCKS = 30

export const BLOCK_LIMIT_MESSAGE = `A page can have at most ${MAX_BLOCKS} blocks.`
export const NO_BLOCKS_MESSAGE = 'No blocks yet. Use Add Block to start building this page.'
export const UNKNOWN_BLOCKS_MESSAGE =
  'This page has blocks of a type that no longer exists. They are not shown on the page.'

type WithBlockType = { blockType?: string | null }

type RichTextNode = { type?: string; text?: string; children?: RichTextNode[] }

/** True when the editor content has no text, only empty paragraphs (PUB-F08-S02-AC03). */
export function isEmptyRichText(content: { root?: { children?: unknown[] } } | null | undefined) {
  const nodes = (content?.root?.children ?? []) as RichTextNode[]
  return nodes.every(
    (node) =>
      node.type === 'paragraph' &&
      (node.children ?? []).every((child) => child.type === 'text' && !child.text?.trim()),
  )
}

/** Keeps the stored order and drops blocks of a type that no longer exists (CMS-F03 E4, R7). */
export function keepKnownBlocks<T extends WithBlockType>(
  blocks: readonly T[] | null | undefined,
  knownTypes: readonly string[],
) {
  return (blocks ?? []).filter(
    (block) => typeof block.blockType === 'string' && knownTypes.includes(block.blockType),
  )
}

type Filled = string | null | undefined
const blank = (value: Filled) => !value?.trim()

type RenderableBlock = WithBlockType & {
  heading?: Filled
  text?: Filled
  buttonLabel?: Filled
  buttonLink?: Filled
  entries?: Array<{ quote?: Filled; name?: Filled }> | null
}

// Fields a block cannot be shown without (PUB-F08-S12-AC02). A deleted image is not here: the block
// stays and only the image is left out (CMS-F03 E1).
const REQUIRED_FIELDS: Record<string, Array<'heading' | 'text' | 'buttonLabel' | 'buttonLink'>> = {
  hero: ['heading'],
  imageWithText: ['text'],
  cta: ['heading', 'buttonLabel', 'buttonLink'],
}

/** The first required field a block lacks, or null when the block has all its data. */
export function missingField(block: RenderableBlock) {
  const required = REQUIRED_FIELDS[block.blockType ?? ''] ?? []
  return required.find((field) => blank(block[field])) ?? null
}

/** A testimonial entry without a quote or a name is left out; the block hides when none is left. */
export function keepCompleteEntries<T extends { quote?: Filled; name?: Filled }>(
  entries: readonly T[] | null | undefined,
) {
  return (entries ?? []).filter((entry) => !blank(entry.quote) && !blank(entry.name))
}
