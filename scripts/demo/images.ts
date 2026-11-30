import sharp from 'sharp'

// Demo images are drawn here, not downloaded. Every file is an original abstract illustration made
// from simple shapes, so there is nothing to license, no external link that can break, and the
// result is the same on every run. They are demo assets and are labelled as such in Media.
type Palette = { a: string; b: string; accent: string; soft: string; ink: string }

export const PALETTES = {
  indigo: { a: '#1e1b4b', b: '#4338ca', accent: '#fbbf24', soft: '#e0e7ff', ink: '#312e81' },
  teal: { a: '#042f2e', b: '#0f766e', accent: '#f472b6', soft: '#ccfbf1', ink: '#134e4a' },
  coral: { a: '#4c0519', b: '#be123c', accent: '#fcd34d', soft: '#ffe4e6', ink: '#881337' },
  sky: { a: '#082f49', b: '#0369a1', accent: '#a3e635', soft: '#e0f2fe', ink: '#0c4a6e' },
  amber: { a: '#431407', b: '#c2410c', accent: '#38bdf8', soft: '#ffedd5', ink: '#7c2d12' },
  violet: { a: '#2e1065', b: '#7c3aed', accent: '#34d399', soft: '#ede9fe', ink: '#4c1d95' },
  slate: { a: '#0f172a', b: '#334155', accent: '#fb923c', soft: '#e2e8f0', ink: '#1e293b' },
  emerald: { a: '#022c22', b: '#047857', accent: '#facc15', soft: '#d1fae5', ink: '#064e3b' },
} satisfies Record<string, Palette>
export type PaletteName = keyof typeof PALETTES

// Small seeded generator, so the same name always gives the same picture.
function random(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
type Rand = () => number

const rect = (x: number, y: number, w: number, h: number, fill: string, r = 12, opacity = 1) =>
  `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${r}" fill="${fill}" opacity="${opacity}"/>`
const circle = (x: number, y: number, r: number, fill: string, opacity = 1) =>
  `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${fill}" opacity="${opacity}"/>`
const line = (points: Array<[number, number]>, stroke: string, width = 6, opacity = 1) =>
  `<polyline points="${points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`
const star = (cx: number, cy: number, size: number, fill: string, opacity = 1) => {
  const inner = size * 0.22
  const points = [
    [cx, cy - size],
    [cx + inner, cy - inner],
    [cx + size, cy],
    [cx + inner, cy + inner],
    [cx, cy + size],
    [cx - inner, cy + inner],
    [cx - size, cy],
    [cx - inner, cy - inner],
  ]
  return `<polygon points="${points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}" fill="${fill}" opacity="${opacity}"/>`
}

type Motif = (w: number, h: number, rand: Rand, p: Palette, variant: number) => string

// A window with a title bar. Most motifs draw their screens inside one.
const windowFrame = (x: number, y: number, w: number, h: number, p: Palette) =>
  rect(x, y, w, h, '#ffffff', 22, 0.97) +
  rect(x, y, w, 52, p.soft, 22) +
  rect(x, y + 30, w, 22, p.soft, 0) +
  [0, 1, 2].map((i) => circle(x + 34 + i * 26, y + 26, 7, [p.b, p.accent, p.ink][i], 0.8)).join('')

const dashboard: Motif = (w, h, rand, p, variant) => {
  const x = w * 0.12
  const y = h * 0.14
  const fw = w * 0.76
  const fh = h * 0.72
  const cardW = (fw - 120) / 3
  const cards = [0, 1, 2]
    .map((i) => rect(x + 40 + i * (cardW + 20), y + 90, cardW, 110, p.soft, 14))
    .join('')
  const points: Array<[number, number]> = Array.from({ length: 9 }, (_, i) => [
    x + 60 + (i * (fw * 0.5)) / 8,
    y + fh - 80 - rand() * 150 - i * 6,
  ])
  const bars = Array.from({ length: 6 }, (_, i) => {
    const bh = 40 + rand() * 140
    return rect(x + fw * 0.64 + i * 46, y + fh - 50 - bh, 28, bh, i % 2 ? p.b : p.accent, 8)
  }).join('')
  const side = variant ? '' : rect(x, y + 52, 70, fh - 52, p.ink, 0, 0.9)
  return windowFrame(x, y, fw, fh, p) + side + cards + line(points, p.b, 8) + bars
}

const calendar: Motif = (w, h, rand, p) => {
  const x = w * 0.14
  const y = h * 0.14
  const fw = w * 0.72
  const fh = h * 0.72
  let cells = ''
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 7; col++) {
      const on = rand() > 0.72
      cells += rect(x + 40 + col * 74, y + 100 + row * 70, 58, 54, on ? p.b : p.soft, 12)
    }
  }
  const slots = [0, 1, 2, 3]
    .map((i) => rect(x + fw - 270, y + 100 + i * 78, 230, 60, i === 1 ? p.accent : p.soft, 14))
    .join('')
  return windowFrame(x, y, fw, fh, p) + cells + slots
}

const storefront: Motif = (w, h, rand, p) => {
  const x = w * 0.1
  const y = h * 0.12
  const fw = w * 0.8
  const fh = h * 0.76
  const tileW = (fw - 100) / 4
  let tiles = ''
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const tx = x + 25 + col * (tileW + 17)
      const ty = y + 90 + row * 250
      tiles +=
        rect(tx, ty, tileW, 170, p.soft, 14) +
        circle(
          tx + tileW / 2,
          ty + 85,
          22 + rand() * 30,
          [p.b, p.accent, p.ink][(row + col) % 3],
          0.85,
        ) +
        rect(tx, ty + 184, tileW * 0.7, 14, p.ink, 7, 0.55) +
        rect(tx, ty + 208, tileW * 0.4, 14, p.b, 7, 0.8)
    }
  }
  return windowFrame(x, y, fw, fh, p) + tiles + rect(x + fw - 150, y + 14, 110, 26, p.accent, 13)
}

const listings: Motif = (w, h, rand, p) => {
  const x = w * 0.1
  const y = h * 0.12
  const fw = w * 0.8
  const fh = h * 0.76
  let houses = ''
  for (let i = 0; i < 3; i++) {
    const hx = x + 30 + i * 250
    const hy = y + 90 + (i % 2) * 40
    houses +=
      rect(hx, hy, 220, 150, p.soft, 14) +
      `<polygon points="${hx + 40},${hy + 100} ${hx + 110},${hy + 40} ${hx + 180},${hy + 100}" fill="${p.b}"/>` +
      rect(hx + 60, hy + 100, 100, 40, p.ink, 4, 0.8) +
      rect(hx, hy + 165, 150, 14, p.ink, 7, 0.55) +
      rect(hx, hy + 190, 90, 14, p.accent, 7)
  }
  const mapX = x + 800
  const pins = Array.from({ length: 5 }, () =>
    circle(mapX + 30 + rand() * 150, y + 130 + rand() * 280, 12, p.accent),
  ).join('')
  return (
    windowFrame(x, y, fw, fh, p) +
    houses +
    rect(mapX, y + 80, Math.max(fw - 830, 140), fh - 110, p.soft, 16) +
    pins
  )
}

const logistics: Motif = (w, h, rand, p) => {
  const nodes: Array<[number, number]> = Array.from({ length: 7 }, (_, i) => [
    w * 0.12 + (i * w * 0.76) / 6,
    h * 0.2 + rand() * h * 0.6,
  ])
  const routes =
    line(nodes, p.accent, 6, 0.9) + line(nodes.slice().reverse().slice(1, 6), p.soft, 3, 0.5)
  const dots = nodes
    .map(([nx, ny], i) => circle(nx, ny, i % 3 === 0 ? 26 : 16, i % 2 ? p.soft : p.accent))
    .join('')
  const panel = rect(w * 0.08, h * 0.74, w * 0.84, h * 0.17, '#ffffff', 20, 0.95)
  const statuses = [0, 1, 2, 3, 4]
    .map((i) =>
      rect(
        w * 0.11 + i * (w * 0.16),
        h * 0.78,
        w * 0.12,
        h * 0.09,
        [p.soft, p.accent, p.soft, p.b, p.soft][i],
        12,
      ),
    )
    .join('')
  return routes + dots + panel + statuses
}

const siteBuilder: Motif = (w, h, rand, p, variant) => {
  const x = w * 0.1
  const y = h * 0.12
  const fw = w * 0.8
  const fh = h * 0.76
  const hero =
    rect(x + 40, y + 80, fw * 0.62, 190, p.b, 16) +
    rect(x + 70, y + 120, 280, 20, '#ffffff', 10, 0.9) +
    rect(x + 70, y + 156, 200, 14, '#ffffff', 7, 0.6) +
    rect(x + 70, y + 200, 120, 36, p.accent, 18)
  const columns = [0, 1, 2]
    .map((i) =>
      rect(
        x + 40 + i * ((fw * 0.62 - 40) / 3 + 20),
        y + 300,
        (fw * 0.62 - 40) / 3,
        150 + rand() * 20,
        p.soft,
        14,
      ),
    )
    .join('')
  const panel = variant
    ? ''
    : rect(x + fw * 0.62 + 70, y + 80, fw * 0.38 - 110, fh - 120, p.soft, 16) +
      [0, 1, 2, 3, 4]
        .map((i) => rect(x + fw * 0.62 + 95, y + 110 + i * 70, fw * 0.38 - 160, 44, '#ffffff', 10))
        .join('')
  return windowFrame(x, y, fw, fh, p) + hero + columns + panel
}

const network: Motif = (w, h, rand, p, variant) => {
  const nodes: Array<[number, number]> = Array.from({ length: 9 + variant * 3 }, () => [
    w * 0.1 + rand() * w * 0.8,
    h * 0.12 + rand() * h * 0.76,
  ])
  const links = nodes
    .map(([ax, ay], i) => {
      const [bx, by] = nodes[(i * 3 + 1) % nodes.length]
      return line(
        [
          [ax, ay],
          [bx, by],
        ],
        p.soft,
        3,
        0.55,
      )
    })
    .join('')
  const dots = nodes
    .map(([nx, ny], i) =>
      circle(nx, ny, 14 + (i % 3) * 8, i % 4 === 0 ? p.accent : '#ffffff', i % 4 === 0 ? 1 : 0.9),
    )
    .join('')
  const code = [0, 1, 2, 3, 4]
    .map((i) => rect(w * 0.06, h * 0.7 + i * 26, 140 + rand() * 200, 12, '#ffffff', 6, 0.35))
    .join('')
  return links + dots + code
}

const stack: Motif = (w, h, rand, p) => {
  const layers = [0, 1, 2, 3, 4]
  return layers
    .map((i) => {
      const lw = w * (0.5 - i * 0.03)
      const lx = (w - lw) / 2 + (rand() - 0.5) * 30
      const ly = h * 0.2 + i * h * 0.13
      return (
        rect(lx, ly, lw, h * 0.1, [p.soft, p.b, p.accent, p.soft, p.ink][i], 20, 0.95) +
        rect(lx + 28, ly + h * 0.04, lw * 0.3, 14, '#ffffff', 7, 0.7)
      )
    })
    .join('')
}

const gauge: Motif = (w, h, rand, p) => {
  const cx = w * 0.36
  const cy = h * 0.58
  const r = h * 0.3
  const arc = (from: number, to: number, color: string) => {
    const a0 = Math.PI * (1 + from)
    const a1 = Math.PI * (1 + to)
    return `<path d="M ${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A ${r} ${r} 0 ${to - from > 1 ? 1 : 0} 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)}" fill="none" stroke="${color}" stroke-width="34" stroke-linecap="round"/>`
  }
  const bars = Array.from({ length: 7 }, (_, i) => {
    const bh = 60 + (i + 1) * 28 + rand() * 30
    return rect(w * 0.62 + i * 52, h * 0.78 - bh, 34, bh, i === 6 ? p.accent : p.soft, 8, 0.95)
  }).join('')
  return arc(0, 1, p.soft) + arc(0, 0.86, p.accent) + circle(cx, cy, 14, '#ffffff') + bars
}

const phones: Motif = (w, h, rand, p) => {
  const frame = (x: number, y: number, pw: number, ph: number, tint: string) =>
    rect(x, y, pw, ph, '#ffffff', 34, 0.97) +
    rect(x + 22, y + 60, pw - 44, 120, tint, 16) +
    [0, 1, 2]
      .map((i) => rect(x + 22, y + 200 + i * 54, pw - 44 - rand() * 60, 28, p.soft, 10))
      .join('') +
    rect(x + 22, y + ph - 90, pw - 44, 50, p.accent, 25)
  return (
    frame(w * 0.14, h * 0.1, 300, h * 0.8, p.b) +
    frame(w * 0.4, h * 0.2, 300, h * 0.8, p.soft) +
    frame(w * 0.66, h * 0.06, 300, h * 0.8, p.ink)
  )
}

const roadmap: Motif = (w, h, _rand, p) => {
  const steps = [0, 1, 2, 3, 4]
  const stairs = steps
    .map((i) =>
      rect(
        w * 0.1 + i * w * 0.165,
        h * 0.74 - i * h * 0.1,
        w * 0.15,
        h * 0.16 + i * h * 0.1,
        [p.soft, p.soft, p.b, p.b, p.accent][i],
        16,
        0.95,
      ),
    )
    .join('')
  const path = line(
    steps.map((i) => [w * 0.175 + i * w * 0.165, h * 0.68 - i * h * 0.1 - 40]),
    '#ffffff',
    5,
    0.7,
  )
  const marks = steps
    .map((i) =>
      circle(
        w * 0.175 + i * w * 0.165,
        h * 0.68 - i * h * 0.1 - 40,
        16,
        i === 4 ? p.accent : '#ffffff',
      ),
    )
    .join('')
  return stairs + path + marks
}

const redesign: Motif = (w, h, rand, p) => {
  const half = (x: number, messy: boolean) =>
    rect(x, h * 0.16, w * 0.38, h * 0.68, '#ffffff', 20, 0.96) +
    Array.from({ length: 5 }, (_, i) =>
      rect(
        x + 28 + (messy ? rand() * 40 : 0),
        h * 0.22 + i * 90,
        (w * 0.38 - 56) * (messy ? 0.4 + rand() * 0.5 : 0.9),
        messy ? 26 : 44,
        messy ? p.soft : i === 0 ? p.b : p.soft,
        messy ? 6 : 14,
      ),
    ).join('')
  return (
    half(w * 0.08, true) +
    half(w * 0.54, false) +
    line(
      [
        [w * 0.47, h * 0.5],
        [w * 0.53, h * 0.5],
      ],
      p.accent,
      10,
    )
  )
}

const heroStar: Motif = (w, h, rand, p) => {
  const rings = [0.5, 0.36, 0.24]
    .map(
      (s) =>
        `<circle cx="${w * 0.62}" cy="${h * 0.48}" r="${h * s}" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.2"/>`,
    )
    .join('')
  const dots = Array.from({ length: 26 }, () =>
    star(rand() * w, rand() * h, 4 + rand() * 9, '#ffffff', 0.25 + rand() * 0.5),
  ).join('')
  const cards =
    rect(w * 0.1, h * 0.58, 330, 150, '#ffffff', 22, 0.95) +
    rect(w * 0.1 + 28, h * 0.58 + 30, 190, 16, p.ink, 8, 0.8) +
    rect(w * 0.1 + 28, h * 0.58 + 62, 250, 12, p.soft, 6) +
    rect(w * 0.1 + 28, h * 0.58 + 90, 120, 30, p.accent, 15)
  return rings + dots + star(w * 0.62, h * 0.48, h * 0.34, p.accent) + cards
}

const portraits: Motif = (w, h, rand, p) =>
  circle(w * 0.5, h * 0.4, h * 0.2, p.soft, 0.95) +
  `<path d="M ${w * 0.2} ${h} Q ${w * 0.5} ${h * 0.5} ${w * 0.8} ${h} Z" fill="${p.soft}" opacity="0.95"/>` +
  star(w * 0.82 - rand() * 20, h * 0.18, 26, p.accent)

const MOTIFS = {
  dashboard,
  calendar,
  storefront,
  listings,
  logistics,
  siteBuilder,
  network,
  stack,
  gauge,
  phones,
  roadmap,
  redesign,
  heroStar,
  portraits,
}
export type MotifName = keyof typeof MOTIFS

export type ImageSpec = {
  motif: MotifName
  palette: PaletteName
  width?: number
  height?: number
  // Different numbers give a different picture of the same motif.
  variant?: number
}

const hash = (value: string) =>
  [...value].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7)

/** Draws one demo image as a JPEG. `name` seeds the picture, so a name always gives the same file. */
export async function drawImage(name: string, spec: ImageSpec): Promise<Buffer> {
  const { motif, palette, width = 1600, height = 900, variant = 0 } = spec
  const p = PALETTES[palette]
  const rand = random(hash(name))
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.a}"/><stop offset="1" stop-color="${p.b}"/></linearGradient></defs>
<rect width="${width}" height="${height}" fill="url(#bg)"/>
${circle(width * 0.9, height * 0.1, height * 0.35, '#ffffff', 0.05)}${circle(width * 0.05, height * 0.95, height * 0.3, '#ffffff', 0.06)}
${MOTIFS[motif](width, height, rand, p, variant)}
</svg>`
  return sharp(Buffer.from(svg)).jpeg({ quality: 82, mozjpeg: true }).toBuffer()
}

/** The studio mark: a four-pointed star on a rounded square. A PNG, so the corners stay clear. */
export async function drawLogo(): Promise<Buffer> {
  const p = PALETTES.indigo
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.a}"/><stop offset="1" stop-color="${p.b}"/></linearGradient></defs>
<rect width="512" height="512" rx="112" fill="url(#bg)"/>${star(256, 256, 170, p.accent)}${circle(256, 256, 26, p.a)}
</svg>`
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer()
}
