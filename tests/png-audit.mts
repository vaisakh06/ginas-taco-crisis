import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'

export interface FrameAudit {
  minX: number
  maxX: number
  minY: number
  maxY: number
  opaque: number
  partial: number
  edgeTouch: boolean
}

export interface SpriteAudit {
  width: number
  height: number
  colorCount: number
  frames: FrameAudit[]
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c
  const pa = Math.abs(p - a)
  const pb = Math.abs(p - b)
  const pc = Math.abs(p - c)
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
}

export interface PngImage {
  width: number
  height: number
  pixels: Buffer
}

// Minimal dependency-free PNG reader for RGBA8 non-interlaced assets.
export function readPngRgba(assetDir: string, file: string): PngImage {
  const buffer = readFileSync(new URL(`${assetDir}${file}`, import.meta.url))
  let offset = 8
  let width = 0
  let height = 0
  let bitDepth = 0
  let colorType = 0
  let interlace = 0
  const chunks: Buffer[] = []
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset)
    const type = buffer.toString('ascii', offset + 4, offset + 8)
    const data = buffer.subarray(offset + 8, offset + 8 + length)
    offset += 12 + length
    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      bitDepth = data[8]
      colorType = data[9]
      interlace = data[12]
    } else if (type === 'IDAT') {
      chunks.push(data)
    } else if (type === 'IEND') {
      break
    }
  }
  if (bitDepth !== 8 || (colorType !== 6 && colorType !== 2) || interlace !== 0) {
    throw new Error(`unsupported PNG format: ${file}`)
  }
  const raw = inflateSync(Buffer.concat(chunks))
  const bytesPerPixel = colorType === 6 ? 4 : 3
  const rawStride = width * bytesPerPixel
  // Unfilter into the native raw layout first; predictors must read
  // neighbouring raw bytes, not RGBA-converted output.
  const rawPixels = Buffer.alloc(height * rawStride)
  let cursor = 0
  for (let y = 0; y < height; y += 1) {
    const filter = raw[cursor]
    cursor += 1
    const line = raw.subarray(cursor, cursor + rawStride)
    cursor += rawStride
    const row = y * rawStride
    for (let i = 0; i < rawStride; i += 1) {
      const left = i >= bytesPerPixel ? rawPixels[row + i - bytesPerPixel] : 0
      const up = y > 0 ? rawPixels[row - rawStride + i] : 0
      const upLeft = y > 0 && i >= bytesPerPixel ? rawPixels[row - rawStride + i - bytesPerPixel] : 0
      let value = line[i]
      if (filter === 1) value += left
      else if (filter === 2) value += up
      else if (filter === 3) value += Math.floor((left + up) / 2)
      else if (filter === 4) value += paeth(left, up, upLeft)
      rawPixels[row + i] = value & 0xff
    }
  }

  const stride = width * 4
  const pixels = Buffer.alloc(height * stride)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const source = y * rawStride + x * bytesPerPixel
      const target = y * stride + x * 4
      pixels[target] = rawPixels[source]
      pixels[target + 1] = rawPixels[source + 1]
      pixels[target + 2] = rawPixels[source + 2]
      pixels[target + 3] = bytesPerPixel === 4 ? rawPixels[source + 3] : 255
    }
  }
  return { width, height, pixels }
}

export function readSpriteFrames(
  assetDir: string,
  file: string,
  frameWidth: number,
  frameHeight: number,
): SpriteAudit {
  const { width, height, pixels } = readPngRgba(assetDir, file)
  const colors = new Set<string>()
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] === 0) continue
    colors.add(
      `${pixels[i].toString(16).padStart(2, '0')}${pixels[i + 1].toString(16).padStart(2, '0')}${pixels[i + 2].toString(16).padStart(2, '0')}`,
    )
  }

  const frames: FrameAudit[] = []
  const frameCount = width / frameWidth
  for (let frame = 0; frame < frameCount; frame += 1) {
    const audit: FrameAudit = {
      minX: 999, maxX: -1, minY: 999, maxY: -1, opaque: 0, partial: 0, edgeTouch: false,
    }
    for (let y = 0; y < frameHeight; y += 1) {
      for (let x = frame * frameWidth; x < (frame + 1) * frameWidth; x += 1) {
        const alpha = pixels[(y * width + x) * 4 + 3]
        if (alpha === 0) continue
        const localX = x - frame * frameWidth
        if (localX < audit.minX) audit.minX = localX
        if (localX > audit.maxX) audit.maxX = localX
        if (y < audit.minY) audit.minY = y
        if (y > audit.maxY) audit.maxY = y
        if (alpha === 255) audit.opaque += 1
        else audit.partial += 1
        if (localX === 0 || localX === frameWidth - 1 || y === 0 || y === frameHeight - 1) {
          audit.edgeTouch = true
        }
      }
    }
    frames.push(audit)
  }
  return { width, height, colorCount: colors.size, frames }
}

function auditRegion(
  pixels: Buffer,
  imageWidth: number,
  x0: number,
  y0: number,
  regionWidth: number,
  regionHeight: number,
): FrameAudit {
  const audit: FrameAudit = {
    minX: 999, maxX: -1, minY: 999, maxY: -1, opaque: 0, partial: 0, edgeTouch: false,
  }
  for (let y = y0; y < y0 + regionHeight; y += 1) {
    for (let x = x0; x < x0 + regionWidth; x += 1) {
      const alpha = pixels[(y * imageWidth + x) * 4 + 3]
      if (alpha === 0) continue
      const localX = x - x0
      const localY = y - y0
      if (localX < audit.minX) audit.minX = localX
      if (localX > audit.maxX) audit.maxX = localX
      if (localY < audit.minY) audit.minY = localY
      if (localY > audit.maxY) audit.maxY = localY
      if (alpha === 255) audit.opaque += 1
      else audit.partial += 1
      if (localX === 0 || localX === regionWidth - 1 || localY === 0 || localY === regionHeight - 1) {
        audit.edgeTouch = true
      }
    }
  }
  return audit
}

export function readAtlasCells(
  assetDir: string,
  file: string,
  tileWidth: number,
  tileHeight: number,
): { width: number; height: number; columns: number; rows: number; cells: FrameAudit[] } {
  const { width, height, pixels } = readPngRgba(assetDir, file)
  const columns = Math.floor(width / tileWidth)
  const rows = Math.floor(height / tileHeight)
  const cells: FrameAudit[] = []
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      cells.push(
        auditRegion(pixels, width, column * tileWidth, row * tileHeight, tileWidth, tileHeight),
      )
    }
  }
  return { width, height, columns, rows, cells }
}
