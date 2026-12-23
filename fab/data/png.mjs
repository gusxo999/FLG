// 아이콘 PNG 에서 대표 색 하나를 뽑는다. 그림을 복사하지 않고 색만 남긴다.
import zlib from 'node:zlib';

export function decodePng(buf) {
  let p = 8, w = 0, h = 0, depth = 8, type = 6, pal = null, trns = null;
  const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), kind = buf.toString('latin1', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    if (kind === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); depth = d[8]; type = d[9]; if (d[12]) throw new Error('interlaced'); }
    else if (kind === 'PLTE') pal = d;
    else if (kind === 'tRNS') trns = d;
    else if (kind === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const ch = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type];
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const bpp = Math.max(1, (ch * depth) >> 3), stride = Math.ceil((w * ch * depth) / 8);
  const px = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x];
      const a = x >= bpp ? px[y * stride + x - bpp] : 0, b = y ? px[(y - 1) * stride + x] : 0, c = x >= bpp && y ? px[(y - 1) * stride + x - bpp] : 0;
      let q = 0;
      if (f === 1) q = a; else if (f === 2) q = b; else if (f === 3) q = (a + b) >> 1;
      else if (f === 4) { const s = a + b - c, pa = Math.abs(s - a), pb = Math.abs(s - b), pc = Math.abs(s - c); q = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[y * stride + x] = (v + q) & 255;
    }
  }
  const at = (x, y) => {
    if (type === 3) {
      const bit = x * depth, byte = px[y * stride + (bit >> 3)], idx = (byte >> (8 - depth - (bit & 7))) & ((1 << depth) - 1);
      return [pal[idx * 3], pal[idx * 3 + 1], pal[idx * 3 + 2], trns && idx < trns.length ? trns[idx] : 255];
    }
    const o = y * stride + x * ch * (depth >> 3), s = depth >> 3, g = (n) => px[o + n * s];
    if (type === 6) return [g(0), g(1), g(2), g(3)];
    if (type === 2) return [g(0), g(1), g(2), 255];
    if (type === 4) return [g(0), g(0), g(0), g(1)];
    return [g(0), g(0), g(0), 255];
  };
  return { w, h, at };
}

/** 보이는 점의 평균 색 — 색이 또렷한 점에 무게를 더 준다(회색 테두리에 묻히지 않게) */
export function mainColor(buf) {
  const { w, h, at } = decodePng(buf);
  const n = Math.min(w, h);
  let r = 0, g = 0, b = 0, k = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const [R, G, B, A] = at(x, y);
    if (A < 128) continue;
    const hi = Math.max(R, G, B), lo = Math.min(R, G, B);
    const wgt = 0.08 + ((hi - lo) / 255) * (hi / 255);
    r += R * wgt; g += G * wgt; b += B * wgt; k += wgt;
  }
  if (!k) return '#888888';
  const hex = (v) => Math.round(v / k).toString(16).padStart(2, '0');
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}
