import { h, render } from 'vue'

const host = document.getElementById('host')
const mart = location.search === '?mart'
const frame = () => new Promise(requestAnimationFrame)
window.measure = async () => {
  await frame()
  const start = performance.now()
  if (mart) {
    const [{ Picker }, { default: data }] = await Promise.all([
      import('emoji-mart'),
      import('@emoji-mart/data')
    ])
    host.append(
      new Picker({
        data,
        set: 'native',
        perLine: 8,
        onEmojiSelect: (e) => (window.picked = e.native)
      })
    )
  } else {
    const [{ default: Picker }] = await Promise.all([
      import('@built/index.js'),
      import('@built/style.css')
    ])
    render(h(Picker, { onSelect: (value) => (window.picked = value) }), host)
  }
  const root = mart ? host.firstElementChild.shadowRoot : host
  const selector = mart ? '.row button' : '.ep-row button'
  // Both pickers must have a visible third row before the timer stops.
  let cells
  do {
    cells = root.querySelectorAll(selector)
    const cell = cells[19]
    if (
      cell?.getBoundingClientRect().height &&
      cell.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    )
      break
    if (performance.now() - start > 10000) throw Error('Grid did not appear')
    await frame()
  } while (true)
  return { ms: performance.now() - start, buttons: cells.length }
}
window.unmount = () => {
  if (mart) host.replaceChildren()
  else render(null, host)
}
