import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const rootDir = path.resolve(import.meta.dirname, '..');

// CRC32 table for PNG chunk checksums
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function decodePngRGBA(filePath) {
  const buf = fs.readFileSync(filePath);
  const sig = '89504e470d0a1a0a';
  if (buf.subarray(0, 8).toString('hex') !== sig) {
    throw new Error(`Invalid PNG signature: ${filePath}`);
  }
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatParts = [];

  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const data = buf.subarray(offset + 8, offset + 8 + length);
    offset += 12 + length;

    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      if (bitDepth !== 8 || colorType !== 6) {
        throw new Error(`Expected 8-bit RGBA PNG in ${filePath}, got depth=${bitDepth} color=${colorType}`);
      }
    } else if (type === 'IDAT') {
      idatParts.push(data);
    } else if (type === 'IEND') {
      break;
    }
  }

  const raw = zlib.inflateSync(Buffer.concat(idatParts));
  const bpp = 4;
  const stride = width * bpp;
  const pixels = Buffer.alloc(width * height * bpp);

  function paeth(a, b, c) {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    if (pa <= pb && pa <= pc) return a;
    if (pb <= pc) return b;
    return c;
  }

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const rowIn = y * (stride + 1) + 1;
    const rowOut = y * stride;
    for (let x = 0; x < stride; x++) {
      const val = raw[rowIn + x];
      const a = x >= bpp ? pixels[rowOut + x - bpp] : 0;
      const b = y > 0 ? pixels[rowOut - stride + x] : 0;
      const c = y > 0 && x >= bpp ? pixels[rowOut - stride + x - bpp] : 0;
      let recon = val;
      if (filter === 1) recon = (val + a) & 0xff;
      else if (filter === 2) recon = (val + b) & 0xff;
      else if (filter === 3) recon = (val + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) recon = (val + paeth(a, b, c)) & 0xff;
      pixels[rowOut + x] = recon;
    }
  }

  return { width, height, pixels };
}

function resizeRGBA(src, targetW, targetH, roundMask = false) {
  const out = Buffer.alloc(targetW * targetH * 4);
  const cx = (targetW - 1) / 2;
  const cy = (targetH - 1) / 2;
  const radius = Math.min(targetW, targetH) / 2;

  for (let y = 0; y < targetH; y++) {
    const sy = ((y + 0.5) * src.height) / targetH - 0.5;
    const y0 = Math.max(0, Math.min(src.height - 1, Math.floor(sy)));
    const y1 = Math.max(0, Math.min(src.height - 1, y0 + 1));
    const fy = Math.max(0, sy - y0);

    for (let x = 0; x < targetW; x++) {
      const sx = ((x + 0.5) * src.width) / targetW - 0.5;
      const x0 = Math.max(0, Math.min(src.width - 1, Math.floor(sx)));
      const x1 = Math.max(0, Math.min(src.width - 1, x0 + 1));
      const fx = Math.max(0, sx - x0);

      const i00 = (y0 * src.width + x0) * 4;
      const i10 = (y0 * src.width + x1) * 4;
      const i01 = (y1 * src.width + x0) * 4;
      const i11 = (y1 * src.width + x1) * 4;

      const idx = (y * targetW + x) * 4;
      for (let ch = 0; ch < 4; ch++) {
        const top = src.pixels[i00 + ch] * (1 - fx) + src.pixels[i10 + ch] * fx;
        const bot = src.pixels[i01 + ch] * (1 - fx) + src.pixels[i11 + ch] * fx;
        out[idx + ch] = Math.round(top * (1 - fy) + bot * fy);
      }

      if (roundMask) {
        const dist = Math.hypot(x - cx, y - cy);
        if (dist > radius) {
          out[idx + 3] = 0;
        } else if (dist > radius - 1) {
          out[idx + 3] = Math.round(out[idx + 3] * (radius - dist));
        }
      }
    }
  }
  return { width: targetW, height: targetH, pixels: out };
}

function encodePngRGBA(img) {
  const { width, height, pixels } = img;
  const stride = width * 4;
  const raw = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function createIcoFromPngs(entries) {
  // entries: [{ size, pngBuffer }]
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type 1 = ICO
  header.writeUInt16LE(entries.length, 4);

  const dirEntries = [];
  let offset = 6 + entries.length * 16;
  for (const entry of entries) {
    const dir = Buffer.alloc(16);
    dir[0] = entry.size >= 256 ? 0 : entry.size; // width
    dir[1] = entry.size >= 256 ? 0 : entry.size; // height
    dir[2] = 0; // color palette
    dir[3] = 0; // reserved
    dir.writeUInt16LE(1, 4); // planes
    dir.writeUInt16LE(32, 6); // bpp
    dir.writeUInt32LE(entry.pngBuffer.length, 8);
    dir.writeUInt32LE(offset, 12);
    dirEntries.push(dir);
    offset += entry.pngBuffer.length;
  }

  return Buffer.concat([header, ...dirEntries, ...entries.map((e) => e.pngBuffer)]);
}

const srcStandard = decodePngRGBA(path.join(rootDir, 'public', 'pwa-512x512.png'));
const srcMaskable = decodePngRGBA(path.join(rootDir, 'public', 'pwa-maskable-512x512.png'));

// 1. Windows Electron icons
const buildDir = path.join(rootDir, 'build');
fs.mkdirSync(buildDir, { recursive: true });
fs.copyFileSync(path.join(rootDir, 'public', 'pwa-512x512.png'), path.join(buildDir, 'icon.png'));

const icoSizes = [16, 32, 48, 256];
const icoEntries = icoSizes.map((sz) => ({
  size: sz,
  pngBuffer: encodePngRGBA(resizeRGBA(srcStandard, sz, sz, false)),
}));
fs.writeFileSync(path.join(buildDir, 'icon.ico'), createIcoFromPngs(icoEntries));

// 2. Android mipmap icons
const androidResDir = path.join(rootDir, 'android', 'app', 'src', 'main', 'res');
const densities = [
  { name: 'mipmap-mdpi', launcher: 48, adaptive: 108 },
  { name: 'mipmap-hdpi', launcher: 72, adaptive: 162 },
  { name: 'mipmap-xhdpi', launcher: 96, adaptive: 216 },
  { name: 'mipmap-xxhdpi', launcher: 144, adaptive: 324 },
  { name: 'mipmap-xxxhdpi', launcher: 192, adaptive: 432 },
];

for (const d of densities) {
  const dir = path.join(androidResDir, d.name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'ic_launcher.png'),
    encodePngRGBA(resizeRGBA(srcStandard, d.launcher, d.launcher, false))
  );
  fs.writeFileSync(
    path.join(dir, 'ic_launcher_round.png'),
    encodePngRGBA(resizeRGBA(srcStandard, d.launcher, d.launcher, true))
  );
  fs.writeFileSync(
    path.join(dir, 'ic_launcher_foreground.png'),
    encodePngRGBA(resizeRGBA(srcMaskable, d.adaptive, d.adaptive, false))
  );
}

console.log('Generated build/icon.png, build/icon.ico, and all Android mipmap icons.');
