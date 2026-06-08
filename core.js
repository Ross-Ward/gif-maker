/* FOUNDRY-BUILT · GIF Maker — shared core engine (pure, zero dependencies).
   Our own animated GIF89a writer with a from-scratch LZW compressor (variable-width codes,
   clear/EOI, dict reset), a 3-3-2 quantizer + 256-color global palette, and NETSCAPE2.0
   looping. Includes a matching LZW decoder used to self-verify. UMD: window.GifCore / require. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.GifCore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function palette332() {
    const p = [];
    for (let i = 0; i < 256; i++) p.push([Math.round(((i >> 5) & 7) * 255 / 7), Math.round(((i >> 2) & 7) * 255 / 7), Math.round((i & 3) * 255 / 3)]);
    return p;
  }
  const quant = (r, g, b) => ((r >> 5) << 5) | ((g >> 5) << 2) | (b >> 6);

  /* LZW encode (GIF variant) — minCode=8 for 256-color images */
  function lzwEncode(indices, minCode) {
    const clear = 1 << minCode, eoi = clear + 1;
    let codeSize = minCode + 1, next, dict;
    const reset = () => { dict = new Map(); next = eoi + 1; codeSize = minCode + 1; };
    const out = []; let cur = 0, curBits = 0;
    const emit = code => { cur |= code << curBits; curBits += codeSize; while (curBits >= 8) { out.push(cur & 0xFF); cur >>= 8; curBits -= 8; } };
    reset(); emit(clear);
    let prefix = "" + indices[0];
    for (let i = 1; i < indices.length; i++) {
      const k = "," + indices[i], combo = prefix + k;
      if (dict.has(combo)) prefix = combo;
      else {
        emit(code(prefix));
        dict.set(combo, next++);
        if (next === (1 << codeSize) && codeSize < 12) codeSize++;
        if (next >= 4096) { emit(clear); reset(); }
        prefix = "" + indices[i];
      }
    }
    emit(code(prefix)); emit(eoi);
    if (curBits > 0) out.push(cur & 0xFF);
    function code(s) { const v = dict.get(s); return v !== undefined ? v : +s; } // single-index codes == their value
    return out;
  }

  /* matching LZW decoder (for self-verification) */
  function lzwDecode(bytes, minCode) {
    const clear = 1 << minCode, eoi = clear + 1;
    let codeSize, next, dict, bitPos = 0;
    const reset = () => { dict = []; for (let i = 0; i < clear; i++) dict[i] = [i]; dict[clear] = null; dict[eoi] = null; next = eoi + 1; codeSize = minCode + 1; };
    const read = () => { let c = 0; for (let i = 0; i < codeSize; i++) { const byte = bytes[bitPos >> 3] || 0; c |= ((byte >> (bitPos & 7)) & 1) << i; bitPos++; } return c; };
    reset(); const out = []; let prev = null;
    for (;;) {
      if (bitPos + codeSize > bytes.length * 8) break;
      const c = read();
      if (c === clear) { reset(); prev = null; continue; }
      if (c === eoi) break;
      let entry;
      if (dict[c]) entry = dict[c];
      else if (prev) entry = prev.concat(prev[0]);
      else break;
      for (const v of entry) out.push(v);
      // decoder lags the encoder by one entry, so it grows the code width one step earlier
      if (prev) { dict[next++] = prev.concat(entry[0]); if (next === (1 << codeSize) - 1 && codeSize < 12) codeSize++; }
      prev = entry;
    }
    return out;
  }

  // frames: [{ pixels:Uint8ClampedArray(RGBA), delay:ms }]
  function encode(frames, w, h, opts) {
    opts = opts || {};
    const pal = palette332(), bytes = [];
    const push = (...v) => { for (const x of v) bytes.push(x & 0xFF); };
    const str = s => { for (let i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i)); };
    str("GIF89a");
    push(w, w >> 8, h, h >> 8, 0xF7, 0, 0); // LSD: size, packed(GCT 256), bg, aspect
    for (const [r, g, b] of pal) push(r, g, b);
    str("!"); push(0xFF, 0x0B); str("NETSCAPE2.0"); push(0x03, 0x01, (opts.loop || 0), (opts.loop || 0) >> 8, 0x00);
    for (const frame of frames) {
      const delay = Math.round((frame.delay || 100) / 10);
      push(0x21, 0xF9, 0x04, 0x00, delay, delay >> 8, 0x00, 0x00); // GCE
      push(0x2C, 0, 0, 0, 0, w, w >> 8, h, h >> 8, 0x00);          // image descriptor
      const idx = new Uint8Array(w * h);
      for (let p = 0, i = 0; p < w * h; p++, i += 4) idx[p] = quant(frame.pixels[i], frame.pixels[i + 1], frame.pixels[i + 2]);
      push(8); // min code size
      const lzw = lzwEncode(idx, 8);
      for (let i = 0; i < lzw.length; i += 255) { const end = Math.min(i + 255, lzw.length); push(end - i); for (let j = i; j < end; j++) push(lzw[j]); }
      push(0x00);
    }
    push(0x3B);
    return new Uint8Array(bytes);
  }

  return { encode, lzwEncode, lzwDecode, quant, palette332 };
});
