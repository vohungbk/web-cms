import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// PUB-F12-S05: client code is shipped only where interaction needs it (docs/rendering.md).
const SRC = path.resolve(__dirname, '../../src')

const PUBLIC = [
  'app/(frontend)/error.tsx',
  'app/global-error.tsx',
  'components/ContactForm.tsx',
  'components/MainMenu.tsx',
]
const ADMIN = [
  'components/CancelButton.tsx',
  'components/DeletedImageWarning.tsx',
  'components/DiscardChangesButton.tsx',
  'components/LayoutField.tsx',
  'components/MediaSaveRedirect.tsx',
  'components/MediaUpload.tsx',
  'components/PreviewButtonWithHint.tsx',
  'components/SlugField.tsx',
]

const sourceFiles = () =>
  readdirSync(SRC, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !file.startsWith('migrations'))
    .map((file) => file.split(path.sep).join('/'))

describe('client components (PUB-F12-S05)', () => {
  const clientFiles = sourceFiles()
    .filter((file) => /^\s*['"]use client['"]/.test(readFileSync(path.join(SRC, file), 'utf8')))
    .sort()

  it('should ship client code only in the listed components, so public pages stay light (AC01, AC02)', () => {
    expect(clientFiles).toEqual([...PUBLIC, ...ADMIN].sort())
  })
})
