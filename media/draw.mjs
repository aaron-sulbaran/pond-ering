// Draws the pictures in this folder and the mod's icon with the demo's pond: node media/draw.mjs [icon|social|gif]
import { Pond, PALETTE, rgbOf } from '../demo/pond.js'
import { writeFileSync, mkdtempSync } from 'node:fs'
import { deflateSync, crc32 } from 'node:zlib'
import { spawnSync } from 'node:child_process'
const at = p => new URL(p, import.meta.url).pathname.replaceAll('%20', ' '), FULL = new Date(2026, 11, 23, 22)
function png(file, px, W, H, k) {
  const raw = Buffer.alloc((W * k * 3 + 1) * H * k)
  for (let y = 0, o = 0; y < H * k; y++) { raw[o++] = 0; for (let x = 0; x < W * k; x++) { const c = px[Math.floor(y / k) * W + Math.floor(x / k)]; raw[o++] = c & 255; raw[o++] = c >> 8 & 255; raw[o++] = c >> 16 & 255 } }
  const part = (t, d) => { const b = Buffer.alloc(d.length + 12); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, d.length + 8)), d.length + 8); return b }, head = Buffer.alloc(13)
  head.writeUInt32BE(W * k, 0); head.writeUInt32BE(H * k, 4); head[8] = 8; head[9] = 2
  writeFileSync(at(file), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(raw, { level: 9 })), part('IEND', Buffer.alloc(0))])); console.log(file, W * k, 'by', H * k)
}
const want = process.argv[2]
if (!want || want === 'icon') {
  // One koi curled round the full moon, in open water. No shadows, which only blur it at the size of a list.
  const p = new Pond({ width: 256, height: 256, layout: {}, mode: 'dark', count: 1, date: FULL, seed: 5, moments: false }), X = 36, Y = 35, R = 23, a = -1.25, len = 43
  p.pads = []; p.specks = []; p.moonAt = { x: X + 1, y: Y + 1, r: 12 }; p.moonX = X + 1; p.moonY = Y + 1; p.shade = () => {}
  const k = p.koi[0]; p.koi = []; p.circle = null
  p.add({ ...k, len }, X + R * Math.cos(a), Y + R * Math.sin(a), a + Math.PI / 2, -((len * 1.36) / 12) / R, 0).mode = 'rest'; p.dirty = true; p.sprites = null
  png('../plugin/.claude-plugin/icon.png', p.draw(), p.W, p.H, 16)
}
if (!want || want === 'gif') {
  const p = new Pond({ width: 800, height: 400, layout: {}, mode: 'dark', count: 4, date: FULL, seed: 20446, moments: false }), dir = mkdtempSync('/tmp/pond-'), N = 120
  for (let i = 0; i < 90; i++) p.step(1 / 30)
  const raw = Buffer.alloc(p.W * p.H * 4 * N)
  for (let f = 0; f < N; f++) { for (let i = 0; i < 3; i++) p.step(1 / 30); if (f === 34) p.drop(300, 250); Buffer.from(p.draw().buffer).copy(raw, f * p.W * p.H * 4) }
  writeFileSync(dir + '/f.raw', raw)
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${p.W}x${p.H}`, '-r', '10', '-i', dir + '/f.raw', '-vf', `scale=iw*4:ih*4:flags=neighbor,split[a][b];[a]palettegen=max_colors=96:stats_mode=full[c];[b][c]paletteuse=dither=none:diff_mode=rectangle`, at('../plugin/media/pond.gif')], { encoding: 'utf8' }); console.log('pond.gif', r.status, r.stderr?.slice(0, 200))
}
