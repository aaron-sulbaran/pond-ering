// In a real Chrome: the resting picture, sized and shrunk the way the app does it. Does the strip say how wide the window is?
import { readFileSync } from 'node:fs'
const { chromium } = await import('playwright-core') // npm install --no-save playwright-core
const text = readFileSync(new URL('../plugin/hooks/still.ts', import.meta.url), 'utf8').replace('export const STILL =', 'return'), svg = new Function(text)()
const b = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch()), page = await b.newPage()
const got = await page.evaluate(async svg => {
  const out = []
  for (const mode of ['dark', 'light']) for (const [w, h] of [[1710, 1070], [1512, 945], [2560, 1400], [3440, 1440], [760, 900]]) {
    const d = new DOMParser().parseFromString(svg, 'image/svg+xml'), r = d.documentElement; r.setAttribute('width', w); r.setAttribute('height', h); r.setAttribute('style', `color-scheme:${mode}`)
    const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(d)); await i.decode()
    const a = Math.min(1, Math.sqrt(1428840 / (w * h))), c = new OffscreenCanvas(Math.ceil(w * a), Math.ceil(h * a)), x = c.getContext('2d'); x.drawImage(i, 0, 0, c.width, c.height)
    const at = (u, v) => x.getImageData(Math.min(c.width - 1, Math.floor(u * c.width)), Math.min(c.height - 1, Math.floor(v * c.height)), 1, 1).data
    const v = 3 / (h * a), first = at(0.002, v)[2], last = at(0.998, v)[2]; let lo = 0, hi = 1; for (let n = 0; n < 12; n++) { const m = (lo + hi) / 2; if (Math.abs(at(m, v)[2] - last) > Math.abs(first - last) / 2) lo = m; else hi = m }
    out.push(`${mode} ${w}x${h}: middle ${[...at(0.5, 0.5)].slice(0, 3)}, strip ${first}, past it ${last}, foot ${at(0.002, 1 - v)[2]}, says ${first === last ? 'nothing (a small window)' : (800 / lo).toFixed(0)}`)
  }
  return out
}, svg)
console.log(got.join('\n')); await b.close()
