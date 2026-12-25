// STITCH × ASCII Studio Pro — Hyper-Realistic 3D Rayon Embroidery Engine
// Features:
// - Pre-stitch photo adjustments (brightness, contrast, saturation, rotate, mirror)
// - Paint/erase mask layer support for direct canvas retouching
// - Vector contour tracing (Marching Squares + Chaikin smooth + Ramer-Douglas-Peucker straighten)
// - True 3D cylindrical rayon thread fill textures + specular sheen variation + directional pillowing
// - True perpendicular stitched satin/merrowed border (auto-matched edge color or custom)
// - Live animated Stitch Simulator with glowing needle crosshair
// - Binary encoders: .DST (Tajima), .PES (Brother), .JEF (Janome), .EXP (Melco/Bernina), .SVG, Spec Sheet HTML

const EMB_HOOPS = {
  '100x100': { name: '4×4 in (100×100 mm)', w: 100, h: 100, pesCode: 0, jefCode: 0 },
  '130x180': { name: '5×7 in (130×180 mm)', w: 130, h: 180, pesCode: 1, jefCode: 1 },
  '150x240': { name: '6×10 in (150×240 mm)', w: 150, h: 240, pesCode: 1, jefCode: 2 },
};

const EMB_FABRICS = {
  cotton: { name: 'Cotton', bg: '#f4f0e6', weave: 'rgba(130,115,95,0.09)', dark: false },
  linen: { name: 'Linen', bg: '#e3d8c3', weave: 'rgba(110,92,68,0.14)', dark: false },
  denim: { name: 'Denim', bg: '#283d59', weave: 'rgba(200,220,255,0.10)', dark: true },
  twill: { name: 'Black Twill', bg: '#16171a', weave: 'rgba(255,255,255,0.06)', dark: true },
  canvas: { name: 'Canvas', bg: '#ece4d2', weave: 'rgba(90,78,60,0.13)', dark: false },
  felt: { name: 'Charcoal Felt', bg: '#2c2f34', weave: 'rgba(255,255,255,0.05)', dark: true },
  custom: { name: 'Custom', bg: '#ebe5d8', weave: 'rgba(120,110,95,0.08)', dark: false },
  transparent: { name: 'Transparent', bg: 'transparent', weave: null, dark: false },
};

const EMB_TYPO_STYLES = {
  varsity: { name: 'Varsity Block', font: '900 {s}px "Impact","Arial Black",sans-serif', stroke: true, upper: true },
  serif: { name: 'Classic Serif', font: '700 {s}px "Iowan Old Style",Georgia,Palatino,serif', stroke: false, upper: false },
  script: { name: 'Script Cursive', font: 'italic 700 {s}px "Brush Script MT","Snell Roundhand",cursive,serif', stroke: false, upper: false },
  modern: { name: 'Modern Sans', font: '800 {s}px -apple-system,BlinkMacSystemFont,"Helvetica Neue",sans-serif', stroke: false, upper: false },
  gothic: { name: 'Gothic Black', font: '700 {s}px "Baskerville","Times New Roman",serif', stroke: true, upper: true, tracking: 2 },
  typewriter: { name: 'Typewriter', font: '700 {s}px "Courier New",Courier,monospace', stroke: false, upper: false },
  retro: { name: 'Retro Poster', font: '900 italic {s}px "Arial Black",Impact,sans-serif', stroke: false, upper: true },
  hand: { name: 'Handwritten', font: '700 {s}px "Marker Felt","Comic Sans MS",cursive,sans-serif', stroke: false, upper: false },
  outline: { name: 'Satin Outline', font: '900 {s}px "Arial Black",sans-serif', strokeOnly: true, upper: true },
  arched: { name: 'Arched Banner', font: '800 {s}px "Georgia",serif', archDefault: 45, upper: true },
};

const EMB_PALETTE_PRESETS = {
  auto: null,
  pastel: ['#f7b2bd', '#ffd6a5', '#caffbf', '#a0c4ff', '#bdb2ff', '#ffadad', '#9bf6ff', '#fdffb6'],
  neon: ['#ff2a85', '#00f5d4', '#fee440', '#9b5de5', '#00bbf9', '#ff6d00', '#39ff14', '#ffffff'],
  vintage: ['#8c2f39', '#c88d55', '#3e5c49', '#2b3a4a', '#d9c5a0', '#6d4c3d', '#b56576', '#1f2421'],
  goldwork: ['#f5d76e', '#d4af37', '#b8860b', '#8b6508', '#fff4cc', '#3b2f1e', '#c9a227', '#1a1610'],
  denim: ['#f7f3e8', '#e6b89c', '#c8553d', '#588b8b', '#ffd5c2', '#1d3557', '#a8dadc', '#f4a261'],
  sakura: ['#ffb7c5', '#ff6f91', '#c9184a', '#590d22', '#fff0f3', '#a4133c', '#ffccd5', '#3a0ca3'],
  mono: ['#111111', '#383838', '#606060', '#8a8a8a', '#b5b5b5', '#dcdcdc', '#f5f5f5', '#000000'],
};

const BROTHER_PEC_PALETTE = [
  [0, 0, 0],
  [26, 10, 148], [15, 117, 255], [0, 147, 76], [186, 189, 182], [236, 0, 0],
  [228, 153, 90], [204, 72, 171], [253, 196, 250], [221, 132, 205], [107, 169, 223],
  [227, 168, 87], [167, 152, 197], [254, 240, 105], [106, 28, 138], [21, 132, 102],
  [247, 171, 166], [238, 142, 40], [239, 117, 168], [240, 240, 240], [0, 0, 0],
  [145, 92, 144], [181, 148, 116], [178, 175, 212], [255, 255, 255], [243, 145, 120],
  [255, 127, 0], [182, 113, 87], [236, 95, 103], [249, 147, 188], [252, 242, 148],
  [240, 240, 240], [101, 194, 200], [253, 181, 192], [240, 110, 170], [233, 60, 125],
  [184, 151, 90], [109, 155, 70], [190, 215, 121], [242, 142, 43], [163, 73, 164],
  [75, 139, 190], [180, 180, 180], [255, 220, 0], [130, 82, 1], [150, 200, 162],
  [255, 182, 193], [176, 48, 96], [255, 165, 0], [0, 128, 128], [139, 69, 19],
  [255, 215, 0], [112, 128, 144], [220, 20, 60], [65, 105, 225], [34, 139, 34],
  [255, 99, 71], [199, 21, 133], [72, 61, 139], [218, 165, 32], [46, 139, 87],
  [205, 92, 92], [100, 149, 237], [128, 0, 0], [64, 64, 64],
];

function embRgbToHex(r, g, b) {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

function embHexToRgb(h) {
  if (!h || h.length < 7) return [0, 0, 0];
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}

function embShadeHex(hexStr, mult) {
  const [r, g, b] = embHexToRgb(hexStr);
  return embRgbToHex(r * mult, g * mult, b * mult);
}

function embMixHex(hexStr, targetRgb, t) {
  const [r, g, b] = embHexToRgb(hexStr);
  return embRgbToHex(r + (targetRgb[0] - r) * t, g + (targetRgb[1] - g) * t, b + (targetRgb[2] - b) * t);
}

function nearestBrotherColor(hexStr) {
  const [r, g, b] = embHexToRgb(hexStr);
  let bestIdx = 20;
  let bestDist = Infinity;
  for (let i = 1; i < BROTHER_PEC_PALETTE.length; i++) {
    const [pr, pg, pb] = BROTHER_PEC_PALETTE[i];
    const d = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2;
    if (d < bestDist) { bestDist = d; bestIdx = i; }
  }
  return bestIdx;
}

function quantizePalette(rgba, w, h, k, removeBg, bgTolerance) {
  const samples = [];
  const stride = Math.max(1, Math.floor((w * h) / 4000));

  const corners = [0, (w - 1) * 4, ((h - 1) * w) * 4, ((h - 1) * w + (w - 1)) * 4];
  let br = 0, bg = 0, bb = 0, bc = 0;
  for (const idx of corners) {
    if (rgba[idx + 3] > 20) {
      br += rgba[idx]; bg += rgba[idx + 1]; bb += rgba[idx + 2]; bc++;
    }
  }
  const bgRef = bc ? [br / bc, bg / bc, bb / bc] : [255, 255, 255];
  const tolSq = (bgTolerance * 2.55) * (bgTolerance * 2.55) * 3;

  for (let i = 0; i < w * h; i += stride) {
    const p = i * 4;
    if (rgba[p + 3] < 96) continue;
    const r = rgba[p], g = rgba[p + 1], b = rgba[p + 2];
    if (removeBg) {
      const dist = (r - bgRef[0]) ** 2 + (g - bgRef[1]) ** 2 + (b - bgRef[2]) ** 2;
      if (dist <= tolSq) continue;
    }
    samples.push([r, g, b]);
  }

  if (!samples.length) return { colors: [[220, 120, 60]], bgRef, tolSq };

  const centers = [samples[Math.floor(samples.length / 2)].slice()];
  while (centers.length < k && centers.length < samples.length) {
    let bestPt = samples[0], bestD = -1;
    for (let i = 0; i < samples.length; i++) {
      const pt = samples[i];
      let minD = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const d = (pt[0] - centers[c][0]) ** 2 + (pt[1] - centers[c][1]) ** 2 + (pt[2] - centers[c][2]) ** 2;
        if (d < minD) minD = d;
      }
      if (minD > bestD) { bestD = minD; bestPt = pt; }
    }
    centers.push(bestPt.slice());
  }

  let counts = centers.map(() => 0);
  for (let iter = 0; iter < 6; iter++) {
    const sum = centers.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < samples.length; i++) {
      const pt = samples[i];
      let best = 0, bestD = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const d = (pt[0] - centers[c][0]) ** 2 + (pt[1] - centers[c][1]) ** 2 + (pt[2] - centers[c][2]) ** 2;
        if (d < bestD) { bestD = d; best = c; }
      }
      sum[best][0] += pt[0]; sum[best][1] += pt[1]; sum[best][2] += pt[2]; sum[best][3] += 1;
    }
    for (let c = 0; c < centers.length; c++) {
      if (sum[c][3] > 0) {
        centers[c][0] = Math.round(sum[c][0] / sum[c][3]);
        centers[c][1] = Math.round(sum[c][1] / sum[c][3]);
        centers[c][2] = Math.round(sum[c][2] / sum[c][3]);
      }
      counts[c] = sum[c][3];
    }
  }

  // Area-first order: largest base color (#0) sews FIRST underneath, smaller details sew AFTER on top!
  const ranked = centers.map((c, idx) => ({ c, n: counts[idx] }));
  ranked.sort((a, b) => b.n - a.n);
  return { colors: ranked.map((x) => x.c), bgRef, tolSq };
}

function drawTypographyMask(ctx, W, H, o) {
  const txt = (o.text || '').trim();
  if (!txt) return;
  const st = EMB_TYPO_STYLES[o.typoStyle] || EMB_TYPO_STYLES.varsity;
  const lines = (st.upper ? txt.toUpperCase() : txt).split('\n');
  const pxSize = Math.max(12, Math.round((W * (o.textSize || 16)) / 100));
  const cx = (W * (o.textX == null ? 50 : o.textX)) / 100;
  const cy = (H * (o.textY == null ? 84 : o.textY)) / 100;
  const rot = ((o.textRot || 0) * Math.PI) / 180;
  const arc = o.textArc != null ? o.textArc : (st.archDefault || 0);
  const letterSp = (o.textSpacing || 0) + (st.tracking || 0);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.font = st.font.replace('{s}', String(pxSize));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2, pxSize * 0.11);

  const lineH = pxSize * 1.18;
  const startY = -((lines.length - 1) * lineH) / 2;

  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    const ly = startY + li * lineH;

    if (Math.abs(arc) > 2) {
      const chars = Array.from(line);
      const widths = chars.map((ch) => ctx.measureText(ch).width + letterSp);
      const totalW = widths.reduce((a, b) => a + b, 0);
      const radius = Math.max(pxSize * 1.4, (W * 0.9) / (Math.abs(arc) / 30));
      const sign = arc >= 0 ? 1 : -1;
      const totalAngle = totalW / radius;
      let curAngle = -totalAngle / 2;

      for (let ci = 0; ci < chars.length; ci++) {
        const cw = widths[ci];
        const a = curAngle + (cw / 2) / radius;
        ctx.save();
        ctx.translate(0, sign * radius + ly);
        ctx.rotate(sign * a);
        ctx.translate(0, -sign * radius);
        if (st.strokeOnly) ctx.strokeText(chars[ci], 0, 0);
        else {
          ctx.fillText(chars[ci], 0, 0);
          if (st.stroke) ctx.strokeText(chars[ci], 0, 0);
        }
        ctx.restore();
        curAngle += cw / radius;
      }
    } else if (letterSp !== 0) {
      const chars = Array.from(line);
      const widths = chars.map((ch) => ctx.measureText(ch).width + letterSp);
      const totalW = widths.reduce((a, b) => a + b, 0);
      let x = -totalW / 2;
      for (let ci = 0; ci < chars.length; ci++) {
        const cw = widths[ci];
        if (st.strokeOnly) ctx.strokeText(chars[ci], x + cw / 2, ly);
        else {
          ctx.fillText(chars[ci], x + cw / 2, ly);
          if (st.stroke) ctx.strokeText(chars[ci], x + cw / 2, ly);
        }
        x += cw;
      }
    } else {
      if (st.strokeOnly) ctx.strokeText(line, 0, ly);
      else {
        ctx.fillText(line, 0, ly);
        if (st.stroke) ctx.strokeText(line, 0, ly);
      }
    }
  }
  ctx.restore();
}

function cleanGrid(grid, gw, gh, passes) {
  const tmp = new Int16Array(grid.length);
  const votes = new Map();
  for (let p = 0; p < passes; p++) {
    tmp.set(grid);
    for (let y = 1; y < gh - 1; y++) {
      for (let x = 1; x < gw - 1; x++) {
        votes.clear();
        let best = tmp[y * gw + x], bestN = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const v = tmp[(y + dy) * gw + (x + dx)];
            const n = (votes.get(v) || 0) + 1;
            votes.set(v, n);
            if (n > bestN) { bestN = n; best = v; }
          }
        }
        if (bestN >= 5) grid[y * gw + x] = best;
      }
    }
  }
}

function traceMaskContours(grid, gw, gh, predicate) {
  const pw = gw + 2;
  const ph = gh + 2;
  const bin = new Uint8Array(pw * ph);
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      if (predicate(grid[y * gw + x])) bin[(y + 1) * pw + (x + 1)] = 1;
    }
  }

  const nextMap = new Map();
  const addSeg = (ax, ay, bx, by) => {
    const k = ax * 100000 + ay;
    const list = nextMap.get(k);
    if (list) list.push([bx, by]);
    else nextMap.set(k, [[bx, by]]);
  };

  for (let y = 0; y < ph - 1; y++) {
    for (let x = 0; x < pw - 1; x++) {
      const code =
        (bin[y * pw + x] << 3) |
        (bin[y * pw + (x + 1)] << 2) |
        (bin[(y + 1) * pw + (x + 1)] << 1) |
        bin[(y + 1) * pw + x];
      if (code === 0 || code === 15) continue;
      const tx = 2 * x + 1, ty = 2 * y;
      const rx = 2 * x + 2, ry = 2 * y + 1;
      const bx = 2 * x + 1, by = 2 * y + 2;
      const lx = 2 * x, ly = 2 * y + 1;
      switch (code) {
        case 1: addSeg(bx, by, lx, ly); break;
        case 2: addSeg(rx, ry, bx, by); break;
        case 3: addSeg(rx, ry, lx, ly); break;
        case 4: addSeg(tx, ty, rx, ry); break;
        case 5: addSeg(tx, ty, rx, ry); addSeg(bx, by, lx, ly); break;
        case 6: addSeg(tx, ty, bx, by); break;
        case 7: addSeg(tx, ty, lx, ly); break;
        case 8: addSeg(lx, ly, tx, ty); break;
        case 9: addSeg(bx, by, tx, ty); break;
        case 10: addSeg(lx, ly, tx, ty); addSeg(rx, ry, bx, by); break;
        case 11: addSeg(rx, ry, tx, ty); break;
        case 12: addSeg(lx, ly, rx, ry); break;
        case 13: addSeg(bx, by, rx, ry); break;
        case 14: addSeg(lx, ly, bx, by); break;
      }
    }
  }

  const loops = [];
  for (const [startKey, list] of nextMap) {
    while (list.length) {
      const sx = Math.floor(startKey / 100000);
      const sy = startKey - sx * 100000;
      const loop = [[(sx - 2) * 0.5, (sy - 2) * 0.5]];
      let cur = list.pop();
      let guard = 0;
      while (cur && guard++ < 200000) {
        const cx = cur[0], cy = cur[1];
        if (cx === sx && cy === sy) break;
        loop.push([(cx - 2) * 0.5, (cy - 2) * 0.5]);
        const nxtList = nextMap.get(cx * 100000 + cy);
        cur = nxtList && nxtList.length ? nxtList.pop() : null;
      }
      if (loop.length >= 3) loops.push(loop);
    }
  }
  return loops;
}

function _ptSegDistSq(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-9) return (p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2));
  const px = a[0] + t * dx, py = a[1] + t * dy;
  return (p[0] - px) ** 2 + (p[1] - py) ** 2;
}

// Light 1-px de-staircase filter: smooths tiny Marching-Squares steps without rounding sharp corners
function deStaircaseLoop(pts) {
  const n = pts.length;
  if (n < 5) return pts;
  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 1 + n) % n];
    const b = pts[i];
    const c = pts[(i + 1) % n];
    const d1 = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const d2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
    if (d1 <= 1.15 && d2 <= 1.15) {
      out[i] = [0.25 * a[0] + 0.5 * b[0] + 0.25 * c[0], 0.25 * a[1] + 0.5 * b[1] + 0.25 * c[1]];
    } else {
      out[i] = [b[0], b[1]];
    }
  }
  return out;
}

// Multi-anchor closed-loop RDP simplification: keeps sharp tips, eliminates wavy edge bumps
function simplifyClosedLoop(pts, eps) {
  const n = pts.length;
  if (n <= 4 || eps <= 0) return pts;

  // Find up to 8 directional extremum anchors along 4 axes
  const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
  const anchorSet = new Set();
  for (const [dx, dy] of dirs) {
    let minI = 0, maxI = 0, minV = Infinity, maxV = -Infinity;
    for (let i = 0; i < n; i++) {
      const v = pts[i][0] * dx + pts[i][1] * dy;
      if (v < minV) { minV = v; minI = i; }
      if (v > maxV) { maxV = v; maxI = i; }
    }
    anchorSet.add(minI);
    anchorSet.add(maxI);
  }
  const anchors = [...anchorSet].sort((a, b) => a - b);
  if (anchors.length < 2) return pts;

  const eps2 = eps * eps;
  const rdp = (arr) => {
    if (arr.length <= 2) return arr;
    let maxS = -1, idx = 0;
    const first = arr[0], last = arr[arr.length - 1];
    for (let i = 1; i < arr.length - 1; i++) {
      const d = _ptSegDistSq(arr[i], first, last);
      if (d > maxS) { maxS = d; idx = i; }
    }
    if (maxS > eps2) {
      const left = rdp(arr.slice(0, idx + 1));
      const right = rdp(arr.slice(idx));
      return left.slice(0, -1).concat(right);
    }
    return [first, last];
  };

  let merged = [];
  for (let a = 0; a < anchors.length; a++) {
    const start = anchors[a];
    const end = anchors[(a + 1) % anchors.length];
    const arc = end > start
      ? pts.slice(start, end + 1)
      : pts.slice(start).concat(pts.slice(0, end + 1));
    const simp = rdp(arc);
    merged = merged.concat(simp.slice(0, -1));
  }

  // Deduplicate consecutive near-identical vertices BEFORE checking redundancy
  const dedup = [];
  for (let i = 0; i < merged.length; i++) {
    const p = merged[i];
    const prev = dedup[dedup.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 0.75) {
      dedup.push(p);
    }
  }
  if (dedup.length > 2 && Math.hypot(dedup[0][0] - dedup[dedup.length - 1][0], dedup[0][1] - dedup[dedup.length - 1][1]) <= 0.75) {
    dedup.pop();
  }
  merged = dedup;

  // Drop redundant vertices ONE AT A TIME so two adjacent points never wipe out a real corner!
  let changed = true;
  let guard = 0;
  while (changed && merged.length > 3 && guard++ < 64) {
    changed = false;
    const m = merged.length;
    for (let i = 0; i < m; i++) {
      const prev = merged[(i - 1 + m) % m];
      const cur = merged[i];
      const nxt = merged[(i + 1) % m];
      if (_ptSegDistSq(cur, prev, nxt) <= eps2) {
        merged.splice(i, 1);
        changed = true;
        break;
      }
    }
  }

  return merged.length >= 3 ? merged : pts;
}

// Merge consecutive vertices whose turn angle is smaller than maxAngleDeg into one dead-straight edge
function mergeCollinearVertices(pts, maxAngleDeg) {
  let cur = pts;
  let changed = true;
  let guard = 0;
  const maxRad = (maxAngleDeg * Math.PI) / 180;
  while (changed && cur.length > 3 && guard++ < 6) {
    changed = false;
    const m = cur.length;
    const next = [];
    for (let i = 0; i < m; i++) {
      const a = cur[(i - 1 + m) % m];
      const b = cur[i];
      const c = cur[(i + 1) % m];
      const v1x = b[0] - a[0], v1y = b[1] - a[1];
      const v2x = c[0] - b[0], v2y = c[1] - b[1];
      const l1 = Math.hypot(v1x, v1y), l2 = Math.hypot(v2x, v2y);
      if (l1 < 0.05 || l2 < 0.05) { changed = true; continue; }
      const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
      const turn = Math.acos(dot);
      if (turn < maxRad) changed = true;
      else next.push(b);
    }
    if (next.length >= 3) cur = next;
    else break;
  }
  return cur;
}

// Snap near-cardinal / near-45° edges to exact 0°, 45°, 90°, 135°, 180° directions
function snapLoopAngles(pts, tolDeg = 7) {
  const n = pts.length;
  if (n < 3) return pts;
  const out = pts.map((p) => [p[0], p[1]]);
  const tolRad = (tolDeg * Math.PI) / 180;
  const step = Math.PI / 4; // 45° increments
  for (let i = 0; i < n; i++) {
    const a = out[i];
    const b = out[(i + 1) % n];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    if (len < 1.5) continue;
    const ang = Math.atan2(dy, dx);
    const snapped = Math.round(ang / step) * step;
    if (Math.abs(ang - snapped) <= tolRad) {
      const mx = (a[0] + b[0]) * 0.5;
      const my = (a[1] + b[1]) * 0.5;
      const hx = Math.cos(snapped) * len * 0.5;
      const hy = Math.sin(snapped) * len * 0.5;
      a[0] = mx - hx; a[1] = my - hy;
      b[0] = mx + hx; b[1] = my + hy;
    }
  }
  return out;
}

function smoothClosedLoop(pts, passes) {
  let cur = pts;
  for (let p = 0; p < passes; p++) {
    if (cur.length < 3 || cur.length > 4000) break;
    const next = [];
    const n = cur.length;
    for (let i = 0; i < n; i++) {
      const a = cur[i], b = cur[(i + 1) % n];
      next.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]);
      next.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    cur = next;
  }
  return cur;
}

// Corner-preserving Chaikin smoothing: keeps sharp corners pinned while rounding smooth curves
function smoothPreserveCorners(pts, passes, cornerDeg = 42) {
  let cur = pts;
  for (let p = 0; p < passes; p++) {
    if (cur.length < 3 || cur.length > 6000) break;
    const next = [];
    const n = cur.length;
    for (let i = 0; i < n; i++) {
      const prev = cur[(i - 1 + n) % n];
      const a = cur[i];
      const b = cur[(i + 1) % n];
      const v1x = a[0] - prev[0], v1y = a[1] - prev[1];
      const v2x = b[0] - a[0], v2y = b[1] - a[1];
      const l1 = Math.hypot(v1x, v1y), l2 = Math.hypot(v2x, v2y);
      let turnDeg = 0;
      if (l1 > 1e-6 && l2 > 1e-6) {
        const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
        turnDeg = (Math.acos(dot) * 180) / Math.PI;
      }
      if (turnDeg >= cornerDeg) {
        next.push([a[0], a[1]]);
        next.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]);
      } else {
        next.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]);
        next.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
      }
    }
    cur = next;
  }
  return mergeCollinearVertices(cur, 0.5);
}

function processLoops(loops, edgeSmooth, edgeStraighten, snapAngles = false) {
  const straightPct = Math.max(0, Math.min(100, Number(edgeStraighten) || 0));
  // Keep small dark features (eyes, mouth, seeds) clean: apply straight simplification more gently on tiny loops
  const loopBBox = (lp) => {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of lp) {
      if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];
      if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];
    }
    return Math.max(maxX - minX, maxY - minY);
  };
  return loops.map((loop) => {
    let cur = loop;
    if (straightPct > 0) {
      // Straight-line geometric mode: NO post-Chaikin curve rounding! Line is line!
      cur = deStaircaseLoop(cur);
      const span = loopBBox(cur);
      // Scale tolerance down for small shapes (eyes, seeds, thin mouth lines) so they never get chewed up!
      const eps = Math.min(span * 0.08, 0.35 + (straightPct / 100) * 4.5);
      if (eps > 0.2) cur = simplifyClosedLoop(cur, eps);
      const maxTurn = span < 28 ? 4 : (2 + (straightPct / 100) * 14);
      cur = mergeCollinearVertices(cur, maxTurn);
      if (snapAngles) cur = snapLoopAngles(cur, 7);
    } else {
      // Vector Clean mode: straight sides stay dead-straight, corners stay sharp, curves stay smooth!
      cur = deStaircaseLoop(cur);
      const span = loopBBox(cur);
      const eps = Math.min(span * 0.05, 0.9 + (Number(edgeSmooth) || 0) * 0.14);
      if (eps > 0.2) cur = simplifyClosedLoop(cur, eps);
      cur = mergeCollinearVertices(cur, 1.5);
      const passes = Math.max(0, Math.min(4, Math.round((Number(edgeSmooth) || 0) / 2.5)));
      if (passes > 0) cur = smoothPreserveCorners(cur, passes, 28 + (Number(edgeSmooth) || 0) * 3);
      if (snapAngles) cur = snapLoopAngles(cur, 7);
    }
    return cur;
  });
}

function resampleClosedLoop(loop, spacing) {
  if (!loop || loop.length < 3 || spacing <= 0) return loop;
  const out = [];
  const n = loop.length;
  let rem = 0;
  let prev = loop[0];
  out.push(prev);
  for (let i = 1; i <= n; i++) {
    const cur = loop[i % n];
    let dx = cur[0] - prev[0], dy = cur[1] - prev[1];
    let dist = Math.hypot(dx, dy);
    if (dist < 1e-6) continue;
    let ux = dx / dist, uy = dy / dist;
    let d = spacing - rem;
    while (d <= dist) {
      const px = prev[0] + ux * d;
      const py = prev[1] + uy * d;
      out.push([px, py]);
      d += spacing;
    }
    rem = dist - (d - spacing);
    prev = cur;
  }
  return out.length >= 3 ? out : loop;
}

function drawLoopsToCtx(ctx, loops, sx, sy) {
  ctx.beginPath();
  for (const loop of loops) {
    if (loop.length < 3) continue;
    ctx.moveTo(loop[0][0] * sx, loop[0][1] * sy);
    for (let i = 1; i < loop.length; i++) ctx.lineTo(loop[i][0] * sx, loop[i][1] * sy);
    ctx.closePath();
  }
  ctx.fill('evenodd');
}

function _embCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  return c;
}

function refineGridContours(grid, gw, gh, numSlots, edgeSmooth, edgeStraighten) {
  const c = _embCanvas(gw, gh);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const newGrid = new Int16Array(gw * gh);
  newGrid.fill(-1);

  for (let slot = 0; slot < numSlots; slot++) {
    const rawLoops = traceMaskContours(grid, gw, gh, (v) => v === slot);
    if (!rawLoops.length) continue;
    const loops = processLoops(rawLoops, edgeSmooth, edgeStraighten);
    ctx.clearRect(0, 0, gw, gh);
    ctx.fillStyle = '#ffffff';
    drawLoopsToCtx(ctx, loops, 1, 1);
    const d = ctx.getImageData(0, 0, gw, gh).data;
    for (let i = 0; i < gw * gh; i++) {
      if (d[i * 4 + 3] >= 120) newGrid[i] = slot;
    }
  }
  grid.set(newGrid);
}

// Compute the dominant saturated perimeter thread slot (ignores gray/white drop shadows!)
function findAutoBorderSlot(grid, gw, gh, threads) {
  const maxPhotoSlot = threads.length;
  const counts = new Map();
  const margin = 4;
  for (let y = margin; y < gh - margin; y++) {
    for (let x = margin; x < gw - margin; x++) {
      const v = grid[y * gw + x];
      if (v < 0 || v >= maxPhotoSlot) continue;
      if (
        grid[(y - margin) * gw + x] < 0 ||
        grid[(y + margin) * gw + x] < 0 ||
        grid[y * gw + (x - margin)] < 0 ||
        grid[y * gw + (x + margin)] < 0
      ) {
        counts.set(v, (counts.get(v) || 0) + 1);
      }
    }
  }
  let bestSlot = 0, bestScore = -1;
  for (const [slot, n] of counts) {
    const [r, g, b] = embHexToRgb(threads[slot].hex);
    const maxC = Math.max(r, g, b), minC = Math.min(r, g, b);
    const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
    const score = sat < 0.25 ? n * 0.05 : n * (1 + sat * 4);
    if (score > bestScore) { bestScore = score; bestSlot = slot; }
  }
  return bestSlot;
}

// Build complete stitch plan (in mm centered at 0,0) + metadata for realistic renderer & exporters
function buildEmbroideryPlan(imgEl, o, paintMask) {
  const designWmm = Math.max(10, Math.min(500, Number(o.widthMm) || 100));
  const designHmm = Math.max(10, Math.min(500, Number(o.heightMm) || 100));
  const padFactor = o.showHoop ? 1.14 : 1.04;
  const maxDimMm = Math.max(designWmm, designHmm);
  const hoop = {
    name: `${designWmm.toFixed(1)}×${designHmm.toFixed(1)} mm`,
    w: Math.round(designWmm * padFactor * 10) / 10,
    h: Math.round(designHmm * padFactor * 10) / 10,
    pesCode: maxDimMm > 100 ? 1 : 0,
    jefCode: maxDimMm > 140 ? 2 : maxDimMm > 100 ? 1 : 0,
  };

  const gridRes = o.gridRes || 420;
  const rotDeg = ((o.adjRotate || 0) % 360 + 360) % 360;
  const swapWH = rotDeg === 90 || rotDeg === 270;
  const aspect = designWmm / designHmm;
  let gw = gridRes;
  let gh = gridRes;
  if (aspect >= 1) {
    gw = gridRes;
    gh = Math.max(32, Math.round(gridRes / aspect));
  } else {
    gh = gridRes;
    gw = Math.max(32, Math.round(gridRes * aspect));
  }
  const mmPerPx = designWmm / gw;

  const work = _embCanvas(gw, gh);
  const wctx = work.getContext('2d', { willReadFrequently: true });

  let rgba = null;
  let extracted = [];
  let bgRef = [255, 255, 255];
  let tolSq = 0;

  if (!o.textOnly && imgEl && imgEl.naturalWidth) {
    wctx.save();
    wctx.clearRect(0, 0, gw, gh);
    const bright = 100 + (o.adjBright || 0) * 1.6;
    const contr = 100 + (o.adjContrast || 0) * 1.4;
    const sat = o.adjSat == null ? 100 : o.adjSat;
    wctx.filter = `brightness(${bright}%) contrast(${contr}%) saturate(${sat}%)`;
    wctx.translate(gw / 2, gh / 2);
    if (o.adjMirror) wctx.scale(-1, 1);
    if (rotDeg) wctx.rotate((rotDeg * Math.PI) / 180);
    if (swapWH) wctx.drawImage(imgEl, -gh / 2, -gw / 2, gh, gw);
    else wctx.drawImage(imgEl, -gw / 2, -gh / 2, gw, gh);
    wctx.restore();
    wctx.filter = 'none';

    rgba = wctx.getImageData(0, 0, gw, gh).data;
    const q = quantizePalette(rgba, gw, gh, o.colorCount || 6, !!o.removeBg, o.bgTolerance == null ? 16 : o.bgTolerance);
    extracted = q.colors.map((c) => embRgbToHex(c[0], c[1], c[2]));
    bgRef = q.bgRef;
    tolSq = q.tolSq;
  }

  const presetList = EMB_PALETTE_PRESETS[o.palettePreset] || null;
  const overrides = o.threadOverrides || {};
  const disabled = o.threadDisabled || {};

  const activeThreads = extracted.map((hexCol, idx) => {
    const presetHex = presetList ? presetList[idx % presetList.length] : hexCol;
    const finalHex = overrides[idx] || presetHex;
    return { idx, autoHex: hexCol, hex: finalHex, enabled: !disabled[idx], isText: false };
  });

  const grid = new Int16Array(gw * gh);
  grid.fill(-1);

  if (rgba && extracted.length) {
    const quantRgb = extracted.map(embHexToRgb);
    for (let i = 0; i < gw * gh; i++) {
      const p = i * 4;
      if (rgba[p + 3] < 96) continue;
      const r = rgba[p], g = rgba[p + 1], b = rgba[p + 2];
      if (o.removeBg) {
        const dist = (r - bgRef[0]) ** 2 + (g - bgRef[1]) ** 2 + (b - bgRef[2]) ** 2;
        if (dist <= tolSq) continue;
      }
      let best = 0, bestD = Infinity;
      for (let c = 0; c < quantRgb.length; c++) {
        const qr = quantRgb[c];
        const d = (r - qr[0]) ** 2 + (g - qr[1]) ** 2 + (b - qr[2]) ** 2;
        if (d < bestD) { bestD = d; best = c; }
      }
      grid[i] = best;
    }
  }

  if (rgba && extracted.length) cleanGrid(grid, gw, gh, 2);

  // Apply user canvas paint/erase mask edits BEFORE contour tracing so lines & brush strokes stay crisp
  if (paintMask && paintMask.length === grid.length) {
    for (let i = 0; i < grid.length; i++) {
      const pm = paintMask[i];
      if (pm !== -2) {
        if (pm === -1) grid[i] = -1;
        else if (pm < extracted.length) grid[i] = pm;
      }
    }
  }

  const photoSlotCount = activeThreads.length;

  // Reconcile user sewing order (which thread color comes first -> last on top)
  const rawOrder = Array.isArray(o.threadOrder) ? o.threadOrder : [];
  const threadOrder = [];
  const seenOrder = new Set();
  for (const idx of rawOrder) {
    if (Number.isInteger(idx) && idx >= 0 && idx < photoSlotCount && !seenOrder.has(idx)) {
      threadOrder.push(idx);
      seenOrder.add(idx);
    }
  }
  for (let i = 0; i < photoSlotCount; i++) {
    if (!seenOrder.has(i)) threadOrder.push(i);
  }

  const edgeSmooth = o.edgeSmooth == null ? 4 : o.edgeSmooth;
  const edgeStraighten = o.edgeStraighten == null ? 0 : o.edgeStraighten;
  const snapAngles = !!o.snapAngles;

  // Trace vector contours ONCE per photo thread slot (no double-grid re-staircasing!)
  const regionLoops = new Map();
  if (rgba && photoSlotCount > 0) {
    const cTmp = _embCanvas(gw, gh);
    const ctxTmp = cTmp.getContext('2d', { willReadFrequently: true });
    const orderedGrid = new Int16Array(gw * gh);
    orderedGrid.fill(-1);

    for (const slot of threadOrder) {
      const rawLoops = traceMaskContours(grid, gw, gh, (v) => v === slot);
      if (!rawLoops.length) continue;
      const loops = processLoops(rawLoops, edgeSmooth, edgeStraighten, snapAngles);
      regionLoops.set(slot, loops);
      // Rasterize in exact sewing order so later colors sit ON TOP in the stitch grid too
      ctxTmp.clearRect(0, 0, gw, gh);
      ctxTmp.fillStyle = '#ffffff';
      drawLoopsToCtx(ctxTmp, loops, 1, 1);
      const d = ctxTmp.getImageData(0, 0, gw, gh).data;
      for (let i = 0; i < gw * gh; i++) {
        if (d[i * 4 + 3] >= 120) orderedGrid[i] = slot;
      }
    }
    grid.set(orderedGrid);
  }

  let autoBorderHex = (activeThreads[0] && activeThreads[0].hex) || '#222222';
  if (photoSlotCount > 0) {
    const bSlot = findAutoBorderSlot(grid, gw, gh, activeThreads);
    const th = activeThreads[bSlot];
    if (th) autoBorderHex = th.hex;
  }

  // Composite typography mask as its own thread slot (always after photo base unless user hides photo)
  if ((o.text || '').trim()) {
    const tCanvas = _embCanvas(gw, gh);
    const tctx = tCanvas.getContext('2d', { willReadFrequently: true });
    drawTypographyMask(tctx, gw, gh, o);
    const td = tctx.getImageData(0, 0, gw, gh).data;
    const textSlotIdx = activeThreads.length;
    activeThreads.push({
      idx: textSlotIdx,
      autoHex: o.textColor || '#e2401c',
      hex: o.textColor || '#e2401c',
      enabled: true,
      isText: true,
    });
    for (let i = 0; i < gw * gh; i++) {
      if (td[i * 4 + 3] > 110) grid[i] = textSlotIdx;
    }
    const rawTextLoops = traceMaskContours(grid, gw, gh, (v) => v === textSlotIdx);
    if (rawTextLoops.length) {
      regionLoops.set(textSlotIdx, processLoops(rawTextLoops, edgeSmooth, edgeStraighten, snapAngles));
    }
  }

  // Build final ordered thread list (photo threads in user order, then text thread)
  const orderedThreads = threadOrder.map((idx) => activeThreads[idx]).filter(Boolean);
  for (const th of activeThreads) {
    if (th.isText) orderedThreads.push(th);
  }

  const style = o.style || 'tatami';
  const density = Math.max(1, Math.min(10, o.density || 7));
  const angleDeg = o.angle == null ? 35 : o.angle;
  const angleRad = (angleDeg * Math.PI) / 180;
  const rowStepMm = 0.72 - density * 0.042;
  const rowStepPx = Math.max(0.6, rowStepMm / mmPerPx);
  const mmToPx = (mm) => mm / mmPerPx;
  const stitchLenPx = mmToPx(style === 'running' ? 2.5 : 3.2);

  const hasSatinBorder = style === 'patch' || !!o.satinBorder;
  const borderWidthMm = o.borderWidth == null ? 2.4 : Number(o.borderWidth);
  const borderAuto = o.borderAuto == null ? true : !!o.borderAuto;
  const borderHex = borderAuto ? autoBorderHex : (o.borderColor || autoBorderHex);
  const sheen = o.sheen == null ? 72 : Number(o.sheen);

  const borderOrder = o.borderOrder === 'first' ? 'first' : 'last';
  const drawnLines = Array.isArray(o.drawnLines) ? o.drawnLines : [];

  const blocks = [];
  const stitchCounts = {};
  let totalStitches = 0;

  const toMm = (px, py) => [(px - gw / 2) * mmPerPx, (py - gh / 2) * mmPerPx];

  function generateFillStitches(slotIdx, stepPx, segLenPx, stagger, isChain) {
    const cosA = Math.cos(angleRad), sinA = Math.sin(angleRad);
    const diag = Math.hypot(gw, gh);
    const cx = gw / 2, cy = gh / 2;
    const pts = [];

    // Clip scanline rows directly against vector polygons when available so fill endpoints stay ruler-straight
    const polyLoops = regionLoops.get(slotIdx);
    let edges = null;
    let minV = -diag / 2, maxV = diag / 2;
    if (polyLoops && polyLoops.length) {
      edges = [];
      minV = Infinity;
      maxV = -Infinity;
      for (const lp of polyLoops) {
        const n = lp.length;
        if (n < 3) continue;
        for (let i = 0; i < n; i++) {
          const a = lp[i], b = lp[(i + 1) % n];
          const adx = a[0] - cx, ady = a[1] - cy;
          const bdx = b[0] - cx, bdy = b[1] - cy;
          const uA = adx * cosA + ady * sinA;
          const vA = -adx * sinA + ady * cosA;
          const uB = bdx * cosA + bdy * sinA;
          const vB = -bdx * sinA + bdy * cosA;
          if (vA < minV) minV = vA;
          if (vA > maxV) maxV = vA;
          if (vB < minV) minV = vB;
          if (vB > maxV) maxV = vB;
          edges.push([uA, vA, uB, vB]);
        }
      }
      if (!edges.length) edges = null;
    }

    let rowNum = 0;
    for (let v = -diag / 2; v <= diag / 2; v += stepPx) {
      if (edges && (v < minV || v > maxV)) continue;
      rowNum++;
      const rev = rowNum % 2 === 1;
      const runs = [];
      if (edges) {
        const hits = [];
        for (let i = 0; i < edges.length; i++) {
          const [uA, vA, uB, vB] = edges[i];
          if ((vA > v) !== (vB > v)) {
            hits.push(uA + ((v - vA) * (uB - uA)) / (vB - vA));
          }
        }
        hits.sort((x, y) => x - y);
        for (let k = 0; k + 1 < hits.length; k += 2) {
          if (hits[k + 1] - hits[k] >= 0.6) runs.push([hits[k], hits[k + 1]]);
        }
      } else {
        let inRun = false, runStart = 0;
        for (let u = -diag / 2; u <= diag / 2; u += 1) {
          const px = Math.round(cx + u * cosA - v * sinA);
          const py = Math.round(cy + u * sinA + v * cosA);
          const hit = px >= 0 && px < gw && py >= 0 && py < gh && grid[py * gw + px] === slotIdx;
          if (hit && !inRun) { inRun = true; runStart = u; }
          else if (!hit && inRun) {
            inRun = false;
            if (u - runStart >= 1.5) runs.push([runStart, u - 1]);
          }
        }
        if (inRun) runs.push([runStart, diag / 2]);
      }
      if (!runs.length) continue;
      if (rev) runs.reverse();
      const offset = stagger ? ((rowNum % 3) * segLenPx) / 3 : 0;
      for (const [a0, b0] of runs) {
        const a = rev ? b0 : a0;
        const b = rev ? a0 : b0;
        const dir = b >= a ? 1 : -1;
        const len = Math.abs(b - a);
        pts.push([...toMm(cx + a * cosA - v * sinA, cy + a * sinA + v * cosA), 'jump']);
        let d = Math.min(len, segLenPx - offset > 1 ? segLenPx - offset : segLenPx);
        while (d < len) {
          const u = a + dir * d;
          pts.push([...toMm(cx + u * cosA - v * sinA, cy + u * sinA + v * cosA), isChain ? 'chain' : 'stitch']);
          d += segLenPx;
        }
        pts.push([...toMm(cx + b * cosA - v * sinA, cy + b * sinA + v * cosA), isChain ? 'chain' : 'stitch']);
      }
    }
    return pts;
  }

  function generateCrossStitches(slotIdx, cellPx) {
    const pts = [];
    const step = Math.max(2, Math.round(cellPx));
    const half = step * 0.44;
    for (let y = Math.floor(step / 2); y < gh; y += step) {
      for (let x = Math.floor(step / 2); x < gw; x += step) {
        if (grid[y * gw + x] !== slotIdx) continue;
        pts.push([...toMm(x - half, y - half), 'jump']);
        pts.push([...toMm(x + half, y + half), 'stitch']);
        pts.push([...toMm(x + half, y - half), 'jump']);
        pts.push([...toMm(x - half, y + half), 'stitch']);
      }
    }
    return pts;
  }

  function generateOutlineStitches(slotIdx) {
    const pts = [];
    const step = Math.max(1, Math.round(3.2 - density * 0.2));
    for (let y = 1; y < gh - 1; y += step) {
      for (let x = 1; x < gw - 1; x += step) {
        if (grid[y * gw + x] !== slotIdx) continue;
        if (
          grid[(y - 1) * gw + x] !== slotIdx ||
          grid[(y + 1) * gw + x] !== slotIdx ||
          grid[y * gw + (x - 1)] !== slotIdx ||
          grid[y * gw + (x + 1)] !== slotIdx
        ) {
          pts.push([...toMm(x, y), 'jump']);
          pts.push([...toMm(x + step * 0.9, y + step * 0.4), 'stitch']);
        }
      }
    }
    return pts;
  }

  for (const th of orderedThreads) {
    if (!th.enabled) continue;
    let stitches = [];
    if (style === 'cross') {
      stitches = generateCrossStitches(th.idx, mmToPx(Math.max(1.2, 2.4 - density * 0.1)));
    } else if (style === 'satin' || th.isText) {
      stitches = generateFillStitches(th.idx, rowStepPx * 0.85, mmToPx(6.5), false, false);
    } else if (style === 'running') {
      const fill = generateFillStitches(th.idx, rowStepPx * 2.5, stitchLenPx, !o.straightLines, false);
      const edge = generateOutlineStitches(th.idx);
      stitches = fill.concat(edge);
    } else if (style === 'chain') {
      stitches = generateFillStitches(th.idx, rowStepPx * 1.6, mmToPx(1.8), false, true);
    } else {
      stitches = generateFillStitches(th.idx, rowStepPx, stitchLenPx, !o.straightLines, false);
    }

    if (stitches.length > 1) {
      blocks.push({ idx: th.idx, colorHex: th.hex, stitches, isText: th.isText });
      stitchCounts[th.idx] = stitches.length;
      totalStitches += stitches.length;
    }
  }

  // Enabled regions list in EXACT sewing order (bottom -> top)
  const counts = new Map();
  for (let i = 0; i < grid.length; i++) {
    const v = grid[i];
    if (v >= 0) counts.set(v, (counts.get(v) || 0) + 1);
  }
  const regions = orderedThreads
    .filter((th) => th.enabled && ((counts.get(th.idx) || 0) > 0 || regionLoops.has(th.idx)))
    .map((th) => ({ idx: th.idx, hex: th.hex, isText: th.isText }));

  // Append vector-straight user-drawn thread lines as satin columns ON TOP
  for (let li = 0; li < drawnLines.length; li++) {
    const ln = drawnLines[li];
    const x1 = (ln.x1 - 0.5) * designWmm;
    const y1 = (ln.y1 - 0.5) * designHmm;
    const x2 = (ln.x2 - 0.5) * designWmm;
    const y2 = (ln.y2 - 0.5) * designHmm;
    const lenMm = Math.hypot(x2 - x1, y2 - y1);
    if (lenMm < 0.4) continue;
    const ux = (x2 - x1) / lenMm, uy = (y2 - y1) / lenMm;
    const nx = -uy, ny = ux;
    const wMm = Math.max(0.5, Number(ln.widthMm) || 1.8);
    const halfW = wMm / 2;
    const lineHex = (activeThreads[ln.slotIdx] && activeThreads[ln.slotIdx].hex) || ln.hex || '#111111';
    const stitches = [];
    if (wMm < 1.0) {
      const steps = Math.max(2, Math.ceil(lenMm / 1.8));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        stitches.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, i === 0 ? 'jump' : 'stitch']);
      }
    } else {
      const stepMm = 0.36;
      const steps = Math.max(2, Math.ceil(lenMm / stepMm));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = x1 + (x2 - x1) * t;
        const py = y1 + (y2 - y1) * t;
        stitches.push([px - nx * halfW, py - ny * halfW, i === 0 ? 'jump' : 'stitch']);
        stitches.push([px + nx * halfW, py + ny * halfW, 'stitch']);
      }
    }
    blocks.push({ idx: -100 - li, colorHex: lineHex, stitches, isLine: true });
    totalStitches += stitches.length;
  }

  // Emit true perpendicular zig-zag satin stitches for the OUTER silhouette border only (skip tiny eye/mouth interior holes!)
  let borderLoops = [];
  if (hasSatinBorder && regions.length) {
    const enabledSet = new Set(regions.map((r) => r.idx));
    const rawOuter = traceMaskContours(grid, gw, gh, (v) => v >= 0 && enabledSet.has(v));
    const loopArea = (lp) => {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const p of lp) {
        if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];
        if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];
      }
      return (maxX - minX) * (maxY - minY);
    };
    const areas = rawOuter.map(loopArea);
    const maxArea = Math.max(0, ...areas);
    const outerOnly = rawOuter.filter((_, idx) => areas[idx] >= maxArea * 0.12 && rawOuter[idx].length >= 12);
    const smoothOuter = processLoops(outerOnly, edgeSmooth, edgeStraighten, snapAngles);
    borderLoops = smoothOuter;
    const halfW = mmToPx(borderWidthMm / 2);
    const stepPx = Math.max(0.7, mmToPx(0.38));
    const borderStitches = [];

    for (const loop of smoothOuter) {
      if (loop.length < 3) continue;
      if (edgeStraighten >= 15) {
        const n = loop.length;
        for (let i = 0; i < n; i++) {
          const a = loop[i];
          const b = loop[(i + 1) % n];
          const dx = b[0] - a[0], dy = b[1] - a[1];
          const segLen = Math.hypot(dx, dy);
          if (segLen < 0.2) continue;
          const nx = -dy / segLen, ny = dx / segLen;
          const steps = Math.max(1, Math.ceil(segLen / stepPx));
          for (let k = 0; k <= steps; k++) {
            const t = k / steps;
            const px = a[0] + dx * t, py = a[1] + dy * t;
            const pIn = toMm(px - nx * halfW, py - ny * halfW);
            const pOut = toMm(px + nx * halfW, py + ny * halfW);
            borderStitches.push([pIn[0], pIn[1], (i === 0 && k === 0) ? 'jump' : 'stitch']);
            borderStitches.push([pOut[0], pOut[1], 'stitch']);
          }
        }
      } else {
        const res = resampleClosedLoop(loop, stepPx);
        const n = res.length;
        if (n < 4) continue;
        for (let i = 0; i < n; i++) {
          const prev = res[(i - 2 + n) % n];
          const next = res[(i + 2) % n];
          const tx = next[0] - prev[0], ty = next[1] - prev[1];
          const len = Math.hypot(tx, ty) || 1;
          const nx = -ty / len, ny = tx / len;
          const p = res[i];
          const pIn = toMm(p[0] - nx * halfW, p[1] - ny * halfW);
          const pOut = toMm(p[0] + nx * halfW, p[1] + ny * halfW);
          borderStitches.push([pIn[0], pIn[1], i === 0 ? 'jump' : 'stitch']);
          borderStitches.push([pOut[0], pOut[1], 'stitch']);
        }
      }
    }
    if (borderStitches.length > 2) {
      const borderBlk = { idx: -2, colorHex: borderHex, stitches: borderStitches, isBorder: true };
      if (borderOrder === 'first') blocks.unshift(borderBlk);
      else blocks.push(borderBlk);
      totalStitches += borderStitches.length;
    }
  }

  return {
    hoop, gw, gh, mmPerPx, designWmm, designHmm,
    threads: activeThreads, orderedThreads, threadOrder, stitchCounts,
    blocks, regions, regionLoops, borderLoops, drawnLines, grid,
    totalStitches, style, angle: angleDeg, density, rowStepMm,
    straightLines: !!o.straightLines,
    edgeSmooth, edgeStraighten, snapAngles,
    hasSatinBorder, borderWidthMm, borderAuto, borderOrder,
    borderHex, autoBorderHex, sheen,
  };
}

// ---------- Hyper-Realistic 3D Cylindrical Rayon Thread Textures ----------
const _embTexCache = new Map();

function getThreadTexture(w, h, kind, angleDeg, pxPerMm, density, straight) {
  const key = [w, h, kind, angleDeg, pxPerMm.toFixed(2), density, straight ? 1 : 0].join('|');
  if (_embTexCache.has(key)) return _embTexCache.get(key);

  const shade = _embCanvas(w, h);
  const hi = _embCanvas(w, h);
  const s = shade.getContext('2d');
  const g = hi.getContext('2d');
  const diag = Math.ceil(Math.hypot(w, h)) + 16;
  const half = diag / 2;

  s.fillStyle = '#808080';
  s.fillRect(0, 0, w, h);

  let seed = 4242421;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  const rot = kind === 'cross' ? 0 : (angleDeg * Math.PI) / 180;
  for (const c of [s, g]) {
    c.save();
    c.translate(w / 2, h / 2);
    c.rotate(rot);
  }

  if (straight && kind !== 'cross') {
    // Perfectly continuous, glossy cylindrical parallel thread strands
    const rowH = Math.max(2.0, pxPerMm * (0.68 - density * 0.036));
    for (let y = -half; y < half; y += rowH) {
      const grad = s.createLinearGradient(0, y, 0, y + rowH);
      grad.addColorStop(0.0, '#2e2e2e');
      grad.addColorStop(0.28, '#b8b8b8');
      grad.addColorStop(0.5, '#d4d4d4');
      grad.addColorStop(0.76, '#909090');
      grad.addColorStop(1.0, '#2a2a2a');
      s.fillStyle = grad;
      s.fillRect(-half, y, diag, rowH + 0.3);

      g.fillStyle = `rgba(255,255,255,${0.32 + rnd() * 0.32})`;
      g.fillRect(-half, y + rowH * 0.24, diag, Math.max(0.7, rowH * 0.22));
    }
  } else if (kind === 'satin') {
    // Rich silky satin rayon fibers with sweeping specular light bands
    const rowH = Math.max(1.8, pxPerMm * 0.42);
    for (let y = -half; y < half; y += rowH) {
      const grad = s.createLinearGradient(0, y, 0, y + rowH);
      grad.addColorStop(0.0, '#303030');
      grad.addColorStop(0.32, '#c8c8c8');
      grad.addColorStop(0.55, '#dcdcdc');
      grad.addColorStop(0.85, '#787878');
      grad.addColorStop(1.0, '#282828');
      s.fillStyle = grad;
      s.fillRect(-half, y, diag, rowH + 0.3);
      g.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.5})`;
      g.fillRect(-half, y + rowH * 0.2, diag, Math.max(0.6, rowH * 0.22));
    }
    const period = Math.max(28, pxPerMm * 10);
    for (let x = -half; x < half; x += period) {
      const gr = s.createLinearGradient(x, 0, x + period, 0);
      gr.addColorStop(0, 'rgba(0,0,0,0.16)');
      gr.addColorStop(0.5, 'rgba(255,255,255,0.22)');
      gr.addColorStop(1, 'rgba(0,0,0,0.16)');
      s.fillStyle = gr;
      s.fillRect(x, -half, period, diag);
    }
  } else if (kind === 'cross') {
    const cell = Math.max(5, pxPerMm * Math.max(1.2, 2.4 - density * 0.1));
    s.fillStyle = '#484848';
    s.fillRect(-half, -half, diag, diag);
    s.lineCap = 'round';
    g.lineCap = 'round';
    for (let y = -half; y < half; y += cell) {
      for (let x = -half; x < half; x += cell) {
        s.strokeStyle = '#bcbcbc';
        s.lineWidth = cell * 0.44;
        s.beginPath();
        s.moveTo(x + cell * 0.18, y + cell * 0.18);
        s.lineTo(x + cell * 0.82, y + cell * 0.82);
        s.stroke();
        s.strokeStyle = '#383838';
        s.lineWidth = cell * 0.48;
        s.beginPath();
        s.moveTo(x + cell * 0.82, y + cell * 0.18);
        s.lineTo(x + cell * 0.18, y + cell * 0.82);
        s.stroke();
        s.strokeStyle = '#d0d0d0';
        s.lineWidth = cell * 0.4;
        s.beginPath();
        s.moveTo(x + cell * 0.82, y + cell * 0.18);
        s.lineTo(x + cell * 0.18, y + cell * 0.82);
        s.stroke();
        g.strokeStyle = `rgba(255,255,255,${0.4 + rnd() * 0.35})`;
        g.lineWidth = Math.max(0.7, cell * 0.12);
        g.beginPath();
        g.moveTo(x + cell * 0.78, y + cell * 0.22);
        g.lineTo(x + cell * 0.26, y + cell * 0.74);
        g.stroke();
      }
    }
  } else if (kind === 'chain') {
    const rowH = Math.max(3.4, pxPerMm * 1.15);
    const loopW = Math.max(4.5, pxPerMm * 1.85);
    s.fillStyle = '#484848';
    s.fillRect(-half, -half, diag, diag);
    for (let y = -half, r = 0; y < half; y += rowH, r++) {
      const off = (r % 2) * loopW * 0.5;
      for (let x = -half + off; x < half; x += loopW) {
        s.strokeStyle = '#c4c4c4';
        s.lineWidth = Math.max(1.4, rowH * 0.36);
        s.beginPath();
        s.ellipse(x, y + rowH / 2, loopW * 0.46, rowH * 0.35, 0, 0, Math.PI * 2);
        s.stroke();
        g.strokeStyle = `rgba(255,255,255,${0.38 + rnd() * 0.3})`;
        g.lineWidth = Math.max(0.6, rowH * 0.12);
        g.beginPath();
        g.ellipse(x, y + rowH / 2, loopW * 0.4, rowH * 0.25, 0, Math.PI * 1.1, Math.PI * 1.72);
        g.stroke();
      }
    }
  } else {
    // Tatami / Patch: authentic cylindrical staggered stitch texture with needle-hole pits
    const rowH = Math.max(2.2, pxPerMm * (0.74 - density * 0.042));
    const stitchL = Math.max(7, pxPerMm * 3.4);
    const pitW = Math.max(1.0, rowH * 0.36);
    for (let y = -half, r = 0; y < half; y += rowH, r++) {
      const grad = s.createLinearGradient(0, y, 0, y + rowH);
      grad.addColorStop(0.0, '#2a2a2a');
      grad.addColorStop(0.3, '#bababa');
      grad.addColorStop(0.52, '#d2d2d2');
      grad.addColorStop(0.8, '#858585');
      grad.addColorStop(1.0, '#262626');
      s.fillStyle = grad;
      s.fillRect(-half, y, diag, rowH + 0.25);

      const off = (((r * 3) % 5) / 5) * stitchL;
      for (let x = -half + off; x < half; x += stitchL) {
        // Needle entry pit
        s.fillStyle = '#1c1c1c';
        s.fillRect(x, y, pitW, rowH);
        // Micro rounded sheen on each stitch cell (realistic light scatter like real patches)
        const glint = 0.22 + rnd() * 0.56;
        g.fillStyle = `rgba(255,255,255,${glint})`;
        g.fillRect(x + pitW + 0.8, y + rowH * 0.2, Math.max(1.5, stitchL - pitW - 2.2) * (0.55 + rnd() * 0.35), Math.max(0.6, rowH * 0.26));
      }
    }
  }

  for (const c of [s, g]) c.restore();

  const tex = { shade, hi };
  if (_embTexCache.size > 16) _embTexCache.clear();
  _embTexCache.set(key, tex);
  return tex;
}

function buildRegionMask(plan, slotIdx, dw, dh, expandPx = 0.65) {
  const { gw, gh, grid } = plan;
  const edgeSmooth = plan.edgeSmooth == null ? 4 : plan.edgeSmooth;
  const edgeStraighten = plan.edgeStraighten == null ? 0 : plan.edgeStraighten;
  const cached = plan.regionLoops && plan.regionLoops.get(slotIdx);
  const loops = cached || processLoops(traceMaskContours(grid, gw, gh, (v) => v === slotIdx), edgeSmooth, edgeStraighten, !!plan.snapAngles);

  const big = _embCanvas(dw, dh);
  const bctx = big.getContext('2d');
  bctx.fillStyle = '#ffffff';
  bctx.strokeStyle = '#ffffff';
  bctx.lineJoin = edgeStraighten >= 15 ? 'miter' : 'round';
  bctx.lineCap = edgeStraighten >= 15 ? 'butt' : 'round';
  bctx.miterLimit = 3.2;
  drawLoopsToCtx(bctx, loops, dw / gw, dh / gh);
  if (expandPx > 0) {
    bctx.lineWidth = expandPx * 2;
    bctx.stroke();
  }
  return big;
}

// Paint a single color layer with rich 3D rayon texture, glossy sheen, and directional pillowing
function paintThreadLayer(color, mask, tex, dw, dh, pxPerMm, sheenPct = 72) {
  const sheen = Math.max(0, Math.min(1, sheenPct / 100));
  const layer = _embCanvas(dw, dh);
  const l = layer.getContext('2d');
  l.fillStyle = color;
  l.fillRect(0, 0, dw, dh);

  l.globalCompositeOperation = 'overlay';
  l.globalAlpha = 0.52 + sheen * 0.42;
  l.drawImage(tex.shade, 0, 0);

  l.globalCompositeOperation = 'source-over';
  l.globalAlpha = 0.10 + sheen * 0.28;
  l.drawImage(tex.hi, 0, 0);

  l.globalAlpha = 1;
  l.globalCompositeOperation = 'destination-in';
  l.drawImage(mask, 0, 0);

  // Directional 3D pillowing / bevel so every stitched shape looks puffy & raised
  const blurPx = Math.max(1.2, pxPerMm * 0.55);

  const hiEdge = _embCanvas(dw, dh);
  const he = hiEdge.getContext('2d');
  he.fillStyle = `rgba(255,255,255,${0.18 + sheen * 0.16})`;
  he.fillRect(0, 0, dw, dh);
  he.globalCompositeOperation = 'destination-out';
  he.filter = `blur(${blurPx.toFixed(2)}px)`;
  he.drawImage(mask, 1.5, 1.5);
  he.filter = 'none';
  l.globalCompositeOperation = 'source-atop';
  l.drawImage(hiEdge, 0, 0);

  const shEdge = _embCanvas(dw, dh);
  const se = shEdge.getContext('2d');
  se.fillStyle = 'rgba(0,0,0,0.46)';
  se.fillRect(0, 0, dw, dh);
  se.globalCompositeOperation = 'destination-out';
  se.filter = `blur(${blurPx.toFixed(2)}px)`;
  se.drawImage(mask, -1.2, -1.2);
  se.filter = 'none';
  l.globalCompositeOperation = 'source-atop';
  l.drawImage(shEdge, 0, 0);

  l.globalCompositeOperation = 'source-over';
  return layer;
}

// Draw true perpendicular ribbed satin / merrowed border around the outer silhouette
function drawPerpendicularSatinBorder(ctx, plan, ox, oy, dw, dh, pxPerMm) {
  const enabled = new Set(plan.regions.map((r) => r.idx));
  if (!enabled.size) return;

  const { gw, gh, grid } = plan;
  const smoothOuter = (plan.borderLoops && plan.borderLoops.length)
    ? plan.borderLoops
    : processLoops(traceMaskContours(grid, gw, gh, (v) => v >= 0 && enabled.has(v)), plan.edgeSmooth, plan.edgeStraighten, !!plan.snapAngles);
  const sx = dw / gw;
  const sy = dh / gh;
  const borderHalfW = Math.max(2.5, ((plan.borderWidthMm || 2.4) / 2) * pxPerMm);
  const stepPx = Math.max(1.35, pxPerMm * 0.38);
  const lw = Math.max(1.5, stepPx * 1.18);

  const baseHex = plan.borderHex || plan.autoBorderHex || '#222222';
  const darkHex = embShadeHex(baseHex, 0.56);
  const hiHex = embMixHex(baseHex, [255, 255, 255], 0.45 + (plan.sheen / 100) * 0.25);

  const allStitches = [];
  for (const loop of smoothOuter) {
    if (loop.length < 3) continue;
    const scaled = loop.map((p) => [ox + p[0] * sx, oy + p[1] * sy]);
    if (plan.edgeStraighten >= 15) {
      // Walk each polygon segment with an exact CONSTANT perpendicular normal (ruler-straight borders!)
      const n = scaled.length;
      for (let i = 0; i < n; i++) {
        const a = scaled[i];
        const b = scaled[(i + 1) % n];
        const dx = b[0] - a[0], dy = b[1] - a[1];
        const segLen = Math.hypot(dx, dy);
        if (segLen < 0.5) continue;
        const nx = -dy / segLen, ny = dx / segLen;
        const steps = Math.max(1, Math.ceil(segLen / stepPx));
        for (let k = 0; k <= steps; k++) {
          const t = k / steps;
          const px = a[0] + dx * t, py = a[1] + dy * t;
          allStitches.push([
            px - nx * borderHalfW, py - ny * borderHalfW,
            px + nx * borderHalfW, py + ny * borderHalfW,
          ]);
        }
        // Neat radial fan at sharp corners (turn > 20°)
        const c = scaled[(i + 2) % n];
        const dx2 = c[0] - b[0], dy2 = c[1] - b[1];
        const len2 = Math.hypot(dx2, dy2);
        if (len2 > 0.5) {
          const a1 = Math.atan2(ny, nx);
          const a2 = Math.atan2(dx2 / len2, -dy2 / len2);
          let da = a2 - a1;
          while (da > Math.PI) da -= Math.PI * 2;
          while (da < -Math.PI) da += Math.PI * 2;
          if (Math.abs(da) > 0.35) {
            const fan = Math.max(2, Math.min(6, Math.round(Math.abs(da) / 0.35)));
            for (let f = 1; f < fan; f++) {
              const ang = a1 + (da * f) / fan;
              const fnx = Math.cos(ang), fny = Math.sin(ang);
              allStitches.push([
                b[0] - fnx * borderHalfW, b[1] - fny * borderHalfW,
                b[0] + fnx * borderHalfW, b[1] + fny * borderHalfW,
              ]);
            }
          }
        }
      }
    } else {
      const res = resampleClosedLoop(scaled, stepPx);
      const n = res.length;
      if (n < 4) continue;
      for (let i = 0; i < n; i++) {
        const prev = res[(i - 2 + n) % n];
        const next = res[(i + 2) % n];
        const tx = next[0] - prev[0], ty = next[1] - prev[1];
        const len = Math.hypot(tx, ty) || 1;
        const nx = -ty / len, ny = tx / len;
        const p = res[i];
        allStitches.push([
          p[0] - nx * borderHalfW, p[1] - ny * borderHalfW,
          p[0] + nx * borderHalfW, p[1] + ny * borderHalfW,
        ]);
      }
    }
  }

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Pass 1: grounded drop shadow under satin cord
  ctx.strokeStyle = 'rgba(0,0,0,0.42)';
  ctx.lineWidth = lw + 1.8;
  ctx.beginPath();
  for (const [x1, y1, x2, y2] of allStitches) {
    ctx.moveTo(x1 + 1.1, y1 + 1.6);
    ctx.lineTo(x2 + 1.1, y2 + 1.6);
  }
  ctx.stroke();

  // Pass 2: individual glossy perpendicular satin stitches with cylindrical highlight
  let seed = 987654;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  ctx.lineWidth = lw;
  for (const [x1, y1, x2, y2] of allStitches) {
    const gr = ctx.createLinearGradient(x1, y1, x2, y2);
    const glint = rnd();
    gr.addColorStop(0.0, darkHex);
    gr.addColorStop(0.28, baseHex);
    gr.addColorStop(0.52, glint > 0.35 ? hiHex : embMixHex(baseHex, [255, 255, 255], 0.22));
    gr.addColorStop(0.76, baseHex);
    gr.addColorStop(1.0, darkHex);
    ctx.strokeStyle = gr;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFilledRegions(ctx, plan, o, W, H, pxPerMm) {
  const dw = Math.max(2, Math.round(plan.designWmm * pxPerMm));
  const dh = Math.max(2, Math.round(plan.designHmm * pxPerMm));
  const ox = Math.round(W / 2 - dw / 2);
  const oy = Math.round(H / 2 - dh / 2);
  const kind = plan.style === 'patch' ? 'tatami' : plan.style;
  const angle = plan.angle == null ? 35 : plan.angle;
  const density = plan.density || 7;
  const sheen = plan.sheen == null ? 72 : plan.sheen;
  const fillTex = getThreadTexture(dw, dh, kind, angle, pxPerMm, density, plan.straightLines);
  const textTex = getThreadTexture(dw, dh, 'satin', plan.straightLines ? angle : angle + 90, pxPerMm, density, plan.straightLines);

  if (plan.hasSatinBorder && plan.borderOrder === 'first') {
    drawPerpendicularSatinBorder(ctx, plan, ox, oy, dw, dh, pxPerMm);
  }

  // Draw fill regions in EXACT sewing order (bottom -> top) with grounded drop shadow + 3D pillowing
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.34)';
  ctx.shadowBlur = Math.max(2.0, pxPerMm * 0.85);
  ctx.shadowOffsetX = Math.max(0.5, pxPerMm * 0.18);
  ctx.shadowOffsetY = Math.max(1.0, pxPerMm * 0.35);

  for (const r of plan.regions) {
    const mask = buildRegionMask(plan, r.idx, dw, dh, plan.edgeStraighten >= 15 ? 0.15 : 0.35);
    const layer = paintThreadLayer(r.hex, mask, r.isText ? textTex : fillTex, dw, dh, pxPerMm, sheen);
    ctx.drawImage(layer, ox, oy);
  }
  ctx.restore();

  // Render crisp user-drawn straight satin thread lines ON TOP
  if (plan.drawnLines && plan.drawnLines.length) {
    const cx = W / 2, cy = H / 2;
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    for (let li = 0; li < plan.drawnLines.length; li++) {
      const ln = plan.drawnLines[li];
      const x1 = cx + (ln.x1 - 0.5) * plan.designWmm * pxPerMm;
      const y1 = cy + (ln.y1 - 0.5) * plan.designHmm * pxPerMm;
      const x2 = cx + (ln.x2 - 0.5) * plan.designWmm * pxPerMm;
      const y2 = cy + (ln.y2 - 0.5) * plan.designHmm * pxPerMm;
      const lenPx = Math.hypot(x2 - x1, y2 - y1);
      if (lenPx < 2) continue;
      const baseHex = (plan.threads[ln.slotIdx] && plan.threads[ln.slotIdx].hex) || ln.hex || '#111111';
      const darkHex = embShadeHex(baseHex, 0.54);
      const hiHex = embMixHex(baseHex, [255, 255, 255], 0.42 + (sheen / 100) * 0.25);
      const wPx = Math.max(2, (Number(ln.widthMm) || 1.8) * pxPerMm);
      const dx = x2 - x1, dy = y2 - y1;
      const nx = -dy / lenPx, ny = dx / lenPx;

      // Grounded shadow
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.lineWidth = wPx + 1.4;
      ctx.beginPath();
      ctx.moveTo(x1 + 1, y1 + 1.4);
      ctx.lineTo(x2 + 1, y2 + 1.4);
      ctx.stroke();

      // Ribbed perpendicular satin column stitches along dead-straight vector line
      const stepPx = Math.max(1.3, pxPerMm * 0.36);
      const steps = Math.max(2, Math.ceil(lenPx / stepPx));
      ctx.lineWidth = Math.max(1.5, stepPx * 1.2);
      ctx.lineCap = 'round';
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = x1 + dx * t, py = y1 + dy * t;
        const ax = px - nx * (wPx / 2), ay = py - ny * (wPx / 2);
        const bx = px + nx * (wPx / 2), by = py + ny * (wPx / 2);
        const gr = ctx.createLinearGradient(ax, ay, bx, by);
        gr.addColorStop(0.0, darkHex);
        gr.addColorStop(0.28, baseHex);
        gr.addColorStop(0.5, hiHex);
        gr.addColorStop(0.75, baseHex);
        gr.addColorStop(1.0, darkHex);
        ctx.strokeStyle = gr;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Draw crisp, raised perpendicular satin border ON TOP of the silhouette edges
  if (plan.hasSatinBorder && plan.borderOrder !== 'first') {
    drawPerpendicularSatinBorder(ctx, plan, ox, oy, dw, dh, pxPerMm);
  }
}

function drawStitchStrokes(ctx, plan, o, W, H, pxPerMm) {
  const cx = W / 2, cy = H / 2;
  const baseThick = ((o.threadWidth || 100) / 100) * Math.max(1.4, pxPerMm * 0.36);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const blk of plan.blocks) {
    const [r, g, b] = embHexToRgb(blk.colorHex);
    const hiCol = embRgbToHex(Math.min(255, r + 62), Math.min(255, g + 62), Math.min(255, b + 62));
    const lw = blk.isBorder ? baseThick * 1.9 : baseThick;
    const pts = blk.stitches;
    const pass = (dx, dy, color, width, alpha, shrink) => {
      ctx.beginPath();
      let prev = null;
      for (let i = 0; i < pts.length; i++) {
        const [mx, my, cmd] = pts[i];
        const x = cx + mx * pxPerMm, y = cy + my * pxPerMm;
        if (cmd === 'jump' || !prev) { prev = [x, y]; continue; }
        const sx = (x - prev[0]) * shrink, sy = (y - prev[1]) * shrink;
        ctx.moveTo(prev[0] + sx + dx, prev[1] + sy + dy);
        ctx.lineTo(x - sx + dx, y - sy + dy);
        prev = [x, y];
      }
      ctx.strokeStyle = color; ctx.globalAlpha = alpha; ctx.lineWidth = width; ctx.stroke(); ctx.globalAlpha = 1;
    };
    pass(0.7, 1.0, 'rgba(0,0,0,0.3)', lw * 1.05, 1, 0);
    pass(0, 0, blk.colorHex, lw, 1, 0);
    pass(-0.25, -0.35, hiCol, Math.max(0.6, lw * 0.38), 0.36, 0.16);
  }
}

function drawFabricAndHoop(ctx, o, hoop, W, H) {
  const fab = EMB_FABRICS[o.fabric] || EMB_FABRICS.cotton;
  const bg = o.fabric === 'custom' ? (o.customFabric || '#ebe5d8') : fab.bg;

  if (bg === 'transparent') {
    ctx.clearRect(0, 0, W, H);
  } else {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    if (fab.weave) {
      ctx.strokeStyle = fab.weave;
      ctx.lineWidth = 1;
      const step = Math.max(4, Math.round(W / 145));
      ctx.beginPath();
      if (o.fabric === 'denim' || o.fabric === 'twill') {
        for (let i = -H; i < W + H; i += step) {
          ctx.moveTo(i, 0); ctx.lineTo(i + H, H);
        }
      } else {
        for (let x = 0; x < W; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
        for (let y = 0; y < H; y += step) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
      }
      ctx.stroke();
    }
  }

  if (o.showHoop) {
    const hx = W / 2, hy = H / 2;
    const rx = W * 0.47, ry = H * 0.47;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = Math.max(4, W * 0.012);
    ctx.beginPath();
    ctx.ellipse(hx, hy, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#c49660';
    ctx.lineWidth = Math.max(7, W * 0.017);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.ellipse(hx, hy, rx - W * 0.0085, ry - H * 0.0085, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(92,58,28,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

function drawEmbroidery(cv, plan, o, targetSize) {
  if (!plan) return null;
  const hoop = plan.hoop;
  const maxPx = targetSize || 900;
  const aspect = hoop.w / hoop.h;
  const W = aspect >= 1 ? maxPx : Math.round(maxPx * aspect);
  const H = aspect >= 1 ? Math.round(maxPx / aspect) : maxPx;
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  drawFabricAndHoop(ctx, o, hoop, W, H);
  const pxPerMm = Math.min(W / hoop.w, H / hoop.h);
  if (plan.style === 'running' || !plan.grid || !plan.regions) {
    drawStitchStrokes(ctx, plan, o, W, H, pxPerMm);
  } else {
    drawFilledRegions(ctx, plan, o, W, H, pxPerMm);
  }
  return plan;
}

// Live Stitch Simulator with animated needle head
function drawStitchSimulation(cv, plan, o, targetSize, progress01) {
  if (!plan) return 0;
  const hoop = plan.hoop;
  const maxPx = targetSize || 800;
  const aspect = hoop.w / hoop.h;
  const W = aspect >= 1 ? maxPx : Math.round(maxPx * aspect);
  const H = aspect >= 1 ? Math.round(maxPx / aspect) : maxPx;
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  drawFabricAndHoop(ctx, o, hoop, W, H);

  const pxPerMm = Math.min(W / hoop.w, H / hoop.h);
  const cx = W / 2, cy = H / 2;
  const limit = Math.max(0, Math.min(plan.totalStitches, Math.round(plan.totalStitches * progress01)));
  let drawn = 0;
  let needleX = cx, needleY = cy;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const blk of plan.blocks) {
    if (drawn >= limit) break;
    const pts = blk.stitches;
    ctx.beginPath();
    let prev = null;
    for (let i = 0; i < pts.length && drawn < limit; i++, drawn++) {
      const [mx, my, cmd] = pts[i];
      const x = cx + mx * pxPerMm, y = cy + my * pxPerMm;
      if (cmd === 'jump' || !prev) { prev = [x, y]; }
      else {
        ctx.moveTo(prev[0], prev[1]);
        ctx.lineTo(x, y);
        prev = [x, y];
      }
      needleX = x; needleY = y;
    }
    ctx.strokeStyle = blk.colorHex;
    if (blk.isBorder) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(2.0, pxPerMm * 0.42);
    } else {
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'miter';
      ctx.lineWidth = Math.max(1.2, (plan.rowStepMm || 0.4) * pxPerMm * 1.15);
    }
    ctx.stroke();
  }

  // Animated needle crosshair marker
  ctx.save();
  ctx.strokeStyle = '#ff3b30';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(needleX, needleY, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(needleX, needleY, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  return drawn;
}

// ---------- Binary Tajima .DST Encoder ----------
function encodeDST(plan, designName = 'STITCH_STUDIO') {
  const records = [];
  let curX = 0, curY = 0, minX = 0, maxX = 0, minY = 0, maxY = 0, stitchCount = 0;

  function pushDstTriplet(dx, dy, flags) {
    let x = dx, y = -dy;
    let b0 = 0, b1 = 0, b2 = flags;
    if (x > 40) { b2 |= 0x04; x -= 81; } if (x < -40) { b2 |= 0x08; x += 81; }
    if (x > 13) { b1 |= 0x04; x -= 27; } if (x < -13) { b1 |= 0x08; x += 27; }
    if (x > 4) { b0 |= 0x04; x -= 9; }   if (x < -4) { b0 |= 0x08; x += 9; }
    if (x > 1) { b1 |= 0x01; x -= 3; }   if (x < -1) { b1 |= 0x02; x += 3; }
    if (x > 0) { b0 |= 0x01; x -= 1; }   if (x < 0) { b0 |= 0x02; x += 1; }
    if (y > 40) { b2 |= 0x20; y -= 81; } if (y < -40) { b2 |= 0x10; y += 81; }
    if (y > 13) { b1 |= 0x20; y -= 27; } if (y < -13) { b1 |= 0x10; y += 27; }
    if (y > 4) { b0 |= 0x20; y -= 9; }   if (y < -4) { b0 |= 0x10; y += 9; }
    if (y > 1) { b1 |= 0x40; y -= 3; }   if (y < -1) { b1 |= 0x80; y += 3; }
    if (y > 0) { b0 |= 0x40; y -= 1; }   if (y < 0) { b0 |= 0x80; y += 1; }
    records.push(b0, b1, b2);
    stitchCount++;
  }

  function moveTo(tx, ty, isJump) {
    let remX = tx - curX, remY = ty - curY;
    while (Math.abs(remX) > 121 || Math.abs(remY) > 121) {
      const sx = Math.max(-121, Math.min(121, remX));
      const sy = Math.max(-121, Math.min(121, remY));
      pushDstTriplet(sx, sy, 0x83);
      curX += sx; curY += sy; remX = tx - curX; remY = ty - curY;
    }
    pushDstTriplet(remX, remY, isJump ? 0x83 : 0x03);
    curX = tx; curY = ty;
    if (curX < minX) minX = curX; if (curX > maxX) maxX = curX;
    if (-curY < minY) minY = -curY; if (-curY > maxY) maxY = -curY;
  }

  for (let bi = 0; bi < plan.blocks.length; bi++) {
    if (bi > 0) { records.push(0x00, 0x00, 0xc3); stitchCount++; }
    const pts = plan.blocks[bi].stitches;
    for (let i = 0; i < pts.length; i++) moveTo(Math.round(pts[i][0] * 10), Math.round(pts[i][1] * 10), pts[i][2] === 'jump');
  }
  records.push(0x00, 0x00, 0xf3);

  const header = new Uint8Array(512);
  header.fill(0x20);
  const label = designName.replace(/[^A-Za-z0-9 _-]/g, '').slice(0, 16).padEnd(16, ' ');
  const padNum = (n, len) => String(Math.min(Math.pow(10, len) - 1, Math.max(0, Math.round(Math.abs(n))))).padStart(len, '0');
  const hdrStr =
    `LA:${label}\rST:${padNum(stitchCount, 7)}\rCO:${padNum(Math.max(0, plan.blocks.length - 1), 3)}\r` +
    `+X:${padNum(maxX, 5)}\r-X:${padNum(minX, 5)}\r+Y:${padNum(maxY, 5)}\r-Y:${padNum(minY, 5)}\r` +
    `AX:+00000\rAY:+00000\rMX:+00000\rMY:+00000\rPD:******\r`;
  for (let i = 0; i < hdrStr.length && i < 511; i++) header[i] = hdrStr.charCodeAt(i);
  header[511] = 0x1a;

  const out = new Uint8Array(512 + records.length);
  out.set(header, 0); out.set(records, 512);
  return out;
}

// ---------- Binary Brother .PES (v1 + PEC) Encoder ----------
function encodePES(plan, designName = 'STITCH_STUDIO') {
  const stitchBytes = [];
  let curX = 0, curY = 0, minX = 0, maxX = 0, minY = 0, maxY = 0;

  function writePecVal(val, isJump) {
    if (!isJump && val >= -64 && val <= 63) {
      stitchBytes.push(val & 0x7f);
    } else {
      const clamped = Math.max(-2047, Math.min(2047, val));
      const flag = isJump ? 0x90 : 0x80;
      stitchBytes.push(flag | ((clamped >> 8) & 0x0f), clamped & 0xff);
    }
  }

  function moveTo(tx, ty, isJump) {
    let remX = tx - curX, remY = ty - curY;
    while (Math.abs(remX) > 2047 || Math.abs(remY) > 2047) {
      const sx = Math.max(-2047, Math.min(2047, remX));
      const sy = Math.max(-2047, Math.min(2047, remY));
      writePecVal(sx, true); writePecVal(sy, true);
      curX += sx; curY += sy; remX = tx - curX; remY = ty - curY;
    }
    writePecVal(remX, isJump); writePecVal(remY, isJump);
    curX = tx; curY = ty;
    if (curX < minX) minX = curX; if (curX > maxX) maxX = curX;
    if (curY < minY) minY = curY; if (curY > maxY) maxY = curY;
  }

  const colorIndices = [];
  for (let bi = 0; bi < plan.blocks.length; bi++) {
    colorIndices.push(nearestBrotherColor(plan.blocks[bi].colorHex));
    if (bi > 0) stitchBytes.push(0xfe, 0xb0, bi % 2 === 1 ? 0x02 : 0x01);
    const pts = plan.blocks[bi].stitches;
    for (let i = 0; i < pts.length; i++) moveTo(Math.round(pts[i][0] * 10), Math.round(pts[i][1] * 10), pts[i][2] === 'jump');
  }
  stitchBytes.push(0xff);
  if (!colorIndices.length) colorIndices.push(20);

  const pesStart = 22;
  const pesHdr = new Uint8Array(pesStart);
  const magic = '#PES0001';
  for (let i = 0; i < magic.length; i++) pesHdr[i] = magic.charCodeAt(i);
  const dvPes = new DataView(pesHdr.buffer);
  dvPes.setUint32(8, pesStart, true);
  dvPes.setUint16(12, plan.hoop ? plan.hoop.pesCode : 0, true);
  dvPes.setUint16(14, 1, true);

  const pecHdr = new Uint8Array(512);
  pecHdr.fill(0x20);
  const label = ('LA:' + designName.replace(/[^A-Za-z0-9 _-]/g, '').slice(0, 16).padEnd(16, ' ') + '\r');
  for (let i = 0; i < label.length; i++) pecHdr[i] = label.charCodeAt(i);
  pecHdr[32] = 0xff; pecHdr[33] = 0x00; pecHdr[34] = 0x06; pecHdr[35] = 0x26;
  pecHdr.set([0x20, 0x20, 0x20, 0x20, 0x64, 0x20, 0x00, 0x20, 0x00, 0x20, 0x20, 0x20], 36);
  pecHdr[48] = Math.max(0, Math.min(127, colorIndices.length - 1));
  for (let i = 0; i < colorIndices.length && 49 + i < 512; i++) pecHdr[49 + i] = colorIndices[i];

  const gfxHdr = new Uint8Array(20);
  const thumbOffset = 20 + stitchBytes.length;
  gfxHdr[2] = thumbOffset & 0xff; gfxHdr[3] = (thumbOffset >> 8) & 0xff; gfxHdr[4] = (thumbOffset >> 16) & 0xff;
  gfxHdr[5] = 0x31; gfxHdr[6] = 0xff; gfxHdr[7] = 0xf0;
  const dvGfx = new DataView(gfxHdr.buffer);
  dvGfx.setUint16(8, Math.max(1, Math.min(65535, maxX - minX)), true);
  dvGfx.setUint16(10, Math.max(1, Math.min(65535, maxY - minY)), true);
  dvGfx.setUint16(12, 0x01e0, true); dvGfx.setUint16(14, 0x01b0, true);
  dvGfx.setUint16(16, 0x9000 | Math.max(0, Math.min(4095, Math.round(-minX))), false);
  dvGfx.setUint16(18, 0x9000 | Math.max(0, Math.min(4095, Math.round(-minY))), false);

  const thumbs = new Uint8Array((colorIndices.length + 1) * 228);
  const out = new Uint8Array(pesHdr.length + pecHdr.length + gfxHdr.length + stitchBytes.length + thumbs.length);
  let off = 0;
  out.set(pesHdr, off); off += pesHdr.length;
  out.set(pecHdr, off); off += pecHdr.length;
  out.set(gfxHdr, off); off += gfxHdr.length;
  out.set(stitchBytes, off); off += stitchBytes.length;
  out.set(thumbs, off);
  return out;
}

// ---------- Binary Janome .JEF Encoder ----------
function encodeJEF(plan) {
  const bytes = [];
  let curX = 0, curY = 0, minX = 0, maxX = 0, minY = 0, maxY = 0, stitchCount = 0;

  function moveTo(tx, ty, isJump) {
    let remX = tx - curX, remY = ty - curY;
    while (Math.abs(remX) > 127 || Math.abs(remY) > 127) {
      const sx = Math.max(-127, Math.min(127, remX));
      const sy = Math.max(-127, Math.min(127, remY));
      bytes.push(0x80, 0x02, sx & 0xff, (-sy) & 0xff);
      curX += sx; curY += sy; remX = tx - curX; remY = ty - curY; stitchCount++;
    }
    if (isJump) bytes.push(0x80, 0x02, remX & 0xff, (-remY) & 0xff);
    else bytes.push(remX & 0xff, (-remY) & 0xff);
    curX = tx; curY = ty; stitchCount++;
    if (curX < minX) minX = curX; if (curX > maxX) maxX = curX;
    if (-curY < minY) minY = -curY; if (-curY > maxY) maxY = -curY;
  }

  const colorList = [];
  for (let bi = 0; bi < plan.blocks.length; bi++) {
    colorList.push(nearestBrotherColor(plan.blocks[bi].colorHex));
    if (bi > 0) bytes.push(0x80, 0x01);
    const pts = plan.blocks[bi].stitches;
    for (let i = 0; i < pts.length; i++) moveTo(Math.round(pts[i][0] * 10), Math.round(pts[i][1] * 10), pts[i][2] === 'jump');
  }
  bytes.push(0x80, 0x10);
  if (!colorList.length) colorList.push(1);

  const nCol = colorList.length;
  const headerSize = 116 + nCol * 8;
  const out = new Uint8Array(headerSize + bytes.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, headerSize, true);
  dv.setUint32(4, 10, true);
  const dateStr = '20261225120000  ';
  for (let i = 0; i < 16; i++) out[8 + i] = dateStr.charCodeAt(i);
  dv.setUint32(24, nCol, true);
  dv.setUint32(28, stitchCount + 1, true);
  dv.setUint32(32, plan.hoop ? plan.hoop.jefCode : 0, true);
  dv.setInt32(36, Math.abs(minX), true); dv.setInt32(40, Math.abs(maxY), true);
  dv.setInt32(44, Math.abs(maxX), true); dv.setInt32(48, Math.abs(minY), true);
  for (let i = 0; i < nCol; i++) {
    dv.setUint32(116 + i * 4, colorList[i], true);
    dv.setUint32(116 + nCol * 4 + i * 4, 13, true);
  }
  out.set(bytes, headerSize);
  return out;
}

// ---------- Binary Melco / Bernina .EXP Encoder ----------
function encodeEXP(plan) {
  const bytes = [];
  let curX = 0, curY = 0;

  function moveTo(tx, ty, isJump) {
    let remX = tx - curX, remY = ty - curY;
    while (Math.abs(remX) > 127 || Math.abs(remY) > 127) {
      const sx = Math.max(-127, Math.min(127, remX));
      const sy = Math.max(-127, Math.min(127, remY));
      bytes.push(0x80, 0x04, sx & 0xff, (-sy) & 0xff);
      curX += sx; curY += sy; remX = tx - curX; remY = ty - curY;
    }
    if (isJump) bytes.push(0x80, 0x04, remX & 0xff, (-remY) & 0xff);
    else bytes.push(remX & 0xff, (-remY) & 0xff);
    curX = tx; curY = ty;
  }

  for (let bi = 0; bi < plan.blocks.length; bi++) {
    if (bi > 0) bytes.push(0x80, 0x01, 0x00, 0x00);
    const pts = plan.blocks[bi].stitches;
    for (let i = 0; i < pts.length; i++) moveTo(Math.round(pts[i][0] * 10), Math.round(pts[i][1] * 10), pts[i][2] === 'jump');
  }
  bytes.push(0x80, 0x80);
  return new Uint8Array(bytes);
}

// ---------- SVG Stitch Vector Exporter ----------
function encodeEmbroiderySVG(plan, o) {
  const hoop = plan.hoop;
  const fab = EMB_FABRICS[o.fabric] || EMB_FABRICS.cotton;
  const bg = o.fabric === 'custom' ? (o.customFabric || '#ebe5d8') : fab.bg;
  const parts = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-hoop.w / 2} ${-hoop.h / 2} ${hoop.w} ${hoop.h}" width="${hoop.w}mm" height="${hoop.h}mm">`];
  if (bg !== 'transparent') {
    parts.push(`<rect x="${-hoop.w / 2}" y="${-hoop.h / 2}" width="${hoop.w}" height="${hoop.h}" fill="${bg}"/>`);
  }
  const sw = (0.35 * (o.threadWidth || 100)) / 100;
  for (const blk of plan.blocks) {
    let d = '', prev = null;
    for (const [x, y, cmd] of blk.stitches) {
      d += (cmd === 'jump' || !prev) ? `M${x.toFixed(2)},${y.toFixed(2)}` : `L${x.toFixed(2)},${y.toFixed(2)}`;
      prev = [x, y];
    }
    parts.push(`<path d="${d}" fill="none" stroke="${blk.colorHex}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`);
  }
  parts.push('</svg>');
  return parts.join('\n');
}

// ---------- Printable Thread Production Spec Sheet ----------
function buildThreadSpecHTML(plan, o, previewDataUrl) {
  const estMin = Math.max(1, Math.round(plan.totalStitches / 650));
  const unit = o.sizeUnit || 'mm';
  const fmtSz = (mm) => unit === 'in' ? (mm / 25.4).toFixed(2) : unit === 'cm' ? (mm / 10).toFixed(2) : mm.toFixed(1);
  const sizeLabel = `${fmtSz(plan.designWmm)}×${fmtSz(plan.designHmm)} ${unit}`;
  const rows = plan.blocks.map((b, idx) => {
    const pecId = nearestBrotherColor(b.colorHex);
    const role = b.isBorder ? 'Satin Border' : b.isLine ? 'Straight Line' : b.isText ? 'Typography' : 'Fill';
    return `<tr>
      <td>${idx + 1}</td>
      <td><span class="sw" style="background:${b.colorHex}"></span> ${b.colorHex.toUpperCase()}</td>
      <td>${role}</td>
      <td>PEC #${pecId}</td>
      <td style="text-align:right">${b.stitches.length.toLocaleString()}</td>
    </tr>`;
  }).join('');

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Embroidery Production Spec Sheet</title>
<style>
  body{font-family:-apple-system,Helvetica,Arial,sans-serif;max-width:780px;margin:32px auto;padding:0 24px;color:#18181b}
  header{display:flex;justify-content:space-between;align-items:baseline;border-bottom:2px solid #18181b;padding-bottom:12px;margin-bottom:20px}
  h1{margin:0;font-size:22px}
  .meta{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:20px 0;background:#f4f4f5;padding:14px;border-radius:8px;font-size:13px}
  .meta b{display:block;font-size:18px;margin-top:2px}
  .preview{text-align:center;margin:20px 0;padding:16px;border:1px solid #e4e4e7;border-radius:8px;background:#fafafa}
  .preview img{max-width:340px;max-height:340px}
  table{width:100%;border-collapse:collapse;font-size:13px;margin-top:16px}
  th,td{padding:8px 10px;border-bottom:1px solid #e4e4e7;text-align:left}
  th{background:#f4f4f5;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#52525b}
  .sw{display:inline-block;width:16px;height:16px;border-radius:3px;border:1px solid rgba(0,0,0,.2);vertical-align:middle;margin-right:6px}
  @media print{button{display:none}}
</style></head><body>
  <header><h1>Embroidery Production Sheet</h1><button onclick="window.print()">Print / Save PDF</button></header>
  <div class="meta">
    <div>Design Size<b>${sizeLabel}</b></div>
    <div>Total Stitches<b>${plan.totalStitches.toLocaleString()}</b></div>
    <div>Thread Changes<b>${plan.blocks.length}</b></div>
    <div>Est. Sew Time<b>~${estMin} min</b></div>
  </div>
  ${previewDataUrl ? `<div class="preview"><img src="${previewDataUrl}" alt="Embroidery preview"></div>` : ''}
  <table>
    <thead><tr><th>#</th><th>Thread Color</th><th>Layer</th><th>Brother Code</th><th style="text-align:right">Stitches</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
</body></html>`;
}
