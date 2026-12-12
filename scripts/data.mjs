import { writeFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import data from '@emoji-mart/data' with { type: 'json' }

import { normalize } from '../src/words.mjs'

const tones = ['🏻', '🏼', '🏽', '🏾', '🏿']
const aliases = Object.entries(data.aliases)
const seen = new Set()

// Verify every skin against the source before replacing tone modifiers with a shared placeholder.
function encode(id) {
  const { name, keywords = [], emoticons = [], skins } = data.emojis[id]
  assert(!seen.has(id), id)
  seen.add(id)
  const pattern = skins[1]?.native.replaceAll(tones[0], '*') ?? ''
  if (skins.length > 1)
    assert.deepEqual(
      tones.map((t) => pattern.replaceAll('*', t)),
      skins.slice(1).map((s) => s.native),
      id
    )
  const keys = [
    id,
    ...keywords,
    ...emoticons,
    ...aliases.filter(([, to]) => to === id).map(([key]) => key)
  ]
  const label = normalize(name)
  const words = normalize(keys.join(' ')).split(/\s+/)
  const terms = [...new Set(words)].filter((word) => !label.includes(word)).join(' ')
  assert(
    words.every((word) => label.includes(word) || terms.includes(word)),
    id
  )
  const item = [skins[0].native, name, terms]
  if (pattern) item.push(pattern)
  return item
}

const categories = data.categories.map((group) => [group.id, group.emojis.map(encode)])
assert.equal(seen.size, Object.keys(data.emojis).length)
await writeFile(new URL('../src/data.json', import.meta.url), JSON.stringify(categories))
