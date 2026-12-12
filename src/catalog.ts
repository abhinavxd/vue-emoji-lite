import { normalize } from './words.mjs'
import data from './data.json'

export type Item = [glyph: string, name: string, terms: string, pattern?: string]
export type Row = { title: string; items: Item[]; offset: number }
export const columns = 8
export const rowHeight = 36
export const tones = ['', '🏻', '🏼', '🏽', '🏾', '🏿']
export const toneNames = ['Default', 'Light', 'Medium light', 'Medium', 'Medium dark', 'Dark']
const names: Record<string, string> = {
  people: 'Smileys & people',
  nature: 'Animals & nature',
  foods: 'Food & drink',
  activity: 'Activities',
  places: 'Travel & places',
  objects: 'Objects',
  symbols: 'Symbols',
  flags: 'Flags'
}
export const categories = (data as [string, Item[]][]).map(([id, items]) => ({
  title: names[id] ?? id,
  items
}))
const all = categories.flatMap((group) => group.items)
const stripVariation = (value: string) => value.replaceAll('\ufe0f', '')

const labels = all.map((item) => normalize(item[1]))
export const count = all.length

export function glyph(item: Item, tone: string) {
  return tone && item[3] ? item[3].replaceAll('*', tone) : item[0]
}

// Match a pasted character exactly, including its tone. Rank exact names ahead of partial matches.
export function search(value: string) {
  const q = stripVariation(normalize(value.trim()))
  const tone = q.match(/[🏻-🏿]/u)?.[0]
  const hits: Item[] = []
  const exact: Item[] = []
  if (!q) return { items: hits, tone }
  if (/\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(q)) {
    const match = all.find((item) => stripVariation(glyph(item, tone ?? '')) === q)
    if (match) return { items: [match], tone }
  }
  const words = q.split(/\s+/)
  for (let i = 0; i < all.length; i++) {
    const item = all[i]
    const label = labels[i]
    if (label === q) exact.push(item)
    else if (words.every((word) => label.includes(word) || item[2].includes(word))) hits.push(item)
  }
  return { items: exact.concat(hits), tone }
}

// Offsets count selectable emoji only, leaving category headings out of keyboard navigation.
export function groupRows(groups: typeof categories) {
  const rows: Row[] = []
  let offset = 0
  for (const { title, items } of groups) {
    if (title) rows.push({ title, items: [], offset })
    for (let i = 0; i < items.length; i += columns) {
      rows.push({ title: '', items: items.slice(i, i + columns), offset: offset + i })
    }
    offset += items.length
  }
  return rows
}

export const browseRows = groupRows(categories)
export const headings = categories.map((c) => browseRows.findIndex((row) => row.title === c.title))
