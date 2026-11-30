// Small builder for the editor content (Lexical JSON) of the demo records. Only the node types
// that the CMS editor offers are used: paragraph, H2 to H4, lists and custom links.
type Link = { link: string; text: string }
type Inline = string | Link

const text = (value: string) => ({
  type: 'text',
  version: 1,
  text: value,
  format: 0,
  detail: 0,
  mode: 'normal',
  style: '',
})

const inline = (part: Inline) =>
  typeof part === 'string'
    ? text(part)
    : {
        type: 'link',
        version: 3,
        format: '' as const,
        indent: 0,
        direction: 'ltr' as const,
        fields: { url: part.link, newTab: false, linkType: 'custom' },
        children: [text(part.text)],
      }

const base = { version: 1, format: '' as const, indent: 0, direction: 'ltr' as const }

export const p = (...parts: Inline[]) => ({
  type: 'paragraph',
  ...base,
  textFormat: 0,
  textStyle: '',
  children: parts.map(inline),
})

const heading = (tag: 'h2' | 'h3' | 'h4') => (value: string) => ({
  type: 'heading',
  tag,
  ...base,
  children: [text(value)],
})
export const h2 = heading('h2')
export const h3 = heading('h3')

const list = (listType: 'bullet' | 'number', items: Inline[][]) => ({
  type: 'list',
  listType,
  start: 1,
  tag: listType === 'bullet' ? 'ul' : 'ol',
  ...base,
  children: items.map((parts, index) => ({
    type: 'listitem',
    value: index + 1,
    ...base,
    children: parts.map(inline),
  })),
})
// Each item is one string, or a list of parts when it holds a link.
export const ul = (...items: Array<Inline | Inline[]>) =>
  list(
    'bullet',
    items.map((item) => (Array.isArray(item) ? item : [item])),
  )
export const ol = (...items: Array<Inline | Inline[]>) =>
  list(
    'number',
    items.map((item) => (Array.isArray(item) ? item : [item])),
  )

type Node = ReturnType<typeof p | typeof h2 | typeof ul>
export const doc = (...children: Node[]) => ({
  root: {
    type: 'root',
    version: 1,
    format: '' as const,
    indent: 0,
    direction: 'ltr' as const,
    children,
  },
})

// The public page renderer draws lists inside page and service text without bullets or numbers (only
// posts and projects style them). These helpers write each item as its own paragraph with a visible
// marker, so the list reads as a list on every page.
export const bullets = (...items: Array<Inline | Inline[]>) =>
  items.map((item) => p('\u2022 ', ...(Array.isArray(item) ? item : [item])))
export const steps = (...items: Array<Inline | Inline[]>) =>
  items.map((item, index) => p(`${index + 1}. `, ...(Array.isArray(item) ? item : [item])))
