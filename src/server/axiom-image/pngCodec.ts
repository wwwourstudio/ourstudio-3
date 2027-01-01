import {deflateSync,inflateSync} from 'node:zlib'
/** Bounded PNG encoding and strict decoding, including CRC, filter, format and inflate limits. */
const CRC_TABLE = new Uint32Array(256)
for (let i = 0; i < 256; i++) {
  let c = i
  for (let k = 0; k < 8; k++) c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  CRC_TABLE[i] = c >>> 0
}

function crc32(buf: Buffer): number {
  let crc = 0xffffffff
  for (let i = 0; i < buf.length; i++) crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const typeBuf = Buffer.from(type, 'ascii')
  const crcInput = Buffer.concat([typeBuf, data])
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(crcInput), 0)
  return Buffer.concat([len, typeBuf, data, crcBuf])
}

export function encodeRgbaPng(width: number, height: number, rgba: Uint8Array): Buffer {
  if (!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>2048||height>2048||rgba.length!==width*height*4) throw new Error('Invalid bounded raster dimensions.')
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  ihdr[10] = 0 // compression
  ihdr[11] = 0 // filter
  ihdr[12] = 0 // interlace

  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0 // filter None
    raw.set(rgba.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1)
  }
  const idat = deflateSync(raw, { level: 6 })
  return Buffer.concat([signature, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))])
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c
  const pa = Math.abs(p - a)
  const pb = Math.abs(p - b)
  const pc = Math.abs(p - c)
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
}

export function decodePngToRgba(buf: Buffer): { width: number; height: number; rgba: Uint8Array } | null {
  try {
    if (buf.length < 33 || buf.length > 10_000_000 || !buf.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return null
    let offset = 8
    let width = 0
    let height = 0
    let bitDepth = 0
    let colorType = 0
    const idatParts: Buffer[] = []
    let ended=false,header=false
    while (offset + 8 <= buf.length) {
      const length = buf.readUInt32BE(offset)
      if(length>buf.length-offset-12)return null
      const type = buf.subarray(offset + 4, offset + 8).toString('ascii')
      if(crc32(buf.subarray(offset+4,offset+8+length))!==buf.readUInt32BE(offset+8+length))return null
      if(!header&&type!=='IHDR')return null
      const data = buf.subarray(offset + 8, offset + 8 + length)
      offset += 12 + length
      if (type === 'IHDR') {
        if(header||length!==13||data[10]!==0||data[11]!==0||data[12]!==0)return null
        header=true
        width = data.readUInt32BE(0)
        height = data.readUInt32BE(4)
        bitDepth = data[8]
        colorType = data[9]
      } else if (type === 'IDAT') {
        idatParts.push(data)
      } else if (type === 'IEND') {
        if(length!==0||offset!==buf.length)return null
        ended=true;break
      } else if(type==='tRNS'|| /^[A-Z]/.test(type)) {
        return null // Unsupported alpha or unknown critical chunk.
      }
    }
    if (!ended || !idatParts.length || !width || !height || width > 2048 || height > 2048 || bitDepth !== 8 || (colorType !== 6 && colorType !== 2)) {
      return null
    }
    const bpp = colorType === 6 ? 4 : 3
    const stride = width * bpp
    const expected=(stride+1)*height
    const inflated = inflateSync(Buffer.concat(idatParts),{maxOutputLength:expected})
    if(inflated.length!==expected)return null
    const out = new Uint8Array(width * height * 4)
    const prev = new Uint8Array(stride)
    const cur = new Uint8Array(stride)

    for (let y = 0; y < height; y++) {
      const filter = inflated[y * (stride + 1)]
      if(filter>4)return null
      const rowStart = y * (stride + 1) + 1
      for (let i = 0; i < stride; i++) {
        const raw = inflated[rowStart + i]
        const left = i >= bpp ? cur[i - bpp] : 0
        const up = prev[i]
        const upLeft = i >= bpp ? prev[i - bpp] : 0
        let val = raw
        if (filter === 1) val = (raw + left) & 0xff
        else if (filter === 2) val = (raw + up) & 0xff
        else if (filter === 3) val = (raw + ((left + up) >> 1)) & 0xff
        else if (filter === 4) val = (raw + paeth(left, up, upLeft)) & 0xff
        cur[i] = val
      }
      prev.set(cur)
      for (let x = 0; x < width; x++) {
        const srcIdx = x * bpp
        const dstIdx = (y * width + x) * 4
        out[dstIdx] = cur[srcIdx]
        out[dstIdx + 1] = cur[srcIdx + 1]
        out[dstIdx + 2] = cur[srcIdx + 2]
        out[dstIdx + 3] = bpp === 4 ? cur[srcIdx + 3] : 255
      }
    }
    return { width, height, rgba: out }
  } catch {
    return null
  }
}
