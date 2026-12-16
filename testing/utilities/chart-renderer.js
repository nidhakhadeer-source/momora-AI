const zlib = require('zlib')

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return (c ^ 0xffffffff) >>> 0
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const typeBuf = Buffer.from(type, 'ascii')
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([len, typeBuf, data, crcBuf])
}

class BitmapCanvas {
  constructor(width, height, bg = [255, 255, 255, 255]) {
    this.width = width
    this.height = height
    this.buf = Buffer.alloc(width * height * 4)
    for (let i = 0; i < width * height; i++) {
      this.buf[i * 4] = bg[0]
      this.buf[i * 4 + 1] = bg[1]
      this.buf[i * 4 + 2] = bg[2]
      this.buf[i * 4 + 3] = bg[3]
    }
  }

  fillRect(x, y, w, h, rgba) {
    const x0 = Math.max(0, Math.floor(x))
    const y0 = Math.max(0, Math.floor(y))
    const x1 = Math.min(this.width, Math.floor(x + w))
    const y1 = Math.min(this.height, Math.floor(y + h))
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        const idx = (py * this.width + px) * 4
        this.buf[idx] = rgba[0]
        this.buf[idx + 1] = rgba[1]
        this.buf[idx + 2] = rgba[2]
        this.buf[idx + 3] = rgba[3] ?? 255
      }
    }
  }

  toPngBuffer() {
    const stride = this.width * 4
    const raw = Buffer.alloc((stride + 1) * this.height)
    for (let y = 0; y < this.height; y++) {
      raw[y * (stride + 1)] = 0
      this.buf.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
    }
    const ihdr = Buffer.alloc(13)
    ihdr.writeUInt32BE(this.width, 0)
    ihdr.writeUInt32BE(this.height, 4)
    ihdr[8] = 8 // bit depth
    ihdr[9] = 6 // RGBA
    ihdr[10] = 0
    ihdr[11] = 0
    ihdr[12] = 0

    const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    const compressed = zlib.deflateSync(raw)
    return Buffer.concat([sig, makeChunk('IHDR', ihdr), makeChunk('IDAT', compressed), makeChunk('IEND', Buffer.alloc(0))])
  }
}

/**
 * Render clean stacked horizontal bar chart PNG buffer from consolidated totals by category.
 */
function renderCategoryStackedChartPng(byCategory) {
  const entries = Object.entries(byCategory || {})
  const width = 620
  const height = Math.max(220, 48 + entries.length * 26)
  const canvas = new BitmapCanvas(width, height, [252, 249, 253, 255])

  // Header & legend strip
  canvas.fillRect(0, 0, width, 28, [92, 42, 109, 255])
  canvas.fillRect(20, 34, 14, 10, [46, 125, 50, 255]) // Pass green
  canvas.fillRect(100, 34, 14, 10, [198, 40, 40, 255]) // Fail red
  canvas.fillRect(180, 34, 14, 10, [245, 127, 23, 255]) // Blocked orange
  canvas.fillRect(270, 34, 14, 10, [158, 158, 158, 255]) // Skipped gray

  const maxTotal = Math.max(1, ...entries.map(([, v]) => v.total || 1))
  const barAreaW = width - 40
  entries.forEach(([, v], idx) => {
    const y = 54 + idx * 24
    canvas.fillRect(20, y, barAreaW, 16, [234, 226, 238, 255])
    let curX = 20
    const segs = [
      [v.passed, [46, 125, 50, 255]],
      [v.failed, [198, 40, 40, 255]],
      [v.blocked, [245, 127, 23, 255]],
      [v.skipped + v.notExecuted, [158, 158, 158, 255]],
    ]
    for (const [count, color] of segs) {
      const segW = Math.round((count / maxTotal) * barAreaW)
      if (segW > 0) {
        canvas.fillRect(curX, y, segW, 16, color)
        curX += segW
      }
    }
  })

  return canvas.toPngBuffer()
}

module.exports = { BitmapCanvas, renderCategoryStackedChartPng }
