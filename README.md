# vue-emoji-lite

A Vue 3 emoji picker that loads **38 KB gzipped** and renders **64 emoji buttons** on first open. The download includes the picker, styles and all 1,870 emoji with English search terms. The browser draws each character using the system font.

Search for `space`, `NASA` or `🚀` to find the rocket. The picker includes all 3,395 character variants from [Emoji Mart data](https://github.com/missive/emoji-mart/tree/main/packages/emoji-mart-data), including skin tones. Search runs locally without another request.

## Performance

The benchmark measures time from opening the picker until the third row has visible, laid out buttons. Both pickers load on demand in the same Vite production build with Vue already loaded.

| Measurement | vue-emoji-lite 0.1.0 | Emoji Mart 5.6.0 |
| --- | ---: | ---: |
| Gzipped download including data | 38,055 bytes | 110,582 bytes |
| First open at 2 Mbps | 248 ms | 576 ms |
| First open at 10 Mbps | 131 ms | 221 ms |
| First open on localhost | 40 ms | 79 ms |
| Reopen on localhost | 6 ms | 37 ms |

The table shows medians from seven fresh Chrome 159 sessions per network profile and three reopens per session. The two simulated connections add 60 ms latency. Timings vary with hardware, fonts and browser scheduling. The [benchmark](scripts/bench.mjs) measures layout, excluding the final screen paint.

Only rows in and near the viewport have buttons. Each scroll updates the visible range when a row boundary passes. During the build, the data generator removes redundant search terms and checks that the skin tone patterns reproduce every original character.

## Use with Vue 3.5 or later

Install the package, then import the component and its stylesheet. The picker emits a Unicode string. The parent decides whether to close it after selection.

```vue
<script setup>
import { ref } from 'vue'
import EmojiPicker from 'vue-emoji-lite'
import 'vue-emoji-lite/style.css'

const message = ref('')
const open = ref(false)
</script>

<template>
  <button type="button" @click="open = !open">Emoji</button>
  <EmojiPicker
    v-if="open"
    autofocus
    @select="message += $event"
    @close="open = false"
  />
  <p>{{ message }}</p>
</template>
```

For loading on demand, replace both picker imports with this async component.

```js
import { defineAsyncComponent } from 'vue'

const EmojiPicker = defineAsyncComponent(async () => {
  const [picker] = await Promise.all([
    import('vue-emoji-lite'),
    import('vue-emoji-lite/style.css')
  ])
  return picker.default
})
```

The optional `autofocus` prop focuses search when the picker opens. A template ref also exposes `focus()`. Use the arrow keys to navigate and Enter to select. Escape clears search, then emits `close` when search is empty.

The default colors follow the system theme. Override `--ep-width`, `--ep-background`, `--ep-color`, `--ep-border`, `--ep-hover` and `--ep-accent` on the component.

## Local development

Use Node 22.12 or later. The demo runs with Vite.

```sh
npm ci
npm run dev
```

Tests and benchmarks use headless Chrome from `CHROME_PATH` or `/usr/bin/google-chrome`. On systems without Chrome, install Chromium with Playwright.

```sh
npx playwright install chromium
npm test
npm run bench
```

## License

[MIT](LICENSE). Emoji Mart data is distributed under its [MIT notice](NOTICE).
