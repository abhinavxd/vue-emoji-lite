<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef, useId } from 'vue'
import {
  browseRows,
  categories,
  count,
  columns,
  glyph,
  groupRows,
  headings,
  rowHeight,
  search,
  toneNames,
  tones,
  type Item
} from './catalog'

const props = defineProps<{ autofocus?: boolean }>()
const emit = defineEmits<{ select: [emoji: string]; close: [] }>()
const icons = ['🙂', '🐻', '🍎', '⚽', '🚙', '💡', '💛', '🏁']
const listId = useId()
const input = ref<HTMLInputElement>()
const view = ref<HTMLElement>()
const query = ref('')
const selectedTone = ref('')
const first = ref(0)
const cursor = ref(-1)
const hover = shallowRef<Item>()
const pageRows = 7
const results = computed(() => (query.value.trim() ? search(query.value) : null))
const rows = computed(() =>
  results.value ? groupRows([{ title: '', items: results.value.items }]) : browseRows
)
const total = computed(() => results.value?.items.length ?? count)
const tone = computed(() => results.value?.tone ?? selectedTone.value)
const start = computed(() => Math.max(0, first.value - 1))
const visible = computed(() => rows.value.slice(start.value, first.value + pageRows + 2))
const currentGroup = computed(() => headings.filter((index) => index <= first.value).length - 1)
const activeRow = computed(() =>
  visible.value.find(
    (row) => cursor.value >= row.offset && cursor.value < row.offset + row.items.length
  )
)
const active = computed(() => activeRow.value?.items[cursor.value - activeRow.value.offset])
const preview = computed(() => hover.value ?? active.value)

function focus() {
  input.value?.focus({ preventScroll: true })
}
defineExpose({ focus })
onMounted(() => {
  if (props.autofocus) focus()
})

function select(item: Item) {
  emit('select', glyph(item, tone.value))
}

// Scroll by row so moving inside one row never redraws the grid.
function onScroll() {
  first.value = Math.max(0, Math.floor((view.value?.scrollTop ?? 0) / rowHeight))
  hover.value = undefined
}

function reset(value: string) {
  query.value = value
  hover.value = undefined
  first.value = 0
  cursor.value = -1
  if (view.value) view.value.scrollTop = 0
}

function clearSearch() {
  reset('')
  focus()
}

async function jump(index: number) {
  reset('')
  await nextTick()
  const top = headings[index]
  if (view.value) view.value.scrollTop = top * rowHeight
  onScroll()
  cursor.value = rows.value[top].offset
  focus()
}

// Arrow keys follow visible columns and skip headings and empty cells in short rows.
function navigate(event: KeyboardEvent) {
  if (event.isComposing) return
  const key = event.key
  if (key === 'Escape') {
    event.preventDefault()
    if (query.value) {
      event.stopPropagation()
      reset('')
    } else emit('close')
    return
  }
  if (key === 'Enter') {
    event.preventDefault()
    const choice = active.value ?? results.value?.items[0]
    if (choice) select(choice)
    return
  }
  if (
    !['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(key) ||
    event.shiftKey ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey
  )
    return
  if (!active.value && (key === 'ArrowLeft' || key === 'ArrowRight')) return
  event.preventDefault()
  if (!total.value) return
  hover.value = undefined
  const step = key === 'ArrowDown' || key === 'ArrowRight' ? 1 : -1
  const grid = rows.value
  let target = cursor.value
  if (!activeRow.value) {
    target = grid[first.value]?.offset ?? 0
  } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
    target += step
  } else {
    let index = grid.indexOf(activeRow.value) + step
    while (grid[index]?.title) index += step
    const next = grid[index]
    if (!next) return
    target = next.offset + Math.min(cursor.value - activeRow.value.offset, next.items.length - 1)
  }
  if (target < 0 || target >= total.value) return
  cursor.value = target
  const row = grid.findIndex((r) => target >= r.offset && target < r.offset + r.items.length)
  const el = view.value!
  const top = row * rowHeight
  if (top < el.scrollTop) el.scrollTop = top
  else if (top + rowHeight > el.scrollTop + el.clientHeight)
    el.scrollTop = top + rowHeight - el.clientHeight
  onScroll()
}
</script>

<template>
  <section
    class="ep"
    aria-label="Emoji picker"
    :style="{
      '--ep-row': rowHeight + 'px',
      '--ep-height': pageRows * rowHeight + 'px',
      '--ep-columns': columns
    }"
  >
    <div class="ep-search">
      <svg
        width="17"
        height="17"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <circle cx="10" cy="10" r="7" />
        <path d="m15 15 6 6" />
      </svg>
      <input
        ref="input"
        role="combobox"
        aria-label="Search emoji"
        aria-autocomplete="list"
        aria-expanded="true"
        :aria-controls="listId"
        :aria-activedescendant="active ? listId + '-' + cursor : undefined"
        placeholder="Search emoji"
        autocomplete="off"
        spellcheck="false"
        :value="query"
        @input="reset(($event.target as HTMLInputElement).value)"
        @keydown="navigate"
      />
      <button v-if="query" type="button" aria-label="Clear search" @click="clearSearch">×</button>
    </div>
    <div class="ep-nav" role="group" aria-label="Categories">
      <button
        v-for="(group, i) in categories"
        :key="group.title"
        type="button"
        :aria-label="group.title"
        :title="group.title"
        :aria-current="!results && i === currentGroup"
        @click="jump(i)"
      >
        {{ icons[i] }}
      </button>
    </div>
    <div
      :id="listId"
      ref="view"
      class="ep-view"
      role="listbox"
      aria-label="Emoji"
      @scroll.passive="onScroll"
      @mouseleave="hover = undefined"
    >
      <div :style="{ height: rows.length * rowHeight + 'px' }">
        <div :style="{ transform: 'translateY(' + start * rowHeight + 'px)' }">
          <div
            v-for="row in visible"
            v-memo="[row, tone, total, activeRow === row ? cursor : -1]"
            :key="row.title || row.items[0][0]"
            class="ep-row"
          >
            <span v-if="row.title" aria-hidden="true">{{ row.title }}</span>
            <button
              v-for="(item, i) in row.items"
              :id="listId + '-' + (row.offset + i)"
              :key="item[0]"
              role="option"
              type="button"
              tabindex="-1"
              :aria-label="item[1]"
              :aria-posinset="row.offset + i + 1"
              :aria-setsize="total"
              :aria-selected="cursor === row.offset + i"
              :title="item[1]"
              @mousedown.prevent
              @mouseenter="hover = item"
              @click="select(item)"
            >
              {{ glyph(item, tone) }}
            </button>
          </div>
        </div>
        <p v-if="!total" role="status">No matches. Try another name or keyword.</p>
      </div>
    </div>
    <div class="ep-bottom">
      <div class="ep-label">{{ preview?.[1] ?? 'Skin tone' }}</div>
      <div role="group" aria-label="Skin tone" class="ep-tones">
        <button
          v-for="(modifier, i) in tones"
          :key="i"
          type="button"
          :title="toneNames[i]"
          :aria-label="toneNames[i]"
          :aria-pressed="selectedTone === modifier"
          @click="selectedTone = modifier"
        >
          👍{{ modifier }}
        </button>
      </div>
    </div>
  </section>
</template>
<style src="./style.css"></style>
