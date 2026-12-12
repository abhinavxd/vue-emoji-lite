<script setup lang="ts">
import { ref } from 'vue'
import EmojiPicker from '@src/index'

const selection = ref<string[]>([])
const copied = ref(false)
const error = ref(false)
function change(items: string[]) {
  selection.value = items
  copied.value = false
  error.value = false
}
async function copy() {
  try {
    await navigator.clipboard.writeText(selection.value.join(''))
    copied.value = true
  } catch {
    error.value = true
  }
}
</script>

<template>
  <div class="demo">
    <section class="intro">
      <svg
        class="face"
        viewBox="0 0 138 98"
        width="126"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        stroke-width="4"
        stroke-linecap="round"
      >
        <path d="M5 34h28M18 50h12M10 66h24" />
        <g transform="rotate(-12 84 49)">
          <circle cx="85" cy="50" r="43" fill="currentColor" />
          <circle cx="85" cy="46" r="43" fill="#ffdc57" />
          <path d="M69 36v8m27-8v8" stroke-width="7" />
          <path d="M63 55q20 31 42 0" stroke-width="5" />
        </g>
      </svg>
      <h1>vue-emoji-lite</h1>
      <p>A Vue 3 emoji picker. The 38 KB compressed download includes search and skin tones.</p>
      <p>
        Only 64 emoji buttons render on first open. Try searching for <strong>space</strong> to find
        🚀.
      </p>
      <div class="tray">
        <output aria-label="Selected emoji">{{ selection.join('') || 'Pick an emoji' }}</output>
        <button
          type="button"
          aria-label="Undo last emoji"
          :disabled="!selection.length"
          @click="change(selection.slice(0, -1))"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M3 11l6-6v12z" fill="currentColor" />
            <path d="M9 11h6a6 6 0 0 1 6 6" />
          </svg>
        </button>
        <button type="button" :disabled="!selection.length" @click="copy">
          {{ copied ? 'Copied' : 'Copy' }}
        </button>
      </div>
      <p v-if="error" role="alert">
        Clipboard access is blocked. Select the emoji and copy them manually.
      </p>
    </section>
    <EmojiPicker @select="change([...selection, $event])" />
  </div>
</template>
<style>
body {
  margin: 0;
  background: #eef3fb;
  color: #16223a;
  font-family: system-ui, sans-serif;
}
.demo {
  display: grid;
  grid-template-columns: minmax(280px, 375px) minmax(300px, 342px);
  align-items: center;
  justify-content: center;
  min-height: 100svh;
  gap: clamp(3rem, 9vw, 9rem);
  padding: 32px;
  box-sizing: border-box;
}
.intro h1 {
  font-size: clamp(36px, 4.5vw, 55px);
  line-height: 1.02;
  letter-spacing: -0.065em;
  margin: 16px 0 20px;
  font-weight: 750;
}
.intro p {
  line-height: 1.55;
  color: #445470;
  font-size: 17px;
  max-width: 320px;
}
.tray {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 6px 6px 6px 15px;
  background: #fff;
  border: 1px solid #cbd5e4;
  border-radius: 0;
  margin-top: 28px;
}
.tray output {
  flex: 1;
  min-width: 0;
  overflow: auto;
  white-space: nowrap;
  font-size: 20px;
}
.tray:has(:disabled) output {
  color: #65738b;
  font-size: 15px;
}
.tray button {
  display: grid;
  place-items: center;
  background: none;
  border: none;
  height: 38px;
  cursor: pointer;
  border-radius: 0;
  color: inherit;
  font: inherit;
  font-size: 14px;
  font-weight: 600;
}
.tray button:last-child {
  background: #2756d8;
  color: white;
  min-width: 74px;
}
.tray button:disabled {
  opacity: 0.48;
  cursor: default;
}
.demo .ep {
  box-shadow: 0 4px 12px #1a33580d;
}
@media (max-width: 730px) {
  .demo {
    grid-template-columns: minmax(0, 342px);
    align-content: center;
    gap: 18px;
    padding: 18px 12px;
  }
  .intro h1 {
    font-size: 31px;
    letter-spacing: -0.05em;
    margin: 0 0 10px;
  }

  .intro p {
    font-size: 14px;
    margin: 6px 0;
  }
  .face {
    float: right;
    width: 64px;
  }
  .tray {
    margin-top: 12px;
  }
}
</style>
