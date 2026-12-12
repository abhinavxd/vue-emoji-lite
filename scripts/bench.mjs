import { build } from 'vite'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { launch } from './browser.mjs'

const runs = Number(process.env.RUNS ?? 7)
const median = (values) => values.slice().sort((a, b) => a - b)[Math.floor(values.length / 2)]
const assets = new Map()
const bundle = await build({
  root: 'bench',
  configFile: false,
  logLevel: 'warn',
  resolve: { alias: { '@built': resolve('dist') } },
  build: { write: false }
})
for (const asset of bundle.output) {
  const mime = asset.fileName.endsWith('.js')
    ? 'text/javascript'
    : asset.fileName.endsWith('.css')
      ? 'text/css'
      : 'text/html'
  assets.set('/' + asset.fileName, { mime, body: gzipSync(asset.code ?? asset.source) })
}
const server = createServer((req, res) => {
  const file = assets.get(req.url.split('?')[0])
  if (!file) {
    res.writeHead(404).end()
    return
  }
  res
    .writeHead(200, {
      'Content-Type': file.mime,
      'Content-Length': file.body.length,
      'Content-Encoding': 'gzip'
    })
    .end(file.body)
})

// Each fresh browser context loads Vue first, then opens the picker four times.
async function trial(browser, mode, speed) {
  const page = await browser.newPage()
  try {
    await page.goto('http://127.0.0.1:' + server.address().port + '/index.html?' + mode)
    if (speed) {
      const dev = await page.context().newCDPSession(page)
      await dev.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 60,
        downloadThroughput: speed * 125000,
        uploadThroughput: speed * 125000
      })
    }
    return await page.evaluate(async () => {
      performance.clearResourceTimings()
      const times = []
      const rest = (ms) => new Promise((done) => setTimeout(done, ms))
      for (let n = 0; n < 4; n++) {
        times.push(await window.measure())
        // Leave time for deferred rows to render outside the timed interval.
        await rest(80)
        window.unmount()
        await rest(45)
      }
      const bytes = performance
        .getEntriesByType('resource')
        .reduce((sum, file) => sum + file.encodedBodySize, 0)
      return {
        bytes,
        first: times[0].ms,
        buttons: times[0].buttons,
        reopens: times.slice(1).map((t) => t.ms)
      }
    })
  } finally {
    await page.close()
  }
}

const browser = await launch()
try {
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  console.log('Chrome', browser.version(), runs, 'fresh contexts per picker per profile')
  for (const speed of [0, 10, 2]) {
    const samples = { 'vue-emoji-lite': [], mart: [] }
    for (let i = 0; i < runs; i++) {
      const modes = Object.keys(samples)
      for (const mode of i % 2 ? modes.reverse() : modes)
        samples[mode].push(await trial(browser, mode, speed))
    }
    for (const [mode, results] of Object.entries(samples)) {
      console.log(speed ? speed + ' Mbps' : 'localhost', mode, {
        gzipBytes: median(results.map((r) => r.bytes)),
        buttons: median(results.map((r) => r.buttons)),
        firstMs: Math.round(median(results.map((r) => r.first))),
        reopenMs: Math.round(median(results.flatMap((r) => r.reopens)))
      })
    }
  }
} finally {
  server.close()
  await browser.close()
}
