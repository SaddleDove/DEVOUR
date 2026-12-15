/**
 * Minimal PNG writer (8-bit RGBA, filter 0). No dependencies, so the screenshot
 * harness and the sprite baker can both run with a bare `node`.
 */

import { deflateSync } from 'node:zlib';

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), Buffer.from(data)]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

/** `pixels` is a Uint32Array in ABGR order (as produced by the game's Surface). */
export function encodePng(width: number, height: number, pixels: Uint32Array): Buffer {
  const raw = Buffer.alloc(height * (width * 4 + 1));
  let p = 0;
  for (let y = 0; y < height; y++) {
    raw[p++] = 0;
    for (let x = 0; x < width; x++) {
      const v = pixels[y * width + x];
      raw[p++] = v & 0xff;
      raw[p++] = (v >>> 8) & 0xff;
      raw[p++] = (v >>> 16) & 0xff;
      raw[p++] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', new Uint8Array(0)),
  ]);
}

/** Nearest-neighbour integer upscale, for review shots only. */
export function upscale(
  w: number,
  h: number,
  pixels: Uint32Array,
  scale: number,
): { w: number; h: number; pixels: Uint32Array } {
  const out = new Uint32Array(w * scale * h * scale);
  for (let y = 0; y < h * scale; y++) {
    const sy = (y / scale) | 0;
    for (let x = 0; x < w * scale; x++) {
      out[y * w * scale + x] = pixels[sy * w + ((x / scale) | 0)];
    }
  }
  return { w: w * scale, h: h * scale, pixels: out };
}
