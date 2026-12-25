// Pro ASCII Art Engine
// Supports: Classic, Dense, Blocks, Braille HD (2x4 subpixels), Dots, Binary, Lines, Kanji, Custom
// Dithering: None, Floyd-Steinberg, Bayer, Atkinson
// Color: Mono, Original, Duotone, Tritone, Spectrum, Thermal
// FX: Glow, Chromatic RGB Split, Glitch, Grain, Vignette, Scanlines, Poster Frame, Typography Overlay
// Exporters: Canvas PNG, Vector SVG, Standalone HTML, Plain TXT

const CHARSETS = {
  classic: ' .:-=+*#%@',
  dense: " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
  blocks: ' ░▒▓█',
  braille: 'BRAILLE',
  dots: ' .·•●',
  binary: ' 01',
  lines: ' .-=≡',
  kanji: ' 丶一二三口日田目品龍',
};

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

const hex = (h) => {
  if (!h || h.length < 7) return [255, 255, 255];
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
};

function srcSize(src) {
  if (!src) return [0, 0];
  if (typeof HTMLVideoElement !== 'undefined' && src instanceof HTMLVideoElement) {
    return [src.videoWidth || 0, src.videoHeight || 0];
  }
  if (typeof HTMLImageElement !== 'undefined' && src instanceof HTMLImageElement) {
    return [src.naturalWidth || 0, src.naturalHeight || 0];
  }
  return [src.width || 0, src.height || 0];
}

const _tmp = typeof document !== 'undefined' ? document.createElement('canvas') : null;
const _tctx = _tmp ? _tmp.getContext('2d', { willReadFrequently: true }) : null;

function _thermalColor(t) {
  const stops = [
    [12, 8, 38],
    [115, 18, 125],
    [215, 42, 62],
    [248, 148, 24],
    [255, 248, 195],
  ];
  const s = clamp(t) * (stops.length - 1);
  const idx = Math.min(stops.length - 2, Math.floor(s));
  const f = s - idx;
  const a = stops[idx];
  const b = stops[idx + 1];
  return `rgb(${(a[0] + (b[0] - a[0]) * f) | 0},${(a[1] + (b[1] - a[1]) * f) | 0},${(a[2] + (b[2] - a[2]) * f) | 0})`;
}

function _cellColor(o, r, i, xx, A, B, M, sat, gain) {
  if (o.color === 'mono') return o.ink;
  if (o.color === 'original') {
    const p = i * 4;
    let rr = r.d[p];
    let gg = r.d[p + 1];
    let bb = r.d[p + 2];
    if (sat !== 1 || gain !== 1) {
      const g = 0.2126 * rr + 0.7152 * gg + 0.0722 * bb;
      rr = (g + (rr - g) * sat) * gain;
      gg = (g + (gg - g) * sat) * gain;
      bb = (g + (bb - g) * sat) * gain;
      rr = rr < 0 ? 0 : rr > 255 ? 255 : rr;
      gg = gg < 0 ? 0 : gg > 255 ? 255 : gg;
      bb = bb < 0 ? 0 : bb > 255 ? 255 : bb;
    }
    return `rgb(${rr | 0},${gg | 0},${bb | 0})`;
  }
  if (o.color === 'duotone') {
    const t = o.invert ? 1 - r.L[i] : r.L[i];
    return `rgb(${(A[0] + (B[0] - A[0]) * t) | 0},${(A[1] + (B[1] - A[1]) * t) | 0},${(A[2] + (B[2] - A[2]) * t) | 0})`;
  }
  if (o.color === 'tritone') {
    const t = o.invert ? 1 - r.L[i] : r.L[i];
    if (t < 0.5) {
      const k = t * 2;
      return `rgb(${(A[0] + (M[0] - A[0]) * k) | 0},${(A[1] + (M[1] - A[1]) * k) | 0},${(A[2] + (M[2] - A[2]) * k) | 0})`;
    }
    const k = (t - 0.5) * 2;
    return `rgb(${(M[0] + (B[0] - M[0]) * k) | 0},${(M[1] + (B[1] - M[1]) * k) | 0},${(M[2] + (B[2] - M[2]) * k) | 0})`;
  }
  if (o.color === 'thermal') {
    return _thermalColor(o.invert ? 1 - r.L[i] : r.L[i]);
  }
  return `hsl(${(r.L[i] * 260 + (xx / r.cols) * 100) % 360} 95% ${48 + r.L[i] * 22}%)`;
}

function compute(o, src) {
  const [sw, sh] = srcSize(src);
  if (!sw || !sh) return null;

  const fac = 0.6 * (o.spacing / 100);
  const cols = o.cols;
  const targetAspect = (o.lockRatio === false && o.widthMm > 0 && o.heightMm > 0)
    ? (o.heightMm / o.widthMm)
    : (sh / sw);
  const rows = Math.max(1, Math.round(cols * targetAspect * fac));
  const isBraille = o.charset === 'braille';
  const sampleW = isBraille ? cols * 2 : cols;
  const sampleH = isBraille ? rows * 4 : rows;

  _tmp.width = sampleW;
  _tmp.height = sampleH;
  _tctx.setTransform(1, 0, 0, 1, 0, 0);
  _tctx.clearRect(0, 0, sampleW, sampleH);
  if (o.mirror) {
    _tctx.setTransform(-1, 0, 0, 1, sampleW, 0);
  }
  _tctx.drawImage(src, 0, 0, sampleW, sampleH);
  _tctx.setTransform(1, 0, 0, 1, 0, 0);

  let rawData;
  try {
    rawData = _tctx.getImageData(0, 0, sampleW, sampleH).data;
  } catch {
    throw new Error('TAINTED');
  }

  const f = Math.tan(((Math.min(o.contrast, 98) / 100) + 1) * Math.PI / 4);
  const bright = o.bright / 100;
  const invGamma = 1 / o.gamma;
  const cutoff = (o.cutoff || 0) / 100;
  const N = cols * rows;

  if (isBraille) {
    const d = new Uint8ClampedArray(N * 4);
    const L = new Float32Array(N);
    const chars = new Array(N);
    const bits = [0x01, 0x08, 0x02, 0x10, 0x04, 0x20, 0x40, 0x80];
    const thresh = 0.48;

    for (let cy = 0; cy < rows; cy++) {
      for (let cx = 0; cx < cols; cx++) {
        let mask = 0;
        let rSum = 0, gSum = 0, bSum = 0, lSum = 0, rawSum = 0;
        for (let dy = 0; dy < 4; dy++) {
          for (let dx = 0; dx < 2; dx++) {
            const sp = ((cy * 4 + dy) * sampleW + (cx * 2 + dx)) * 4;
            const rr = rawData[sp], gg = rawData[sp + 1], bb = rawData[sp + 2];
            const raw = (0.2126 * rr + 0.7152 * gg + 0.0722 * bb) / 255;
            rawSum += raw;
            let v = clamp((raw - 0.5) * f + 0.5 + bright);
            v = Math.pow(v, invGamma);
            if (o.invert) v = 1 - v;
            const ditherOff = o.dither === 'bayer'
              ? (BAYER[((cy * 4 + dy) & 3) * 4 + ((cx * 2 + dx) & 3)] / 16 - 0.5) * 0.45
              : 0;
            if (v + ditherOff > thresh && raw >= cutoff) {
              mask |= bits[dy * 2 + dx];
            }
            rSum += rr; gSum += gg; bSum += bb; lSum += v;
          }
        }
        const i = cy * cols + cx;
        d[i * 4] = rSum >> 3;
        d[i * 4 + 1] = gSum >> 3;
        d[i * 4 + 2] = bSum >> 3;
        d[i * 4 + 3] = 255;
        L[i] = lSum / 8;
        chars[i] = (rawSum / 8 < cutoff || mask === 0) ? ' ' : String.fromCharCode(0x2800 + mask);
      }
    }
    return { cols, rows, chars, L, d, fac };
  }

  const d = rawData;
  const rawL = new Float32Array(N);
  const L = new Float32Array(N);

  for (let i = 0; i < N; i++) {
    const p = i * 4;
    const raw = (0.2126 * d[p] + 0.7152 * d[p + 1] + 0.0722 * d[p + 2]) / 255;
    rawL[i] = raw;
    let v = clamp((raw - 0.5) * f + 0.5 + bright);
    v = Math.pow(v, invGamma);
    L[i] = o.invert ? 1 - v : v;
  }

  const sharpen = (o.sharpen || 0) / 100;
  if (sharpen > 0 && cols > 2 && rows > 2) {
    const srcL = Float32Array.from(L);
    for (let y = 1; y < rows - 1; y++) {
      const rowOff = y * cols;
      for (let x = 1; x < cols - 1; x++) {
        const i = rowOff + x;
        const c = srcL[i];
        L[i] = clamp(c + sharpen * (4 * c - srcL[i - cols] - srcL[i + cols] - srcL[i - 1] - srcL[i + 1]));
      }
    }
  }

  const rampStr = o.charset === 'custom' ? (o.custom || '#') : (CHARSETS[o.charset] || CHARSETS.classic);
  const ramp = Array.from(rampStr);
  const n = ramp.length;
  const chars = new Array(N);
  const denom = n - 1 || 1;

  if (o.dither === 'floyd') {
    const w = Float32Array.from(L);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const v = clamp(w[i]);
        const q = Math.round(v * (n - 1));
        chars[i] = ramp[q];
        const e = v - q / denom;
        if (x + 1 < cols) w[i + 1] += (e * 7) / 16;
        if (y + 1 < rows) {
          if (x > 0) w[i + cols - 1] += (e * 3) / 16;
          w[i + cols] += (e * 5) / 16;
          if (x + 1 < cols) w[i + cols + 1] += e / 16;
        }
      }
    }
  } else if (o.dither === 'atkinson') {
    const w = Float32Array.from(L);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const v = clamp(w[i]);
        const q = Math.round(v * (n - 1));
        chars[i] = ramp[q];
        const e = (v - q / denom) / 8;
        if (x + 1 < cols) w[i + 1] += e;
        if (x + 2 < cols) w[i + 2] += e;
        if (y + 1 < rows) {
          if (x > 0) w[i + cols - 1] += e;
          w[i + cols] += e;
          if (x + 1 < cols) w[i + cols + 1] += e;
        }
        if (y + 2 < rows) w[i + cols * 2] += e;
      }
    }
  } else {
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        let v = L[i];
        if (o.dither === 'bayer') {
          v = clamp(v + (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47) / denom);
        }
        chars[i] = ramp[Math.round(v * (n - 1))];
      }
    }
  }

  let outChars = chars;
  if (o.edges) {
    const t = o.edgeT / 100;
    const E = new Array(N);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        if (x === 0 || y === 0 || x === cols - 1 || y === rows - 1) {
          E[i] = o.edgeOnly ? ' ' : chars[i];
          continue;
        }
        const p = (dx, dy) => L[i + dy * cols + dx];
        const gx = -p(-1, -1) - 2 * p(-1, 0) - p(-1, 1) + p(1, -1) + 2 * p(1, 0) + p(1, 1);
        const gy = -p(-1, -1) - 2 * p(0, -1) - p(1, -1) + p(-1, 1) + 2 * p(0, 1) + p(1, 1);
        const m = Math.hypot(gx, gy) / 4;
        if (m > t) {
          const a = ((Math.atan2(gy, gx) * 180) / Math.PI + 180) % 180;
          E[i] = a < 22.5 || a >= 157.5 ? '|' : a < 67.5 ? '\\' : a < 112.5 ? '-' : '/';
        } else {
          E[i] = o.edgeOnly ? ' ' : chars[i];
        }
      }
    }
    outChars = E;
  }

  if (cutoff > 0) {
    for (let i = 0; i < N; i++) {
      if (rawL[i] < cutoff) outChars[i] = ' ';
    }
  }

  const glitch = o.glitch || 0;
  if (glitch > 0 && cols > 1) {
    const prob = glitch / 300;
    const maxShift = Math.max(1, Math.floor(glitch / 8));
    for (let y = 0; y < rows; y++) {
      if (Math.random() < prob) {
        const mag = 1 + Math.floor(Math.random() * maxShift);
        const shift = Math.random() < 0.5 ? -mag : mag;
        const rowOff = y * cols;
        const rowCopy = outChars.slice(rowOff, rowOff + cols);
        for (let x = 0; x < cols; x++) {
          outChars[rowOff + x] = rowCopy[((x - shift) % cols + cols) % cols];
        }
      }
    }
  }

  return { cols, rows, chars: outChars, L, d, fac };
}

function draw(cv, o, src, ch) {
  const r = compute(o, src);
  if (!r) return null;

  const cw = ch * r.fac;
  const artW = Math.max(1, Math.round(r.cols * cw));
  const artH = Math.max(1, Math.round(r.rows * ch));
  const hasFrame = !!o.posterFrame;
  const pad = hasFrame ? Math.round(Math.min(artW, artH) * 0.06) : 0;
  const footerH = hasFrame ? Math.round(pad * 1.45) : 0;

  cv.width = artW + pad * 2;
  cv.height = artH + pad * 2 + footerH;
  const x = cv.getContext('2d');

  if (o.transparent && !hasFrame) {
    x.clearRect(0, 0, cv.width, cv.height);
  } else {
    x.fillStyle = hasFrame ? (o.frameColor || '#f2ede2') : o.bg;
    x.fillRect(0, 0, cv.width, cv.height);
    if (hasFrame && !o.transparent) {
      x.fillStyle = o.bg;
      x.fillRect(pad, pad, artW, artH);
    }
  }

  x.save();
  x.translate(pad, pad);

  const family = o.font === 'courier'
    ? '"Courier New",Courier,monospace'
    : o.font === 'fira'
      ? '"JetBrains Mono","Fira Code",Menlo,ui-monospace,monospace'
      : 'ui-monospace,"SF Mono",Menlo,monospace';
  x.font = `${o.bold ? 'bold ' : ''}${ch}px ${family}`;
  x.textBaseline = 'top';

  const A = hex(o.duoA);
  const B = hex(o.duoB);
  const M = hex(o.triMid || '#ff48b0');
  const sat = (o.sat == null ? 100 : o.sat) / 100;
  const gain = (o.gain == null ? 100 : o.gain) / 100;
  const hasGlow = (o.glow || 0) > 0;
  const chroma = (o.chroma || 0) * (ch / 12);

  if (chroma > 0.3) {
    x.globalAlpha = 0.5;
    x.fillStyle = '#ff2a5f';
    for (let y = 0; y < r.rows; y++) {
      const rowOff = y * r.cols;
      const py = y * ch;
      for (let xx = 0; xx < r.cols; xx++) {
        const c = r.chars[rowOff + xx];
        if (c === ' ' || c === undefined) continue;
        x.fillText(c, xx * cw - chroma, py);
      }
    }
    x.fillStyle = '#00e5ff';
    for (let y = 0; y < r.rows; y++) {
      const rowOff = y * r.cols;
      const py = y * ch;
      for (let xx = 0; xx < r.cols; xx++) {
        const c = r.chars[rowOff + xx];
        if (c === ' ' || c === undefined) continue;
        x.fillText(c, xx * cw + chroma, py);
      }
    }
    x.globalAlpha = 1;
  }

  x.shadowBlur = hasGlow ? (o.glow * ch) / 12 : 0;

  if (o.color === 'mono') {
    x.fillStyle = o.ink;
    if (hasGlow) x.shadowColor = o.ink;
    for (let y = 0; y < r.rows; y++) {
      const rowOff = y * r.cols;
      const py = y * ch;
      for (let xx = 0; xx < r.cols; xx++) {
        const c = r.chars[rowOff + xx];
        if (c === ' ' || c === undefined) continue;
        x.fillText(c, xx * cw, py);
      }
    }
  } else {
    for (let y = 0; y < r.rows; y++) {
      const rowOff = y * r.cols;
      const py = y * ch;
      for (let xx = 0; xx < r.cols; xx++) {
        const i = rowOff + xx;
        const c = r.chars[i];
        if (c === ' ' || c === undefined) continue;
        const col = _cellColor(o, r, i, xx, A, B, M, sat, gain);
        x.fillStyle = col;
        if (hasGlow) x.shadowColor = col;
        x.fillText(c, xx * cw, py);
      }
    }
  }

  x.shadowBlur = 0;

  if (o.scan) {
    x.fillStyle = 'rgba(0,0,0,.28)';
    for (let y = 0; y < artH; y += 3) {
      x.fillRect(0, y, artW, 1);
    }
  }

  if ((o.asciiText || '').trim()) {
    const tSize = Math.max(14, Math.round((artW * (o.asciiTextSize || 9)) / 100));
    const tx = (artW * (o.asciiTextX == null ? 50 : o.asciiTextX)) / 100;
    const ty = (artH * (o.asciiTextY == null ? 86 : o.asciiTextY)) / 100;
    x.save();
    x.font = `800 ${tSize}px "Helvetica Neue",-apple-system,sans-serif`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = o.asciiTextColor || '#ffffff';
    x.shadowColor = 'rgba(0,0,0,0.65)';
    x.shadowBlur = tSize * 0.25;
    x.fillText(o.asciiText.trim(), tx, ty);
    x.restore();
  }

  const vig = (o.vignette || 0) / 100;
  if (vig > 0) {
    const cx = artW / 2;
    const cy = artH / 2;
    const rad = Math.hypot(cx, cy);
    const [vr, vg, vb] = o.transparent ? [0, 0, 0] : hex(o.bg);
    const gr = x.createRadialGradient(cx, cy, rad * 0.25, cx, cy, rad);
    gr.addColorStop(0, `rgba(${vr},${vg},${vb},0)`);
    gr.addColorStop(1, `rgba(${vr},${vg},${vb},${vig})`);
    x.fillStyle = gr;
    x.fillRect(0, 0, artW, artH);
  }

  if ((o.grain || 0) > 0) {
    const alpha = (o.grain / 100) * 0.24;
    const count = Math.min(8000, Math.round((artW * artH) / 80));
    for (let k = 0; k < count; k++) {
      const gx = Math.random() * artW;
      const gy = Math.random() * artH;
      x.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
      x.fillRect(gx, gy, 1.5, 1.5);
    }
  }

  x.restore();

  if (hasFrame) {
    const [fr, fg, fb] = hex(o.frameColor || '#f2ede2');
    const isLightFrame = (0.299 * fr + 0.587 * fg + 0.114 * fb) > 128;
    const capCol = isLightFrame ? '#181818' : '#e6e6e6';
    x.strokeStyle = isLightFrame ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.2)';
    x.lineWidth = Math.max(1, pad * 0.04);
    x.strokeRect(pad, pad, artW, artH);
    const capY = pad + artH + footerH * 0.56;
    const capSize = Math.max(11, Math.round(footerH * 0.34));
    x.fillStyle = capCol;
    x.font = `600 ${capSize}px -apple-system,"Helvetica Neue",sans-serif`;
    x.textBaseline = 'middle';
    x.textAlign = 'left';
    x.fillText((o.posterTitle || 'STITCH × ASCII EDITION').toUpperCase(), pad, capY);
    x.textAlign = 'right';
    x.font = `${Math.max(10, Math.round(capSize * 0.85))}px ui-monospace,Menlo,monospace`;
    x.globalAlpha = 0.65;
    x.fillText(`${r.cols}×${r.rows} · ${o.charset.toUpperCase()}`, pad + artW, capY);
    x.globalAlpha = 1;
  }

  return r;
}

function asciiTargetPixels(o, artAspect) {
  const widthMm = Math.max(10, Number(o.widthMm) || 203.2);
  const heightMm = Math.max(10, Number(o.heightMm) || (widthMm * (artAspect || 1)));
  const dpi = Math.max(72, Number(o.dpi) || 300);
  let pxW = Math.max(64, Math.round((widthMm / 25.4) * dpi));
  let pxH = Math.max(64, Math.round((heightMm / 25.4) * dpi));
  const maxDim = 4800;
  if (Math.max(pxW, pxH) > maxDim) {
    const scale = maxDim / Math.max(pxW, pxH);
    pxW = Math.max(64, Math.round(pxW * scale));
    pxH = Math.max(64, Math.round(pxH * scale));
  }
  return [pxW, pxH];
}

function exportAsciiSizedCanvas(o, src) {
  const [sw, sh] = srcSize(src);
  if (!sw || !sh) return null;
  const artAspect = (o.lockRatio === false && o.widthMm > 0 && o.heightMm > 0)
    ? (o.heightMm / o.widthMm)
    : (sh / sw);
  const [pxW, pxH] = asciiTargetPixels(o, artAspect);
  const fac = 0.6 * ((o.spacing || 100) / 100);
  const cols = Math.max(1, o.cols || 120);
  const estCh = Math.max(8, Math.min(40, Math.round(pxW / (cols * fac))));
  const workCv = document.createElement('canvas');
  const r = draw(workCv, o, src, estCh);
  if (!r) return null;

  const outCv = document.createElement('canvas');
  if (o.lockRatio === false) {
    outCv.width = pxW;
    outCv.height = pxH;
  } else {
    const scale = Math.min(pxW / workCv.width, pxH / workCv.height);
    outCv.width = Math.max(1, Math.round(workCv.width * scale));
    outCv.height = Math.max(1, Math.round(workCv.height * scale));
  }
  const ctx = outCv.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(workCv, 0, 0, outCv.width, outCv.height);
  return outCv;
}

function exportAsciiSVG(r, o, ch = 16) {
  if (!r) return '';
  const cw = ch * r.fac;
  const W = Math.round(r.cols * cw);
  const H = Math.round(r.rows * ch);
  const unit = o.sizeUnit || 'px';
  const wMm = Math.max(10, Number(o.widthMm) || 203.2);
  const hMm = Math.max(10, Number(o.heightMm) || 254.0);
  let widthAttr = `${W}px`;
  let heightAttr = `${H}px`;
  if (unit === 'mm') {
    widthAttr = `${wMm.toFixed(1)}mm`;
    heightAttr = `${hMm.toFixed(1)}mm`;
  } else if (unit === 'cm') {
    widthAttr = `${(wMm / 10).toFixed(2)}cm`;
    heightAttr = `${(hMm / 10).toFixed(2)}cm`;
  } else if (unit === 'in') {
    widthAttr = `${(wMm / 25.4).toFixed(2)}in`;
    heightAttr = `${(hMm / 25.4).toFixed(2)}in`;
  }
  const par = o.lockRatio === false ? 'none' : 'xMidYMid meet';
  const A = hex(o.duoA), B = hex(o.duoB), M = hex(o.triMid || '#ff48b0');
  const sat = (o.sat == null ? 100 : o.sat) / 100;
  const gain = (o.gain == null ? 100 : o.gain) / 100;
  const esc = (str) => str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const family = o.font === 'courier' ? 'Courier New, monospace' : 'ui-monospace, Menlo, monospace';

  const lines = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${widthAttr}" height="${heightAttr}" preserveAspectRatio="${par}">`,
  ];
  if (!o.transparent) {
    lines.push(`<rect width="${W}" height="${H}" fill="${o.bg}"/>`);
  }
  lines.push(`<g font-family="${family}" font-size="${ch}" font-weight="${o.bold ? 'bold' : 'normal'}" dominant-baseline="hanging">`);

  if (o.color === 'mono') {
    for (let y = 0; y < r.rows; y++) {
      const row = r.chars.slice(y * r.cols, (y + 1) * r.cols).join('');
      if (!row.trim()) continue;
      lines.push(`<text x="0" y="${(y * ch).toFixed(1)}" fill="${o.ink}" xml:space="preserve">${esc(row)}</text>`);
    }
  } else {
    for (let y = 0; y < r.rows; y++) {
      const rowOff = y * r.cols;
      let tspans = '';
      for (let xx = 0; xx < r.cols; xx++) {
        const i = rowOff + xx;
        const c = r.chars[i];
        if (!c || c === ' ') continue;
        const col = _cellColor(o, r, i, xx, A, B, M, sat, gain);
        tspans += `<tspan x="${(xx * cw).toFixed(1)}" fill="${col}">${esc(c)}</tspan>`;
      }
      if (tspans) lines.push(`<text y="${(y * ch).toFixed(1)}">${tspans}</text>`);
    }
  }
  lines.push('</g></svg>');
  return lines.join('\n');
}

function exportAsciiHTML(r, o) {
  if (!r) return '';
  const A = hex(o.duoA), B = hex(o.duoB), M = hex(o.triMid || '#ff48b0');
  const sat = (o.sat == null ? 100 : o.sat) / 100;
  const gain = (o.gain == null ? 100 : o.gain) / 100;
  const esc = (str) => str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let body = '';
  for (let y = 0; y < r.rows; y++) {
    const rowOff = y * r.cols;
    for (let xx = 0; xx < r.cols; xx++) {
      const i = rowOff + xx;
      const c = r.chars[i] || ' ';
      if (c === ' ') {
        body += ' ';
      } else if (o.color === 'mono') {
        body += esc(c);
      } else {
        const col = _cellColor(o, r, i, xx, A, B, M, sat, gain);
        body += `<span style="color:${col}">${esc(c)}</span>`;
      }
    }
    body += '\n';
  }
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>ASCII Studio Export</title>
<style>body{margin:0;background:${o.bg};display:grid;place-items:center;min-height:100vh;padding:24px}pre{margin:0;color:${o.ink};font:10px/1.05 ui-monospace,Menlo,monospace;white-space:pre}</style>
</head><body><pre>${body}</pre></body></html>`;
}
