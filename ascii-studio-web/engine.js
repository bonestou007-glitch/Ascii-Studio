const CHARSETS = {
  classic: ' .:-=+*#%@',
  dense: " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
  blocks: ' ░▒▓█',
  dots: ' .·•●',
  binary: ' 01',
  lines: ' .-=≡',
};

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

const hex = (h) => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];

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

function compute(o, src) {
  const [sw, sh] = srcSize(src);
  if (!sw || !sh) return null;

  const fac = 0.6 * (o.spacing / 100);
  const cols = o.cols;
  const rows = Math.max(1, Math.round(cols * (sh / sw) * fac));

  _tmp.width = cols;
  _tmp.height = rows;
  _tctx.setTransform(1, 0, 0, 1, 0, 0);
  _tctx.clearRect(0, 0, cols, rows);
  if (o.mirror) {
    _tctx.setTransform(-1, 0, 0, 1, cols, 0);
  }
  _tctx.drawImage(src, 0, 0, cols, rows);
  _tctx.setTransform(1, 0, 0, 1, 0, 0);

  let d;
  try {
    d = _tctx.getImageData(0, 0, cols, rows).data;
  } catch {
    throw new Error('TAINTED');
  }

  const N = cols * rows;
  const rawL = new Float32Array(N);
  const L = new Float32Array(N);
  const f = Math.tan(((Math.min(o.contrast, 98) / 100) + 1) * Math.PI / 4);
  const bright = o.bright / 100;
  const invGamma = 1 / o.gamma;
  const cutoff = (o.cutoff || 0) / 100;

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

  if (o.dither === 'floyd') {
    const w = Float32Array.from(L);
    const denom = n - 1 || 1;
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
  } else {
    const denom = n - 1 || 1;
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
  const x = cv.getContext('2d');
  cv.width = Math.max(1, Math.round(r.cols * cw));
  cv.height = Math.max(1, Math.round(r.rows * ch));

  if (o.transparent) {
    x.clearRect(0, 0, cv.width, cv.height);
  } else {
    x.fillStyle = o.bg;
    x.fillRect(0, 0, cv.width, cv.height);
  }

  const family = o.font === 'courier'
    ? '"Courier New",Courier,monospace'
    : 'ui-monospace,"SF Mono",Menlo,monospace';
  x.font = `${o.bold ? 'bold ' : ''}${ch}px ${family}`;
  x.textBaseline = 'top';

  const A = hex(o.duoA);
  const B = hex(o.duoB);
  const sat = (o.sat == null ? 100 : o.sat) / 100;
  const gain = (o.gain == null ? 100 : o.gain) / 100;
  const hasGlow = (o.glow || 0) > 0;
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

        let col;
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
          col = `rgb(${rr | 0},${gg | 0},${bb | 0})`;
        } else if (o.color === 'duotone') {
          const t = o.invert ? 1 - r.L[i] : r.L[i];
          col = `rgb(${(A[0] + (B[0] - A[0]) * t) | 0},${(A[1] + (B[1] - A[1]) * t) | 0},${(A[2] + (B[2] - A[2]) * t) | 0})`;
        } else {
          col = `hsl(${(r.L[i] * 260 + (xx / r.cols) * 100) % 360} 95% ${48 + r.L[i] * 22}%)`;
        }
        x.fillStyle = col;
        if (hasGlow) x.shadowColor = col;
        x.fillText(c, xx * cw, py);
      }
    }
  }

  x.shadowBlur = 0;

  if (o.scan) {
    x.fillStyle = 'rgba(0,0,0,.28)';
    for (let y = 0; y < cv.height; y += 3) {
      x.fillRect(0, y, cv.width, 1);
    }
  }

  const vig = (o.vignette || 0) / 100;
  if (vig > 0) {
    const cx = cv.width / 2;
    const cy = cv.height / 2;
    const rad = Math.hypot(cx, cy);
    const [vr, vg, vb] = o.transparent ? [0, 0, 0] : hex(o.bg);
    const gr = x.createRadialGradient(cx, cy, rad * 0.25, cx, cy, rad);
    gr.addColorStop(0, `rgba(${vr},${vg},${vb},0)`);
    gr.addColorStop(1, `rgba(${vr},${vg},${vb},${vig})`);
    x.fillStyle = gr;
    x.fillRect(0, 0, cv.width, cv.height);
  }

  return r;
}
