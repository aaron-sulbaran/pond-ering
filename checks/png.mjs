import { deflateSync } from 'zlib'
import { writeFileSync } from 'fs'
const T = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c })
const crc = b => { let c = -1; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0 }
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]); const o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o }
// rgb: Uint8Array w*h*3, scaled up by a whole number with hard edges
export function writePng(path, rgb, w, h, k = 1) {
  const W = w * k, H = h * k, raw = Buffer.alloc((W * 3 + 1) * H)
  for (let y = 0; y < H; y++) {
    const o = y * (W * 3 + 1), sy = Math.floor(y / k)
    for (let x = 0; x < W; x++) { const s = (sy * w + Math.floor(x / k)) * 3; raw[o + 1 + x * 3] = rgb[s]; raw[o + 2 + x * 3] = rgb[s + 1]; raw[o + 3 + x * 3] = rgb[s + 2] }
  }
  const hd = Buffer.alloc(13); hd.writeUInt32BE(W, 0); hd.writeUInt32BE(H, 4); hd[8] = 8; hd[9] = 2
  writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', deflateSync(raw, { level: 3 })), chunk('IEND', Buffer.alloc(0))]))
}
export const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
