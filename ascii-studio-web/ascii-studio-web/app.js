// STITCH × ASCII Studio Pro — Application Controller
const $ = (q) => document.querySelector(q);
const $$ = (q) => [...document.querySelectorAll(q)];

const app = $('#app');
const out = $('#out');
const stage = $('#stage');
const viewport = $('#viewport');
const frame = $('#frame');
const origEl = $('#orig');
const vid = $('#vid');
const brushCursor = $('#brushCursor');
const overlay = $('#overlay');

const UNIT_MM = { mm: 1, cm: 10, in: 25.4 };
function mmToUnit(mm, unit, dpi = 300) {
  if (unit === 'px') return (mm / 25.4) * dpi;
  return mm / (UNIT_MM[unit] || 1);
}
function unitToMm(val, unit, dpi = 300) {
  if (unit === 'px') return (val / dpi) * 25.4;
  return val * (UNIT_MM[unit] || 1);
}
function fmtUnitVal(val, unit) {
  if (unit === 'px') return String(Math.round(val));
  if (unit === 'mm') return Math.abs(val - Math.round(val)) < 0.05 ? String(Math.round(val)) : val.toFixed(1);
  return val.toFixed(2);
}
function fmtSizeLabel(wMm, hMm, unit, dpi = 300) {
  return `${fmtUnitVal(mmToUnit(wMm, unit, dpi), unit)}×${fmtUnitVal(mmToUnit(hMm, unit, dpi), unit)} ${unit}`;
}
function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

const MAX_IMAGE_BYTES = 80 * 1024 * 1024;
const MAX_VIDEO_BYTES = 500 * 1024 * 1024;
const TAINTED_MSG = 'Open through localhost or GitHub Pages to use built-in samples (see README).';
const CAM_ERR_MSG = 'Camera needs permission and https (works on GitHub Pages or localhost).';

const SAMPLES = {
  cat: { url: 'sample-cat.jpg', name: 'sample-cat.jpg', embLook: 'Cat Patch' },
  strawberry: { url: 'sample-strawberry.jpg', name: 'sample-strawberry.jpg', embLook: 'Strawberry' },
  star: { url: 'sample-star.jpg', name: 'sample-star.jpg', embLook: 'Star Patch' },
  video: { url: 'sample-video.mp4', name: 'sample-video.mp4' },
};

// ==================== ASCII DEFAULTS & LOOKS ====================
const DEF = {
  cols: 120,
  charset: 'classic',
  custom: 'ASCII',
  spacing: 100,
  font: 'ui',
  bold: false,
  bright: 0,
  contrast: 15,
  gamma: 1,
  cutoff: 0,
  sharpen: 0,
  invert: false,
  dither: 'none',
  edges: false,
  edgeT: 30,
  edgeOnly: false,
  color: 'mono',
  sat: 100,
  gain: 100,
  ink: '#e8e0cf',
  bg: '#141513',
  duoA: '#3a1c71',
  triMid: '#ff48b0',
  duoB: '#ffaf7b',
  transparent: false,
  glow: 0,
  chroma: 0,
  glitch: 0,
  grain: 0,
  vignette: 0,
  scan: false,
  posterFrame: false,
  posterTitle: 'STITCH × ASCII EDITION',
  frameColor: '#f2ede2',
  asciiText: '',
  asciiTextColor: '#ffffff',
  asciiTextSize: 9,
  asciiTextX: 50,
  asciiTextY: 86,
  mirror: false,
  exportSize: 16,
  includeAudio: true,
  sizeUnit: 'in',
  widthMm: 203.2,
  heightMm: 254.0,
  dpi: 300,
  lockRatio: true,
};

const BASE = {
  charset: 'classic', edges: false, edgeOnly: false, dither: 'none',
  glow: 0, chroma: 0, invert: false, scan: false, color: 'mono',
  cutoff: 0, sat: 100, gain: 100, sharpen: 0, glitch: 0, grain: 0,
  vignette: 0, posterFrame: false,
};

const LOOKS = [
  { name: 'Bloom', s: { charset: 'dense', color: 'original', bg: '#000000', cutoff: 12, sat: 150, gain: 130, contrast: 20 } },
  { name: 'Braille HD', s: { charset: 'braille', color: 'original', bg: '#0b0c10', contrast: 20, sat: 125, gain: 115, dither: 'bayer' } },
  { name: 'Editorial', s: { charset: 'dense', color: 'duotone', duoA: '#111111', duoB: '#f6f2e8', bg: '#111111', dither: 'atkinson', posterFrame: true, frameColor: '#f3eee2', grain: 18 } },
  { name: 'Cyber RGB', s: { charset: 'dense', color: 'tritone', duoA: '#0d0221', triMid: '#ff2a85', duoB: '#00f5d4', bg: '#06010f', chroma: 2.5, glow: 5, scan: true } },
  { name: 'Thermal', s: { charset: 'blocks', color: 'thermal', bg: '#0b0618', contrast: 25, grain: 12 } },
  { name: 'Darkroom', s: { ink: '#e8e0cf', bg: '#141513' } },
  { name: 'Matrix', s: { charset: 'binary', ink: '#39ff6a', bg: '#020702', glow: 7, scan: true } },
  { name: 'VHS', s: { color: 'original', glitch: 35, chroma: 2, scan: true, sat: 160, bg: '#08060a' } },
  { name: 'Newsprint', s: { ink: '#16150f', bg: '#efe9dc', invert: true, dither: 'atkinson' } },
  { name: 'Blueprint', s: { charset: 'dots', ink: '#e4f1ff', bg: '#123a7a', edges: true, edgeOnly: true, edgeT: 22 } },
  { name: 'Sunset', s: { charset: 'dense', color: 'duotone', duoA: '#3a1c71', duoB: '#ffaf7b', bg: '#0d0614', dither: 'floyd' } },
  { name: 'Riso', s: { charset: 'dense', color: 'duotone', duoA: '#ff48b0', duoB: '#0078bf', bg: '#f4efe4', invert: true, dither: 'floyd' } },
];

// ==================== EMBROIDERY DEFAULTS & LOOKS ====================
const EMB_DEF = {
  style: 'patch',
  sizeUnit: 'mm',
  widthMm: 100,
  heightMm: 100,
  lockRatio: true,
  hoop: '100x100',
  density: 8,
  sheen: 80,
  satinBorder: true,
  borderAuto: true,
  borderOrder: 'last',
  borderWidth: 2.4,
  borderColor: '#1a1a1a',
  angle: 35,
  straightLines: false,
  edgeSmooth: 5,
  edgeStraighten: 0,
  snapAngles: false,
  lineWidthMm: 1.8,
  drawnLines: [],
  threadWidth: 105,
  removeBg: true,
  bgTolerance: 16,
  showHoop: true,
  colorCount: 6,
  palettePreset: 'auto',
  threadOrder: [],
  threadOverrides: {},
  threadDisabled: {},
  fabric: 'linen',
  customFabric: '#ebe5d8',
  text: '',
  textOnly: false,
  typoStyle: 'varsity',
  textColor: '#d94826',
  textSize: 16,
  textArc: 0,
  textX: 50,
  textY: 85,
  textSpacing: 1,
  textRot: 0,
  adjBright: 0,
  adjContrast: 0,
  adjSat: 100,
  adjMirror: false,
  adjRotate: 0,
};

const EMB_LOOKS = [
  { name: 'Star Patch', e: { style: 'tatami', satinBorder: true, borderAuto: true, borderWidth: 2.2, density: 8, sheen: 86, angle: 45, straightLines: true, edgeSmooth: 2, edgeStraighten: 65, colorCount: 2, palettePreset: 'auto', fabric: 'transparent', showHoop: false, removeBg: true } },
  { name: 'Strawberry', e: { style: 'patch', satinBorder: true, borderAuto: false, borderColor: '#9e131e', borderWidth: 2.8, density: 8, sheen: 88, angle: 25, straightLines: false, edgeSmooth: 5, edgeStraighten: 0, colorCount: 4, palettePreset: 'auto', fabric: 'transparent', showHoop: false, removeBg: true } },
  { name: 'Cat Patch', e: { style: 'patch', satinBorder: true, borderAuto: false, borderColor: '#241c18', borderWidth: 2.4, fabric: 'linen', density: 8, sheen: 78, angle: 35, straightLines: false, edgeSmooth: 5, edgeStraighten: 0, colorCount: 6, palettePreset: 'auto', showHoop: true, removeBg: true } },
  { name: 'Cross-Stitch', e: { style: 'cross', satinBorder: false, fabric: 'cotton', density: 6, sheen: 68, palettePreset: 'auto', showHoop: true, removeBg: true } },
  { name: 'Goldwork', e: { style: 'satin', satinBorder: true, borderAuto: true, borderWidth: 2.0, fabric: 'twill', density: 8, sheen: 95, angle: 45, palettePreset: 'goldwork', showHoop: true, removeBg: true } },
  { name: 'Denim Chain', e: { style: 'chain', satinBorder: true, borderAuto: true, fabric: 'denim', density: 6, sheen: 74, angle: 25, palettePreset: 'denim', showHoop: true, removeBg: true } },
  { name: 'Neon Sketch', e: { style: 'running', satinBorder: false, fabric: 'twill', density: 7, angle: 15, palettePreset: 'neon', showHoop: false, removeBg: true } },
  { name: 'Vintage', e: { style: 'tatami', satinBorder: true, borderAuto: true, fabric: 'canvas', density: 7, sheen: 65, angle: 30, palettePreset: 'vintage', showHoop: true, removeBg: true } },
  { name: 'Sakura Satin', e: { style: 'satin', satinBorder: true, borderAuto: true, fabric: 'cotton', density: 8, sheen: 90, angle: 60, palettePreset: 'sakura', showHoop: true, removeBg: true } },
  { name: 'Mono Ink', e: { style: 'tatami', satinBorder: true, borderAuto: true, fabric: 'cotton', density: 8, sheen: 70, angle: 45, palettePreset: 'mono', showHoop: false, removeBg: true } },
];

const NUM_KEYS = new Set(['cols', 'spacing', 'bright', 'contrast', 'gamma', 'cutoff', 'sharpen', 'edgeT', 'sat', 'gain', 'glow', 'chroma', 'glitch', 'grain', 'vignette', 'asciiTextSize', 'asciiTextX', 'asciiTextY', 'exportSize', 'dpi']);
const BOOL_KEYS = new Set(['bold', 'invert', 'edges', 'edgeOnly', 'transparent', 'scan', 'posterFrame', 'mirror', 'includeAudio', 'lockRatio']);
const EMB_NUM_KEYS = new Set(['density', 'sheen', 'borderWidth', 'angle', 'edgeSmooth', 'edgeStraighten', 'lineWidthMm', 'threadWidth', 'bgTolerance', 'colorCount', 'textSize', 'textArc', 'textX', 'textY', 'textSpacing', 'textRot', 'adjBright', 'adjContrast', 'adjSat', 'adjRotate']);
const EMB_BOOL_KEYS = new Set(['satinBorder', 'borderAuto', 'straightLines', 'snapAngles', 'removeBg', 'showHoop', 'textOnly', 'adjMirror', 'lockRatio']);

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return { ...fallback };
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return { ...fallback };
  }
}

function loadSavedTheme() {
  try {
    const t = localStorage.getItem('ascii-theme');
    return t === 'pro' || t === 'crt' || t === 'paper' ? t : 'pro';
  } catch {
    return 'pro';
  }
}

// ==================== GLOBAL APP STATE ====================
let mode = 'ascii';
let s = loadJson('ascii-settings', DEF);
let emb = loadJson('emb-settings', EMB_DEF);
if (!emb.threadOverrides) emb.threadOverrides = {};
if (!emb.threadDisabled) emb.threadDisabled = {};
if (!Array.isArray(emb.threadOrder)) emb.threadOrder = [];
if (!Array.isArray(emb.drawnLines)) emb.drawnLines = [];

let asciiTab = 'glyphs';
let embTab = 'stitch';
let activeTool = 'select'; // 'select' | 'brush' | 'eraser' | 'eyedropper'
let activePaintThread = 0;
let brushSize = 4;

let zoom = 1;
let panX = 0;
let panY = 0;

let hist = [];
let fut = [];
let lastSnap = JSON.stringify({ s, emb });
let activeLook = 'Darkroom';
let activeEmbLook = 'Cat Patch';
let lastFrame = null;
let lastEmbPlan = null;
let paintMask = null; // Int16Array(gw*gh), -2 = untouched, -1 = erase, >=0 = thread idx
let paintGridW = 0;
let paintGridH = 0;

// Media
let source = null;
let photoSource = null;
let blobUrls = [];
let camStream = null;
let raf = 0;
let taintedNotified = false;
let thumbsNeedsFrame = false;

// Video Audio & Recording
let audioCtx = null, mediaSrcNode = null, speakerGain = null, audioDest = null;
let isMuted = true, userLoop = true;
let recorder = null, recChunks = [], recStream = null, recWorkCanvas = null, recCanvas = null;
let recMime = '', recTimer = null, recStartTime = 0, recStopRequested = false;

// Stitch Simulator
let simOpen = false;
let simPlaying = false;
let simProgress = 0;
let simLastTs = 0;

function toast(msg, ms = 2200) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), ms);
}

function fmtTime(sec) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
}

function fmtBytes(bytes) {
  return bytes >= 1024 * 1024 ? (bytes / (1024 * 1024)).toFixed(1) + ' MB' : Math.max(1, Math.round(bytes / 1024)) + ' KB';
}

function handleRenderError(err) {
  if (err && err.message === 'TAINTED') {
    if (!taintedNotified) { taintedNotified = true; toast(TAINTED_MSG, 4500); }
  } else if (err) {
    console.error(err);
    toast('Could not render this frame.');
  }
}

// ==================== ZOOM & FIT ====================
function applyViewportTransform() {
  viewport.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
  $('#zoomFit').textContent = `${Math.round(zoom * 100)}%`;
  stage.classList.toggle('can-pan', activeTool === 'select' && zoom > 1.02);
}

function setZoom(nextZoom) {
  zoom = Math.max(0.25, Math.min(4.0, nextZoom));
  if (zoom <= 1.01) { panX = 0; panY = 0; }
  applyViewportTransform();
}

function fit() {
  if (!out.width || !out.height) return;
  const W = Math.max(120, stage.clientWidth - 48);
  const H = Math.max(100, stage.clientHeight - 102);
  const k = Math.min(W / out.width, H / out.height);
  out.style.width = Math.round(out.width * k) + 'px';
  out.style.height = Math.round(out.height * k) + 'px';
  applyViewportTransform();
}

// ==================== MODES, TABS & TOOLS ====================
function setTool(tool) {
  if (mode === 'ascii' && (tool === 'brush' || tool === 'eraser' || tool === 'line')) tool = 'select';
  activeTool = tool;
  $$('.rail button[data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === tool));
  stage.classList.remove('tool-select', 'tool-brush', 'tool-eraser', 'tool-eyedropper', 'tool-line');
  stage.classList.add('tool-' + tool);
  const badges = {
    select: 'Tool: Select · Drag text or pan',
    brush: `Tool: Brush · Thread ${activePaintThread + 1}`,
    line: `Tool: Straight Line · Shift snaps 45°`,
    eraser: 'Tool: Eraser · Remove stitches',
    eyedropper: 'Tool: Eyedropper · Sample color',
  };
  $('#toolBadge').textContent = badges[tool] || '';
  if (tool !== 'brush' && tool !== 'eraser') brushCursor.style.display = 'none';
  if (tool !== 'line' && overlay) {
    const octx = overlay.getContext('2d');
    if (octx) octx.clearRect(0, 0, overlay.width, overlay.height);
  }
  const lineBtn = $('#activateLineToolBtn');
  if (lineBtn) lineBtn.classList.toggle('on', tool === 'line');
  applyViewportTransform();
}

function switchTab(kind, name) {
  if (kind === 'ascii') {
    asciiTab = name;
    $$('#asciiTabs button').forEach((b) => b.classList.toggle('on', b.dataset.atab === name));
    $$('[data-apane]').forEach((p) => p.classList.toggle('on', p.dataset.apane === name));
  } else {
    embTab = name;
    $$('#embTabs button').forEach((b) => b.classList.toggle('on', b.dataset.etab === name));
    $$('[data-epane]').forEach((p) => p.classList.toggle('on', p.dataset.epane === name));
  }
}

function setMode(nextMode) {
  if (nextMode !== 'ascii' && nextMode !== 'embroidery') return;
  if (mode === nextMode) return;
  if (nextMode === 'embroidery' && recorder && recorder.state === 'recording') stopRecording(true);
  if (nextMode === 'ascii' && simOpen) toggleSim(false);

  mode = nextMode;
  app.dataset.mode = mode;
  $('#modeAscii').classList.toggle('on', mode === 'ascii');
  $('#modeAscii').setAttribute('aria-selected', String(mode === 'ascii'));
  $('#modeEmb').classList.toggle('on', mode === 'embroidery');
  $('#modeEmb').setAttribute('aria-selected', String(mode === 'embroidery'));

  $('#file').accept = mode === 'embroidery' ? PHOTO_ACCEPT : ALL_MEDIA_ACCEPT;
  $('#openTxt').textContent = mode === 'embroidery' ? 'Open photo' : 'Open';
  $('#stageHint').textContent = mode === 'embroidery'
    ? 'Drop a photo · Try Samples → Strawberry Patch or Yellow Star · Press P for Stitch Player'
    : 'Drop or paste JPG, PNG, GIF, TIFF, SVG, HEIC, BMP, RAW, or video';

  if (mode === 'embroidery') {
    if (source && source.kind === 'video') vid.pause();
    setVideoModeUI('image');
    if (photoSource) {
      origEl.src = photoSource.url;
      $('#fname').textContent = photoSource.name;
    }
  } else {
    setTool('select');
    if (source) {
      setVideoModeUI(source.kind);
      $('#fname').textContent = source.name;
      if (source.kind === 'image' && photoSource) origEl.src = photoSource.url;
    }
  }

  zoom = 1; panX = 0; panY = 0;
  sync();
  buildThumbs();
  renderNow();
}

// ==================== RENDERING ====================
function renderAsciiNow() {
  if (!source || !source.el) return;
  const t = performance.now();
  try {
    const r = draw(out, s, source.el, 12);
    if (!r) return;
    lastFrame = r;
    fit();
    const ms = Math.round(performance.now() - t);
    const sz = fmtSizeLabel(s.widthMm, s.heightMm, s.sizeUnit, s.dpi);
    $('#hud').textContent = `${r.cols}×${r.rows} glyphs · ${sz} · ${ms} ms`;
    const meta = $('#expAsciiMeta');
    if (meta) meta.textContent = `Exports at ${sz} (${s.dpi} DPI). Change size in tab 1. Size.`;
  } catch (err) {
    handleRenderError(err);
  }
}

function renderEmbroideryNow() {
  const imgEl = photoSource ? photoSource.el : null;
  if (!imgEl && !(emb.text || '').trim()) return;
  const t = performance.now();
  try {
    const plan = buildEmbroideryPlan(imgEl, emb, paintMask);
    lastEmbPlan = plan;
    if (paintGridW !== plan.gw || paintGridH !== plan.gh) {
      paintMask = null;
      paintGridW = plan.gw;
      paintGridH = plan.gh;
    }
    if (simOpen) {
      const drawn = drawStitchSimulation(out, plan, emb, 780, simProgress);
      $('#simCount').textContent = `${drawn.toLocaleString()} / ${plan.totalStitches.toLocaleString()} stitches`;
      $('#simScrub').value = String(simProgress);
    } else {
      drawEmbroidery(out, plan, emb, 780);
    }
    if (overlay) {
      overlay.width = out.width;
      overlay.height = out.height;
    }
    fit();
    const ms = Math.round(performance.now() - t);
    const estMin = Math.max(1, Math.round(plan.totalStitches / 650));
    const sz = fmtSizeLabel(plan.designWmm, plan.designHmm, emb.sizeUnit);
    $('#hud').textContent = `${plan.totalStitches.toLocaleString()} stitches · ${plan.blocks.length} colors · ${sz} · ~${estMin}m · ${ms} ms`;
    const meta = $('#expEmbMeta');
    if (meta) meta.textContent = `Exports at ${sz} (${plan.totalStitches.toLocaleString()} stitches, ${plan.blocks.length} colors in exact sewing order).`;
    renderThreadPaletteUI(plan);
  } catch (err) {
    handleRenderError(err);
  }
}

function renderNow() {
  if (mode === 'embroidery') renderEmbroideryNow();
  else renderAsciiNow();
}

function render() {
  if (mode === 'ascii' && recorder && recorder.state === 'recording') return;
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(renderNow);
}

// ==================== THREAD SEWING ORDER & PALETTE EDITOR ====================
let _dragThreadPos = -1;

function moveThreadOrder(fromPos, toPos) {
  if (!lastEmbPlan) return;
  const ord = [...lastEmbPlan.threadOrder];
  if (fromPos < 0 || fromPos >= ord.length || toPos < 0 || toPos >= ord.length || fromPos === toPos) return;
  const [moved] = ord.splice(fromPos, 1);
  ord.splice(toPos, 0, moved);
  emb.threadOrder = ord;
  commit();
  renderNow();
}

function renderThreadPaletteUI(plan) {
  const list = $('#threadList');
  if (!list || !plan) return;
  const ord = plan.threadOrder || [];
  const orderedPhoto = ord.map((idx) => plan.threads[idx]).filter(Boolean);

  list.innerHTML = '';
  orderedPhoto.forEach((th, pos) => {
    const row = document.createElement('div');
    row.className = 'thread-row' + (th.enabled ? '' : ' off') + (activePaintThread === th.idx ? ' brush-active' : '');
    row.draggable = true;
    row.dataset.pos = String(pos);

    row.addEventListener('dragstart', (e) => {
      _dragThreadPos = pos;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(pos));
    });
    row.addEventListener('dragover', (e) => {
      e.preventDefault();
      row.classList.add('drag-over');
    });
    row.addEventListener('dragleave', () => row.classList.remove('drag-over'));
    row.addEventListener('drop', (e) => {
      e.preventDefault();
      row.classList.remove('drag-over');
      const from = _dragThreadPos >= 0 ? _dragThreadPos : Number(e.dataTransfer.getData('text/plain'));
      _dragThreadPos = -1;
      moveThreadOrder(from, pos);
    });

    const handle = document.createElement('span');
    handle.className = 'drag-handle';
    handle.textContent = '⋮⋮';
    handle.title = 'Drag to change sewing order';

    const badge = document.createElement('span');
    badge.className = 'step-badge';
    badge.textContent = ordinal(pos + 1);
    badge.title = `Sews ${ordinal(pos + 1)}`;

    const col = document.createElement('input');
    col.type = 'color';
    col.value = th.hex;
    col.title = `Change color for step ${pos + 1}`;
    col.addEventListener('input', () => {
      emb.threadOverrides = { ...emb.threadOverrides, [th.idx]: col.value };
      render();
    });
    col.addEventListener('change', commit);

    const meta = document.createElement('div');
    meta.className = 'th-meta';
    const nameEl = document.createElement('span');
    nameEl.className = 'th-name';
    nameEl.textContent = th.hex.toUpperCase();
    const subEl = document.createElement('span');
    subEl.className = 'th-sub';
    const stCnt = (plan.stitchCounts && plan.stitchCounts[th.idx]) || 0;
    subEl.textContent = `${stCnt.toLocaleString()} st`;
    meta.append(nameEl, subEl);

    const upBtn = document.createElement('button');
    upBtn.type = 'button';
    upBtn.className = 'th-btn';
    upBtn.textContent = '↑';
    upBtn.title = 'Sew earlier (underneath)';
    upBtn.disabled = pos === 0;
    upBtn.onclick = () => moveThreadOrder(pos, pos - 1);

    const dnBtn = document.createElement('button');
    dnBtn.type = 'button';
    dnBtn.className = 'th-btn';
    dnBtn.textContent = '↓';
    dnBtn.title = 'Sew later (on top)';
    dnBtn.disabled = pos === orderedPhoto.length - 1;
    dnBtn.onclick = () => moveThreadOrder(pos, pos + 1);

    const brushBtn = document.createElement('button');
    brushBtn.type = 'button';
    brushBtn.className = 'th-btn th-brush' + (activePaintThread === th.idx ? ' on' : '');
    brushBtn.textContent = '✎';
    brushBtn.title = 'Use this color for Brush & Straight Line tools';
    brushBtn.onclick = () => {
      activePaintThread = th.idx;
      setTool(activeTool === 'line' ? 'line' : 'brush');
      renderThreadPaletteUI(lastEmbPlan);
    };

    const tog = document.createElement('button');
    tog.type = 'button';
    tog.className = 'th-btn th-tog' + (th.enabled ? ' on' : '');
    tog.textContent = th.enabled ? 'On' : 'Skip';
    tog.title = th.enabled ? 'Hide / skip this thread' : 'Enable this thread';
    tog.onclick = () => {
      emb.threadDisabled = { ...emb.threadDisabled, [th.idx]: th.enabled };
      commit();
      renderNow();
    };

    row.append(handle, badge, col, meta, upBtn, dnBtn, brushBtn, tog);
    list.append(row);
  });
}

// ==================== LOOKS BAR ====================
function buildThumbs() {
  $$('.look').forEach((b) => b.remove());
  if (mode === 'embroidery') {
    const imgEl = photoSource ? photoSource.el : null;
    EMB_LOOKS.forEach((l) => {
      const b = document.createElement('button');
      b.className = 'look' + (l.name === activeEmbLook ? ' on' : '');
      b.type = 'button';
      const c = document.createElement('canvas');
      try {
        const previewOpts = { ...EMB_DEF, ...l.e, density: 5, gridRes: 140, threadOverrides: {}, threadDisabled: {} };
        const p = buildEmbroideryPlan(imgEl, previewOpts, null);
        drawEmbroidery(c, p, previewOpts, 150);
      } catch (err) {
        handleRenderError(err);
      }
      b.append(c, l.name);
      b.onclick = () => applyEmbLook(l.name);
      $('#looks').append(b);
    });
    return;
  }

  if (!source || !source.el) return;
  LOOKS.forEach((l) => {
    const b = document.createElement('button');
    b.className = 'look' + (l.name === activeLook ? ' on' : '');
    b.type = 'button';
    const c = document.createElement('canvas');
    try {
      draw(c, { ...DEF, ...BASE, ...l.s, cols: 60, mirror: false }, source.el, 8);
    } catch (err) {
      handleRenderError(err);
    }
    b.append(c, l.name);
    b.onclick = () => applyLook(l.name);
    $('#looks').append(b);
  });
}

function applyLook(name) {
  const l = LOOKS.find((v) => v.name === name);
  if (!l) return;
  s = { ...s, ...BASE, ...l.s };
  activeLook = name;
  $$('.look').forEach((b) => b.classList.toggle('on', b.textContent === name));
  commit();
  sync();
  render();
}

function applyEmbLook(name) {
  const l = EMB_LOOKS.find((v) => v.name === name);
  if (!l) return;
  emb = { ...emb, ...l.e, threadOverrides: {}, threadDisabled: {}, threadOrder: [] };
  paintMask = null;
  activeEmbLook = name;
  $$('.look').forEach((b) => b.classList.toggle('on', b.textContent === name));
  commit();
  sync();
  renderNow();
}

// ==================== SIZE & UNIT SYNC ====================
function currentPhotoAspect() {
  if (photoSource && photoSource.el && photoSource.el.naturalWidth && photoSource.el.naturalHeight) {
    const rot = ((emb.adjRotate || 0) % 360 + 360) % 360;
    const swap = rot === 90 || rot === 270;
    return swap
      ? photoSource.el.naturalHeight / photoSource.el.naturalWidth
      : photoSource.el.naturalWidth / photoSource.el.naturalHeight;
  }
  return 1;
}

function currentAsciiAspect() {
  if (source && source.el) {
    const [sw, sh] = srcSize(source.el);
    if (sw && sh) return sw / sh;
  }
  return 1;
}

function syncSizeInputs() {
  const aUnit = s.sizeUnit || 'in';
  $$('#asciiUnitSeg button').forEach((b) => b.classList.toggle('on', b.dataset.unit === aUnit));
  $$('[data-ulbl="ascii"]').forEach((el) => (el.textContent = aUnit));
  const aw = $('#asciiWIn'), ah = $('#asciiHIn');
  if (aw && document.activeElement !== aw) aw.value = fmtUnitVal(mmToUnit(s.widthMm, aUnit, s.dpi), aUnit);
  if (ah && document.activeElement !== ah) ah.value = fmtUnitVal(mmToUnit(s.heightMm, aUnit, s.dpi), aUnit);
  if (aw && ah) {
    const step = aUnit === 'px' ? '10' : aUnit === 'mm' ? '1' : '0.1';
    aw.step = step; ah.step = step;
  }

  const eUnit = emb.sizeUnit || 'mm';
  $$('#embUnitSeg button').forEach((b) => b.classList.toggle('on', b.dataset.unit === eUnit));
  $$('[data-ulbl="emb"]').forEach((el) => (el.textContent = eUnit));
  const ew = $('#embWIn'), eh = $('#embHIn');
  if (ew && document.activeElement !== ew) ew.value = fmtUnitVal(mmToUnit(emb.widthMm, eUnit), eUnit);
  if (eh && document.activeElement !== eh) eh.value = fmtUnitVal(mmToUnit(emb.heightMm, eUnit), eUnit);
  if (ew && eh) {
    const step = eUnit === 'mm' ? '1' : '0.1';
    ew.step = step; eh.step = step;
  }
}

// ==================== SYNC & HISTORY ====================
function sync() {
  $$('[data-k]').forEach((el) => {
    const k = el.dataset.k;
    if (el.type === 'checkbox') el.checked = !!s[k];
    else if (document.activeElement !== el) el.value = s[k];
  });
  $$('[data-out]').forEach((oEl) => {
    const k = oEl.dataset.out;
    const v = s[k];
    if (k === 'gamma') oEl.textContent = (+v).toFixed(2);
    else if (['spacing', 'sat', 'gain', 'cutoff', 'sharpen', 'glitch', 'grain', 'vignette', 'asciiTextX', 'asciiTextY'].includes(k)) oEl.textContent = v + '%';
    else oEl.textContent = v;
  });
  $$('[data-seg]').forEach((g) => g.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', s[g.dataset.seg] === c.dataset.v)));
  $('#customIn').classList.toggle('hide', s.charset !== 'custom');
  $$('.duo').forEach((e) => e.classList.toggle('hide', s.color !== 'duotone' && s.color !== 'tritone'));
  $$('.tri').forEach((e) => e.classList.toggle('hide', s.color !== 'tritone'));
  $$('.orig-only').forEach((e) => e.classList.toggle('hide', s.color !== 'original'));
  $('#inkL').classList.toggle('hide', s.color !== 'mono');

  $$('[data-ek]').forEach((el) => {
    const k = el.dataset.ek;
    if (el.type === 'checkbox') el.checked = !!emb[k];
    else if (document.activeElement !== el) el.value = emb[k];
  });
  $$('[data-eout]').forEach((oEl) => {
    const k = oEl.dataset.eout;
    const v = emb[k];
    if (k === 'angle' || k === 'textRot') oEl.textContent = v + '°';
    else if (k === 'borderWidth' || k === 'lineWidthMm') oEl.textContent = Number(v).toFixed(1);
    else if (['threadWidth', 'sheen', 'edgeStraighten', 'textX', 'textY', 'adjSat'].includes(k)) oEl.textContent = v + '%';
    else oEl.textContent = v;
  });
  $$('[data-eseg]').forEach((g) => g.querySelectorAll('.chip, .style-card').forEach((c) => c.classList.toggle('on', emb[g.dataset.eseg] === c.dataset.v)));
  $$('#anglePresets .chip').forEach((c) => c.classList.toggle('on', Number(c.dataset.angle) === Number(emb.angle)));
  const activeShape = emb.edgeStraighten > 0 ? 'crisp' : (emb.edgeSmooth > 6 ? 'curved' : 'vector');
  $$('#shapeModeBtns button').forEach((b) => b.classList.toggle('on', b.dataset.shape === activeShape));
  $('#bgTolRow').classList.toggle('hide', !emb.removeBg);
  $('#patchBorderRow').classList.toggle('hide', !!emb.borderAuto);
  $('#customFabRow').classList.toggle('hide', emb.fabric !== 'custom');

  syncSizeInputs();

  const isTransparent = mode === 'embroidery' ? emb.fabric === 'transparent' : !!s.transparent;
  frame.classList.toggle('checker', isTransparent);
  $('#undo').disabled = hist.length === 0;
  $('#redo').disabled = fut.length === 0;
}

function commit() {
  const snap = JSON.stringify({ s, emb });
  if (snap !== lastSnap) {
    hist.push(lastSnap);
    if (hist.length > 60) hist.shift();
    fut = [];
    lastSnap = snap;
  }
  try {
    localStorage.setItem('ascii-settings', JSON.stringify(s));
    localStorage.setItem('emb-settings', JSON.stringify(emb));
  } catch {}
  $('#undo').disabled = hist.length === 0;
  $('#redo').disabled = fut.length === 0;
}

function undo() {
  if (!hist.length) return;
  fut.push(JSON.stringify({ s, emb }));
  const prev = JSON.parse(hist.pop());
  s = prev.s; emb = prev.emb; lastSnap = JSON.stringify({ s, emb });
  try {
    localStorage.setItem('ascii-settings', JSON.stringify(s));
    localStorage.setItem('emb-settings', JSON.stringify(emb));
  } catch {}
  sync(); renderNow();
}

function redo() {
  if (!fut.length) return;
  hist.push(JSON.stringify({ s, emb }));
  const next = JSON.parse(fut.pop());
  s = next.s; emb = next.emb; lastSnap = JSON.stringify({ s, emb });
  try {
    localStorage.setItem('ascii-settings', JSON.stringify(s));
    localStorage.setItem('emb-settings', JSON.stringify(emb));
  } catch {}
  sync(); renderNow();
}

function applyTheme(t) {
  const theme = t === 'crt' || t === 'paper' ? t : 'pro';
  app.className = 'skin-' + theme;
  $('#themeSel').value = theme;
  try { localStorage.setItem('ascii-theme', theme); } catch {}
  setTimeout(fit, 40);
}

// ==================== MEDIA LOADING ====================
function stopVideoAndCamera() {
  stopRecording(true);
  if (camStream) { camStream.getTracks().forEach((tr) => tr.stop()); camStream = null; }
  if (vid.srcObject) vid.srcObject = null;
  vid.pause();
  vid.removeAttribute('src');
  taintedNotified = false;
}

function setVideoModeUI(kind) {
  const isVid = mode === 'ascii' && (kind === 'video' || kind === 'camera');
  const isCam = mode === 'ascii' && kind === 'camera';
  stage.classList.toggle('is-video-stage', isVid);
  stage.classList.toggle('is-camera', isCam);
  frame.classList.toggle('is-video', isVid);
  $('#playBtn').textContent = vid.paused ? 'Play' : 'Pause';
  $('#loopBtn').classList.toggle('on', userLoop);
  $('#muteBtn').textContent = isMuted ? 'Muted' : 'Sound';
  $('#muteBtn').classList.toggle('on', !isMuted);
}

function updateTransportTime(displayTime) {
  if (!source || source.kind !== 'video') return;
  const dur = isFinite(vid.duration) ? vid.duration : 0;
  const cur = displayTime != null ? displayTime : (isFinite(vid.currentTime) ? vid.currentTime : 0);
  $('#scrub').max = dur > 0 ? dur : 1;
  if (displayTime == null && document.activeElement !== $('#scrub')) $('#scrub').value = cur;
  $('#timeTxt').textContent = `${fmtTime(cur)} / ${fmtTime(dur)}`;
}

function setLoadedPhoto(im, url, name, isBlob = false, autoEmbLook = null) {
  stopVideoAndCamera();
  if (isBlob) blobUrls.push(url);
  photoSource = { el: im, url, name };
  source = { kind: 'image', el: im, name };
  origEl.src = url;
  $('#fname').textContent = name;
  paintMask = null;
  emb.threadOverrides = {};
  emb.threadDisabled = {};
  emb.threadOrder = [];
  emb.drawnLines = [];
  if (im && im.naturalWidth && im.naturalHeight) {
    const asp = im.naturalWidth / im.naturalHeight;
    if (emb.lockRatio) emb.heightMm = Math.max(10, Math.min(500, Math.round((emb.widthMm / asp) * 10) / 10));
    if (s.lockRatio) s.heightMm = Math.max(10, Math.min(1500, Math.round((s.widthMm / asp) * 10) / 10));
  }
  setVideoModeUI('image');
  if (autoEmbLook && mode === 'embroidery') {
    const l = EMB_LOOKS.find((v) => v.name === autoEmbLook);
    if (l) { emb = { ...emb, ...l.e }; activeEmbLook = autoEmbLook; }
  }
  sync();
  buildThumbs();
  renderNow();
}

function loadImageUrl(url, name, autoEmbLook = null) {
  const im = new Image();
  im.crossOrigin = 'anonymous';
  im.onload = () => setLoadedPhoto(im, url, name, false, autoEmbLook);
  im.onerror = () => toast('Could not open that image.');
  im.src = url;
}

function loadVideoSrc(url, name, isBlob = false) {
  if (mode === 'embroidery') return toast('Embroidery mode supports photos only — switch to ASCII for video.', 3200);
  stopVideoAndCamera();
  if (isBlob) blobUrls.push(url);
  vid.loop = userLoop;
  vid.playbackRate = Number($('#speedSel').value) || 1;
  vid.muted = audioCtx ? false : true;
  if (speakerGain) speakerGain.gain.value = isMuted ? 0 : 1;
  vid.src = url;
  vid.load();
  vid.addEventListener('loadeddata', () => {
    source = { kind: 'video', el: vid, name };
    $('#fname').textContent = name;
    setVideoModeUI('video');
    vid.play().catch(() => {});
    updateTransportTime();
    thumbsNeedsFrame = true;
    buildThumbs();
    renderNow();
  }, { once: true });
  vid.addEventListener('error', () => {
    toast('This video codec is not natively playable in your browser. Try MP4 (H.264), WebM, or MOV.', 4500);
  }, { once: true });
}

async function startCamera() {
  if (mode === 'embroidery') return toast('Camera is available in ASCII mode.');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return toast(CAM_ERR_MSG, 4000);
  stopVideoAndCamera();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 }, audio: false });
    camStream = stream;
    s.mirror = true; commit(); sync();
    vid.srcObject = stream; vid.muted = true;
    await vid.play().catch(() => {});
    const onReady = () => {
      source = { kind: 'camera', el: vid, name: 'camera · live' };
      $('#fname').textContent = 'camera · live';
      setVideoModeUI('camera');
      buildThumbs();
      renderNow();
    };
    if (vid.videoWidth > 0) onReady();
    else vid.addEventListener('loadeddata', onReady, { once: true });
  } catch {
    toast(CAM_ERR_MSG, 4000);
  }
}

async function handleFile(file) {
  if (!file) return;
  const kind = classifyMediaFile(file);
  if (kind === 'video') {
    if (mode === 'embroidery') return toast('Embroidery mode supports photos only — switch to ASCII for video.', 3500);
    if (file.size > MAX_VIDEO_BYTES) return toast('Video is larger than 500 MB.');
    loadVideoSrc(URL.createObjectURL(file), file.name, true);
    return;
  }
  if (kind === 'image') {
    if (file.size > MAX_IMAGE_BYTES) return toast('Photo is larger than 80 MB.');
    try {
      const { img, url } = await decodePhotoFile(file, (msg) => toast(msg, 3000));
      setLoadedPhoto(img, url, file.name, true);
    } catch (err) {
      toast((err && err.message) || 'Could not decode that image format.', 4000);
    }
    return;
  }
  toast('Unsupported file. Try JPG, PNG, GIF, TIFF, SVG, HEIC, BMP, RAW, or MP4/MOV/WebM/AVI/WMV/MPA.', 3800);
}

// ==================== INTERACTIVE CANVAS POINTER TOOLS ====================
let draggingMode = null; // 'pan' | 'paint' | 'text' | 'line'
let dragStart = { x: 0, y: 0, panX: 0, panY: 0 };
let lineStartNorm = null;
let lineEndNorm = null;

function clientToDesignNorm(clientX, clientY, snapFrom = null, shiftKey = false) {
  if (!lastEmbPlan) return null;
  const rect = out.getBoundingClientRect();
  const pxPerMm = Math.min(out.width / lastEmbPlan.hoop.w, out.height / lastEmbPlan.hoop.h);
  const dw = lastEmbPlan.designWmm * pxPerMm;
  const dh = lastEmbPlan.designHmm * pxPerMm;
  const ox = (out.width - dw) / 2;
  const oy = (out.height - dh) / 2;
  const cx = ((clientX - rect.left) / rect.width) * out.width;
  const cy = ((clientY - rect.top) / rect.height) * out.height;
  let nx = (cx - ox) / dw;
  let ny = (cy - oy) / dh;
  if (snapFrom && shiftKey) {
    const dx = (nx - snapFrom.x) * lastEmbPlan.designWmm;
    const dy = (ny - snapFrom.y) * lastEmbPlan.designHmm;
    const len = Math.hypot(dx, dy);
    if (len > 0.01) {
      const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
      nx = snapFrom.x + (Math.cos(ang) * len) / lastEmbPlan.designWmm;
      ny = snapFrom.y + (Math.sin(ang) * len) / lastEmbPlan.designHmm;
    }
  }
  return { x: Math.max(0, Math.min(1, nx)), y: Math.max(0, Math.min(1, ny)) };
}

function drawLineOverlay() {
  if (!overlay) return;
  const octx = overlay.getContext('2d');
  octx.clearRect(0, 0, overlay.width, overlay.height);
  if (!lineStartNorm || !lineEndNorm || !lastEmbPlan) return;
  const pxPerMm = Math.min(overlay.width / lastEmbPlan.hoop.w, overlay.height / lastEmbPlan.hoop.h);
  const dw = lastEmbPlan.designWmm * pxPerMm;
  const dh = lastEmbPlan.designHmm * pxPerMm;
  const ox = (overlay.width - dw) / 2;
  const oy = (overlay.height - dh) / 2;
  const x1 = ox + lineStartNorm.x * dw;
  const y1 = oy + lineStartNorm.y * dh;
  const x2 = ox + lineEndNorm.x * dw;
  const y2 = oy + lineEndNorm.y * dh;
  const col = (lastEmbPlan.threads[activePaintThread] && lastEmbPlan.threads[activePaintThread].hex) || '#ffffff';
  octx.save();
  octx.strokeStyle = col;
  octx.lineWidth = Math.max(2, (Number(emb.lineWidthMm) || 1.8) * pxPerMm);
  octx.lineCap = 'round';
  octx.globalAlpha = 0.85;
  octx.beginPath();
  octx.moveTo(x1, y1);
  octx.lineTo(x2, y2);
  octx.stroke();
  octx.setLineDash([4, 4]);
  octx.strokeStyle = '#ffffff';
  octx.lineWidth = 1.5;
  octx.beginPath();
  octx.moveTo(x1, y1);
  octx.lineTo(x2, y2);
  octx.stroke();
  octx.restore();
}

function canvasPointToDesignGrid(clientX, clientY) {
  if (!lastEmbPlan) return null;
  const rect = out.getBoundingClientRect();
  const nx = (clientX - rect.left) / rect.width;
  const ny = (clientY - rect.top) / rect.height;
  if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return null;
  const pxPerMm = Math.min(out.width / lastEmbPlan.hoop.w, out.height / lastEmbPlan.hoop.h);
  const dw = lastEmbPlan.designWmm * pxPerMm;
  const dh = lastEmbPlan.designHmm * pxPerMm;
  const ox = (out.width - dw) / 2;
  const oy = (out.height - dh) / 2;
  const cx = nx * out.width;
  const cy = ny * out.height;
  const gx = Math.floor(((cx - ox) / dw) * lastEmbPlan.gw);
  const gy = Math.floor(((cy - oy) / dh) * lastEmbPlan.gh);
  if (gx < 0 || gx >= lastEmbPlan.gw || gy < 0 || gy >= lastEmbPlan.gh) return null;
  return { gx, gy };
}

function paintAt(clientX, clientY) {
  if (!lastEmbPlan) return;
  const pt = canvasPointToDesignGrid(clientX, clientY);
  if (!pt) return;
  if (!paintMask || paintMask.length !== lastEmbPlan.gw * lastEmbPlan.gh) {
    paintMask = new Int16Array(lastEmbPlan.gw * lastEmbPlan.gh);
    paintMask.fill(-2);
    paintGridW = lastEmbPlan.gw;
    paintGridH = lastEmbPlan.gh;
  }
  const val = activeTool === 'eraser' ? -1 : activePaintThread;
  const r = brushSize;
  const r2 = r * r;
  for (let dy = -r; dy <= r; dy++) {
    const yy = pt.gy + dy;
    if (yy < 0 || yy >= lastEmbPlan.gh) continue;
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy > r2) continue;
      const xx = pt.gx + dx;
      if (xx < 0 || xx >= lastEmbPlan.gw) continue;
      paintMask[yy * lastEmbPlan.gw + xx] = val;
    }
  }
  render();
}

function sampleEyedropper(clientX, clientY) {
  const rect = out.getBoundingClientRect();
  const cx = Math.max(0, Math.min(out.width - 1, Math.floor(((clientX - rect.left) / rect.width) * out.width)));
  const cy = Math.max(0, Math.min(out.height - 1, Math.floor(((clientY - rect.top) / rect.height) * out.height)));
  try {
    const d = out.getContext('2d').getImageData(cx, cy, 1, 1).data;
    const col = embRgbToHex(d[0], d[1], d[2]);
    if (mode === 'embroidery') {
      emb.threadOverrides = { ...emb.threadOverrides, [activePaintThread]: col };
      commit(); renderNow();
      toast(`Thread ${activePaintThread + 1} set to ${col.toUpperCase()}`);
    } else {
      s.ink = col; commit(); sync(); render();
      toast(`Ink color set to ${col.toUpperCase()}`);
    }
  } catch {
    toast('Cannot sample color from this frame.');
  }
  setTool('select');
}

out.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  if (activeTool === 'eyedropper') {
    sampleEyedropper(e.clientX, e.clientY);
    return;
  }
  if (mode === 'embroidery' && activeTool === 'line') {
    const p = clientToDesignNorm(e.clientX, e.clientY);
    if (!p) return;
    draggingMode = 'line';
    lineStartNorm = p;
    lineEndNorm = p;
    out.setPointerCapture(e.pointerId);
    drawLineOverlay();
    return;
  }
  if (mode === 'embroidery' && (activeTool === 'brush' || activeTool === 'eraser')) {
    draggingMode = 'paint';
    out.setPointerCapture(e.pointerId);
    paintAt(e.clientX, e.clientY);
    return;
  }
  // Check if user grabbed near text overlay to drag it directly on canvas
  const rect = out.getBoundingClientRect();
  const nx = ((e.clientX - rect.left) / rect.width) * 100;
  const ny = ((e.clientY - rect.top) / rect.height) * 100;
  const hasText = mode === 'embroidery' ? (emb.text || '').trim() : (s.asciiText || '').trim();
  const tx = mode === 'embroidery' ? emb.textX : s.asciiTextX;
  const ty = mode === 'embroidery' ? emb.textY : s.asciiTextY;
  if (hasText && Math.hypot(nx - tx, ny - ty) < 18) {
    draggingMode = 'text';
    out.setPointerCapture(e.pointerId);
    return;
  }
  if (zoom > 1.02) {
    draggingMode = 'pan';
    stage.classList.add('panning');
    dragStart = { x: e.clientX, y: e.clientY, panX, panY };
    out.setPointerCapture(e.pointerId);
  }
});

addEventListener('pointermove', (e) => {
  if (activeTool === 'brush' || activeTool === 'eraser') {
    const rect = out.getBoundingClientRect();
    const inside = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
    brushCursor.style.display = inside ? 'block' : 'none';
    const pxDiam = Math.max(10, brushSize * 2 * (rect.width / (paintGridW || 200)));
    brushCursor.style.width = pxDiam + 'px';
    brushCursor.style.height = pxDiam + 'px';
    brushCursor.style.left = e.clientX + 'px';
    brushCursor.style.top = e.clientY + 'px';
  }
  if (!draggingMode) return;
  if (draggingMode === 'line') {
    lineEndNorm = clientToDesignNorm(e.clientX, e.clientY, lineStartNorm, e.shiftKey);
    drawLineOverlay();
  } else if (draggingMode === 'paint') {
    paintAt(e.clientX, e.clientY);
  } else if (draggingMode === 'pan') {
    panX = dragStart.panX + (e.clientX - dragStart.x);
    panY = dragStart.panY + (e.clientY - dragStart.y);
    applyViewportTransform();
  } else if (draggingMode === 'text') {
    const rect = out.getBoundingClientRect();
    const nx = Math.max(10, Math.min(90, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const ny = Math.max(10, Math.min(92, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    if (mode === 'embroidery') { emb.textX = nx; emb.textY = ny; }
    else { s.asciiTextX = nx; s.asciiTextY = ny; }
    sync(); render();
  }
});

addEventListener('pointerup', () => {
  if (draggingMode === 'line' && lineStartNorm && lineEndNorm && lastEmbPlan) {
    const len = Math.hypot(lineEndNorm.x - lineStartNorm.x, lineEndNorm.y - lineStartNorm.y);
    if (len > 0.01) {
      const hexCol = (lastEmbPlan.threads[activePaintThread] && lastEmbPlan.threads[activePaintThread].hex) || '#111111';
      emb.drawnLines = [...(emb.drawnLines || []), {
        x1: lineStartNorm.x, y1: lineStartNorm.y,
        x2: lineEndNorm.x, y2: lineEndNorm.y,
        widthMm: Number(emb.lineWidthMm) || 1.8,
        slotIdx: activePaintThread,
        hex: hexCol,
      }];
      commit();
      renderNow();
    }
    lineStartNorm = null;
    lineEndNorm = null;
    drawLineOverlay();
  }
  if (draggingMode === 'text') commit();
  if (draggingMode === 'pan') stage.classList.remove('panning');
  draggingMode = null;
});

stage.addEventListener('wheel', (e) => {
  if (e.ctrlKey || e.metaKey) {
    e.preventDefault();
    setZoom(zoom + (e.deltaY < 0 ? 0.15 : -0.15));
  }
}, { passive: false });

// ==================== STITCH SIMULATOR ====================
function toggleSim(force) {
  simOpen = typeof force === 'boolean' ? force : !simOpen;
  stage.classList.toggle('sim-open', simOpen);
  $('#simToggleBtn').classList.toggle('on', simOpen);
  if (simOpen) {
    simProgress = 0;
    simPlaying = true;
    simLastTs = performance.now();
    $('#simPlayBtn').textContent = 'Pause';
  } else {
    simPlaying = false;
  }
  renderNow();
}

// ==================== VIDEO AUDIO & RECORDING ====================
function ensureAudioGraph() {
  if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {}); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  try {
    audioCtx = new AC();
    mediaSrcNode = audioCtx.createMediaElementSource(vid);
    audioDest = audioCtx.createMediaStreamDestination();
    speakerGain = audioCtx.createGain();
    speakerGain.gain.value = isMuted ? 0 : 1;
    mediaSrcNode.connect(speakerGain);
    speakerGain.connect(audioCtx.destination);
    mediaSrcNode.connect(audioDest);
    vid.muted = false;
    return true;
  } catch { return false; }
}

function pickRecorderMime() {
  if (typeof MediaRecorder === 'undefined') return '';
  return ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m)) || '';
}

function updateRecUI(active, pctText) {
  const btn = $('#recBtn');
  btn.classList.toggle('rec-on', active);
  btn.classList.toggle('primary', !active);
  btn.textContent = active ? `Stop · ${pctText}` : 'Record';
  $('#recOverlay').classList.toggle('show', active);
  $('#recText').textContent = `Recording… ${pctText}`;
}

function drawRecFrame() {
  if (!source || !recWorkCanvas) return;
  try {
    const r = draw(recWorkCanvas, s, source.el, Number(s.exportSize) || 16);
    if (!r) return;
    if (!recCanvas) {
      recCanvas = document.createElement('canvas');
      recCanvas.width = Math.max(2, recWorkCanvas.width & ~1);
      recCanvas.height = Math.max(2, recWorkCanvas.height & ~1);
    }
    recCanvas.getContext('2d').drawImage(recWorkCanvas, 0, 0, recCanvas.width, recCanvas.height);
  } catch (err) { handleRenderError(err); }
}

function finishRecording(cancelled) {
  clearInterval(recTimer); recTimer = null;
  const chunks = recChunks; recChunks = [];
  const mime = recMime || (chunks[0] && chunks[0].type) || 'video/webm';
  const ext = mime.includes('mp4') ? 'mp4' : 'webm';
  if (source && source.kind === 'video') vid.loop = userLoop;
  updateRecUI(false, '0%');
  recorder = null; recStream = null;
  if (!cancelled && chunks.length) {
    const blob = new Blob(chunks, { type: mime });
    if (blob.size > 0) {
      downloadBlob(blob, `ascii-studio.${ext}`);
      toast(`Saved ascii-studio.${ext} (${fmtBytes(blob.size)})`, 3000);
    }
  }
  render();
}

function stopRecording(cancelled = false) {
  if (!recorder) return;
  recStopRequested = cancelled;
  if (recorder.state !== 'inactive') { try { recorder.stop(); } catch { finishRecording(cancelled); } }
  else finishRecording(cancelled);
}

async function startRecording() {
  if (mode !== 'ascii' || !source || (source.kind !== 'video' && source.kind !== 'camera')) {
    return toast('Load a video or start the camera in ASCII mode to record.');
  }
  if (recorder && recorder.state === 'recording') return stopRecording(false);
  const mime = pickRecorderMime();
  if (!mime) return toast('Video recording is not supported in this browser.');
  recWorkCanvas = document.createElement('canvas'); recCanvas = null; recChunks = []; recMime = mime; recStopRequested = false;
  if (source.kind === 'video') {
    vid.pause(); vid.loop = false;
    if (vid.currentTime > 0.01) {
      await new Promise((res) => { vid.addEventListener('seeked', res, { once: true }); vid.currentTime = 0; setTimeout(res, 800); });
    }
  }
  drawRecFrame();
  if (!recCanvas) { if (source.kind === 'video') vid.loop = userLoop; return toast('Could not capture first frame.'); }
  const stream = recCanvas.captureStream(30);
  if (source.kind === 'video' && s.includeAudio && ensureAudioGraph() && audioDest) {
    audioDest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
  }
  recStream = stream;
  try { recorder = new MediaRecorder(stream, { mimeType: mime }); }
  catch { recorder = new MediaRecorder(stream); recMime = recorder.mimeType || mime; }
  recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) recChunks.push(e.data); };
  recorder.onstop = () => finishRecording(recStopRequested);
  recStartTime = performance.now();
  recorder.start(250);
  updateRecUI(true, '0%');
  if (source.kind === 'video') {
    vid.addEventListener('ended', () => stopRecording(false), { once: true });
    vid.play().catch(() => {});
  }
  recTimer = setInterval(() => {
    if (!recorder || recorder.state !== 'recording') return;
    if (source.kind === 'video') {
      const dur = isFinite(vid.duration) && vid.duration > 0 ? vid.duration : 1;
      updateRecUI(true, Math.min(100, Math.round((vid.currentTime / dur) * 100)) + '%');
    } else {
      const elapsed = (performance.now() - recStartTime) / 1000;
      updateRecUI(true, `${Math.floor(elapsed)}s`);
      if (elapsed >= 60) stopRecording(false);
    }
  }, 150);
}

// ==================== EXPORTS ====================
function downloadBlob(blob, filename) {
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function exportAsciiPng() {
  if (!source || !source.el) return;
  try {
    const c = exportAsciiSizedCanvas(s, source.el);
    if (!c) return;
    const sz = fmtSizeLabel(s.widthMm, s.heightMm, s.sizeUnit, s.dpi);
    c.toBlob((b) => { if (b) { downloadBlob(b, 'ascii-studio.png'); toast(`Saved ${c.width}×${c.height} PNG (${sz})`); } }, 'image/png');
  } catch (err) { handleRenderError(err); }
}

function exportEmbPng() {
  if (!lastEmbPlan) return toast('No design to export.');
  const size = Number($('#embPngSize').value) || 1600;
  const c = document.createElement('canvas');
  drawEmbroidery(c, lastEmbPlan, emb, size);
  c.toBlob((b) => { if (b) { downloadBlob(b, 'embroidery-studio.png'); toast(`Saved ${c.width}×${c.height} embroidery PNG`); } }, 'image/png');
}

function exportTxtFile() {
  if (!lastFrame) return;
  const lines = [];
  for (let y = 0; y < lastFrame.rows; y++) lines.push(lastFrame.chars.slice(y * lastFrame.cols, (y + 1) * lastFrame.cols).join(''));
  downloadBlob(new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }), 'ascii-studio.txt');
  toast('Saved ascii-studio.txt');
}

async function copyText() {
  if (!lastFrame) return;
  const lines = [];
  for (let y = 0; y < lastFrame.rows; y++) lines.push(lastFrame.chars.slice(y * lastFrame.cols, (y + 1) * lastFrame.cols).join(''));
  try { await navigator.clipboard.writeText(lines.join('\n')); toast('ASCII text copied'); }
  catch { toast('Clipboard blocked — download .TXT instead.'); }
}

function exportSpecSheet() {
  if (!lastEmbPlan) return;
  const prevCanvas = document.createElement('canvas');
  drawEmbroidery(prevCanvas, lastEmbPlan, emb, 600);
  const html = buildThreadSpecHTML(lastEmbPlan, emb, prevCanvas.toDataURL('image/png'));
  downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), 'embroidery-spec-sheet.html');
  toast('Saved embroidery-spec-sheet.html (open & Print/PDF)');
}

// ==================== SAVED PROJECTS ====================
function loadProjects() {
  try { return JSON.parse(localStorage.getItem('studio-projects') || '[]'); }
  catch { return []; }
}

function renderProjectsGrid() {
  const grid = $('#projGrid');
  const items = loadProjects();
  if (!items.length) {
    grid.innerHTML = '<p class="helper-note" style="grid-column:1/-1">No saved projects yet. Name your design above and click <b>Save current</b>.</p>';
    return;
  }
  grid.innerHTML = '';
  items.forEach((p) => {
    const card = document.createElement('div');
    card.className = 'proj-card';
    const img = document.createElement('img');
    img.src = p.thumb || '';
    const meta = document.createElement('div');
    meta.className = 'proj-meta';
    meta.innerHTML = `<b>${(p.name || 'Untitled').replace(/</g, '&lt;')}</b><small>${p.mode.toUpperCase()} · ${p.date}</small>`;
    const btns = document.createElement('div');
    btns.className = 'proj-btns';
    const loadBtn = document.createElement('button');
    loadBtn.className = 'btn small primary';
    loadBtn.textContent = 'Load';
    loadBtn.onclick = () => {
      s = { ...DEF, ...p.s };
      emb = { ...EMB_DEF, ...p.emb };
      setMode(p.mode);
      commit(); sync(); renderNow();
      closeModal('projectsModal');
      toast(`Loaded "${p.name}"`);
    };
    const delBtn = document.createElement('button');
    delBtn.className = 'btn small';
    delBtn.textContent = 'Delete';
    delBtn.onclick = () => {
      const next = loadProjects().filter((it) => it.id !== p.id);
      try { localStorage.setItem('studio-projects', JSON.stringify(next)); } catch {}
      renderProjectsGrid();
    };
    btns.append(loadBtn, delBtn);
    card.append(img, meta, btns);
    grid.append(card);
  });
}

function saveCurrentProject() {
  const name = ($('#projNameIn').value || '').trim() || (mode === 'embroidery' ? 'Embroidery Design' : 'ASCII Art');
  let thumb = '';
  try {
    const tc = document.createElement('canvas');
    tc.width = 240; tc.height = 160;
    const tctx = tc.getContext('2d');
    tctx.fillStyle = '#141519'; tctx.fillRect(0, 0, 240, 160);
    const k = Math.min(240 / (out.width || 1), 160 / (out.height || 1));
    const dw = out.width * k, dh = out.height * k;
    tctx.drawImage(out, (240 - dw) / 2, (160 - dh) / 2, dw, dh);
    thumb = tc.toDataURL('image/jpeg', 0.65);
  } catch {}
  const list = loadProjects();
  list.unshift({
    id: String(Date.now()),
    name,
    mode,
    date: new Date().toLocaleDateString(),
    thumb,
    s: JSON.parse(JSON.stringify(s)),
    emb: JSON.parse(JSON.stringify(emb)),
  });
  try {
    localStorage.setItem('studio-projects', JSON.stringify(list.slice(0, 16)));
    $('#projNameIn').value = '';
    renderProjectsGrid();
    toast(`Saved "${name}"`);
  } catch {
    toast('Storage full — delete an older project first.');
  }
}

// ==================== SURPRISE ME & RESET ====================
function surpriseMe() {
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  if (mode === 'embroidery') {
    emb = {
      ...emb,
      style: pick(['patch', 'tatami', 'satin', 'cross', 'chain', 'running']),
      fabric: pick(['cotton', 'linen', 'denim', 'twill', 'canvas', 'felt']),
      palettePreset: pick(Object.keys(EMB_PALETTE_PRESETS)),
      angle: Math.floor(Math.random() * 36) * 5,
      density: 6 + Math.floor(Math.random() * 4),
      sheen: 65 + Math.floor(Math.random() * 30),
      threadOverrides: {},
    };
    activeEmbLook = '';
    $$('.look').forEach((b) => b.classList.remove('on'));
    commit(); sync(); renderNow();
    return;
  }
  const randHex = (sat, lit) => {
    const h = Math.floor(Math.random() * 360);
    const c = document.createElement('canvas'); c.width = c.height = 1;
    const x = c.getContext('2d'); x.fillStyle = `hsl(${h} ${sat}% ${lit}%)`; x.fillRect(0, 0, 1, 1);
    const d = x.getImageData(0, 0, 1, 1).data;
    return embRgbToHex(d[0], d[1], d[2]);
  };
  s = {
    ...s,
    charset: pick(Object.keys(CHARSETS)),
    color: pick(['mono', 'original', 'duotone', 'tritone', 'spectrum', 'thermal']),
    dither: pick(['none', 'floyd', 'bayer', 'atkinson']),
    edges: Math.random() < 0.45,
    duoA: randHex(85, 22), triMid: randHex(90, 52), duoB: randHex(95, 78),
    contrast: Math.floor(Math.random() * 61) - 10,
    cutoff: Math.floor(Math.random() * 21),
    chroma: Math.random() < 0.35 ? 2 : 0,
  };
  activeLook = '';
  $$('.look').forEach((b) => b.classList.remove('on'));
  commit(); sync(); render();
}

function resetAll() {
  if (mode === 'embroidery') {
    emb = { ...EMB_DEF, threadOverrides: {}, threadDisabled: {} };
    paintMask = null; activeEmbLook = 'Cat Patch';
  } else {
    s = { ...DEF }; activeLook = 'Darkroom';
  }
  commit(); sync(); buildThumbs(); renderNow();
}

// ==================== MODALS ====================
function openModal(id) {
  const m = $('#' + id);
  if (m) m.classList.add('show');
  if (id === 'projectsModal') renderProjectsGrid();
}
function closeModal(id) {
  const m = $('#' + id);
  if (m) m.classList.remove('show');
  if (id === 'help') { try { localStorage.setItem('ascii-help-seen', '1'); } catch {} }
}

// ==================== ANIMATION LOOP ====================
function tick(now) {
  if (mode === 'ascii') {
    if (recorder && recorder.state === 'recording') drawRecFrame();
    else if (source && (source.kind === 'video' || source.kind === 'camera') && !vid.paused && vid.readyState >= 2) {
      renderAsciiNow();
      if (source.kind === 'video') {
        updateTransportTime();
        if (thumbsNeedsFrame && vid.currentTime >= 0.4) { thumbsNeedsFrame = false; buildThumbs(); }
      }
    }
  } else if (simOpen && simPlaying && lastEmbPlan) {
    const dt = Math.min(0.1, (now - simLastTs) / 1000);
    simLastTs = now;
    const speed = Number($('#simSpeed').value) || 5;
    simProgress += dt * 0.04 * speed;
    if (simProgress >= 1) { simProgress = 1; simPlaying = false; $('#simPlayBtn').textContent = 'Play'; }
    const drawn = drawStitchSimulation(out, lastEmbPlan, emb, 780, simProgress);
    $('#simCount').textContent = `${drawn.toLocaleString()} / ${lastEmbPlan.totalStitches.toLocaleString()} stitches`;
    $('#simScrub').value = String(simProgress);
  }
  requestAnimationFrame(tick);
}

// ==================== WIRE ALL EVENTS ====================
$$('[data-k]').forEach((el) => {
  const k = el.dataset.k;
  const onChange = () => {
    if (BOOL_KEYS.has(k)) s[k] = el.checked;
    else if (NUM_KEYS.has(k)) s[k] = Number(el.value);
    else s[k] = el.value;
    sync(); render();
    if (el.type === 'checkbox' || el.type === 'text' || el.tagName === 'SELECT') commit();
  };
  el.addEventListener('input', onChange);
  el.addEventListener('change', commit);
});

$$('[data-seg]').forEach((g) => g.addEventListener('click', (e) => {
  const c = e.target.closest('.chip'); if (!c) return;
  s[g.dataset.seg] = c.dataset.v; commit(); sync(); render();
}));

$$('[data-ek]').forEach((el) => {
  const k = el.dataset.ek;
  const onChange = () => {
    if (EMB_BOOL_KEYS.has(k)) emb[k] = el.checked;
    else if (EMB_NUM_KEYS.has(k)) emb[k] = Number(el.value);
    else emb[k] = el.value;
    if (k === 'palettePreset' || k === 'colorCount') emb.threadOverrides = {};
    if (k === 'typoStyle') {
      const st = EMB_TYPO_STYLES[emb.typoStyle];
      if (st && st.archDefault && emb.textArc === 0) emb.textArc = st.archDefault;
    }
    sync(); render();
    if (el.type === 'checkbox' || el.tagName === 'SELECT') commit();
  };
  el.addEventListener('input', onChange);
  el.addEventListener('change', commit);
});

$$('[data-eseg]').forEach((g) => g.addEventListener('click', (e) => {
  const c = e.target.closest('.chip, .style-card'); if (!c) return;
  emb[g.dataset.eseg] = c.dataset.v;
  if (g.dataset.eseg === 'style' && c.dataset.v === 'patch') emb.satinBorder = true;
  commit(); sync(); renderNow();
}));

// Unit segmented toggles & Width/Height inputs (mm, cm, in, px)
$$('#asciiUnitSeg button').forEach((b) => {
  b.onclick = () => { s.sizeUnit = b.dataset.unit; commit(); sync(); renderAsciiNow(); };
});
$$('#embUnitSeg button').forEach((b) => {
  b.onclick = () => { emb.sizeUnit = b.dataset.unit; commit(); sync(); renderEmbroideryNow(); };
});

function handleSizeInput(isEmb, axis, rawVal) {
  const val = parseFloat(rawVal);
  if (!isFinite(val) || val <= 0) return;
  const target = isEmb ? emb : s;
  const unit = target.sizeUnit || (isEmb ? 'mm' : 'in');
  const dpi = s.dpi || 300;
  const maxMm = isEmb ? 500 : 1500;
  const mm = Math.max(10, Math.min(maxMm, unitToMm(val, unit, dpi)));
  const asp = isEmb ? currentPhotoAspect() : currentAsciiAspect();
  if (axis === 'w') {
    target.widthMm = mm;
    if (target.lockRatio) target.heightMm = Math.max(10, Math.min(maxMm, mm / asp));
  } else {
    target.heightMm = mm;
    if (target.lockRatio) target.widthMm = Math.max(10, Math.min(maxMm, mm * asp));
  }
  commit();
  syncSizeInputs();
  render();
}

$('#asciiWIn').addEventListener('input', (e) => handleSizeInput(false, 'w', e.target.value));
$('#asciiHIn').addEventListener('input', (e) => handleSizeInput(false, 'h', e.target.value));
$('#embWIn').addEventListener('input', (e) => handleSizeInput(true, 'w', e.target.value));
$('#embHIn').addEventListener('input', (e) => handleSizeInput(true, 'h', e.target.value));

$$('#asciiSizePresets .chip').forEach((b) => {
  b.onclick = () => {
    s.widthMm = Number(b.dataset.w);
    s.heightMm = Number(b.dataset.h);
    if (b.dataset.u) s.sizeUnit = b.dataset.u;
    s.lockRatio = false;
    commit(); sync(); renderAsciiNow();
  };
});
$$('#embSizePresets .chip').forEach((b) => {
  b.onclick = () => {
    emb.widthMm = Number(b.dataset.w);
    emb.heightMm = Number(b.dataset.h);
    emb.lockRatio = false;
    commit(); sync(); renderEmbroideryNow();
  };
});

// Sewing order quick buttons
$('#orderAutoBtn').onclick = () => {
  emb.threadOrder = [];
  commit(); renderNow();
  toast('Sewing order reset: largest base → details on top');
};
$('#orderRevBtn').onclick = () => {
  if (!lastEmbPlan) return;
  emb.threadOrder = [...lastEmbPlan.threadOrder].reverse();
  commit(); renderNow();
  toast('Sewing order reversed');
};

// Shape straight vs curve quick mode buttons
$$('#shapeModeBtns button').forEach((b) => {
  b.onclick = () => {
    const modeName = b.dataset.shape;
    if (modeName === 'crisp') { emb.edgeStraighten = 65; emb.edgeSmooth = 2; }
    else if (modeName === 'curved') { emb.edgeStraighten = 0; emb.edgeSmooth = 9; }
    else { emb.edgeStraighten = 0; emb.edgeSmooth = 5; }
    commit(); sync(); renderNow();
  };
});

// Straight line tool controls
$('#activateLineToolBtn').onclick = () => setTool(activeTool === 'line' ? 'select' : 'line');
$('#undoLineBtn').onclick = () => {
  if (!emb.drawnLines || !emb.drawnLines.length) return;
  emb.drawnLines = emb.drawnLines.slice(0, -1);
  commit(); renderNow();
};
$('#clearLinesBtn').onclick = () => {
  emb.drawnLines = [];
  commit(); renderNow();
  toast('Drawn lines cleared');
};

// Double-click any range slider to reset it to its default value
$$('input[type="range"][data-k]').forEach((el) => {
  el.title = el.title || 'Double-click to reset';
  el.addEventListener('dblclick', () => {
    const k = el.dataset.k;
    if (k in DEF) { s[k] = DEF[k]; commit(); sync(); render(); }
  });
});
$$('input[type="range"][data-ek]').forEach((el) => {
  el.title = el.title || 'Double-click to reset';
  el.addEventListener('dblclick', () => {
    const k = el.dataset.ek;
    if (k in EMB_DEF) { emb[k] = EMB_DEF[k]; commit(); sync(); renderNow(); }
  });
});

$('#anglePresets').addEventListener('click', (e) => {
  const c = e.target.closest('.chip'); if (!c) return;
  emb.angle = Number(c.dataset.angle);
  emb.straightLines = true;
  commit(); sync(); renderNow();
});

$('#brushSizeIn').addEventListener('input', (e) => {
  brushSize = Number(e.target.value);
  $('#brushSizeOut').textContent = String(brushSize);
});

// Tabs & Tool Rail
$$('#asciiTabs button').forEach((b) => (b.onclick = () => switchTab('ascii', b.dataset.atab)));
$$('#embTabs button').forEach((b) => (b.onclick = () => switchTab('emb', b.dataset.etab)));
$$('.rail button[data-tool]').forEach((b) => (b.onclick = () => setTool(b.dataset.tool)));
$('#clearPaintBtn').onclick = () => { paintMask = null; renderNow(); toast('Brush edits cleared'); };
$('#simToggleBtn').onclick = () => toggleSim();

// Stitch simulator controls
$('#simPlayBtn').onclick = () => {
  if (simProgress >= 1) simProgress = 0;
  simPlaying = !simPlaying;
  simLastTs = performance.now();
  $('#simPlayBtn').textContent = simPlaying ? 'Pause' : 'Play';
};
$('#simScrub').addEventListener('input', (e) => {
  simProgress = Number(e.target.value);
  if (lastEmbPlan) {
    const drawn = drawStitchSimulation(out, lastEmbPlan, emb, 780, simProgress);
    $('#simCount').textContent = `${drawn.toLocaleString()} / ${lastEmbPlan.totalStitches.toLocaleString()} stitches`;
  }
});
$('#simCloseBtn').onclick = () => toggleSim(false);

// Pre-stitch photo adjustments
$('#adjRotBtn').onclick = () => { emb.adjRotate = (emb.adjRotate + 90) % 360; paintMask = null; commit(); renderNow(); };
$('#adjResetBtn').onclick = () => {
  emb.adjBright = 0; emb.adjContrast = 0; emb.adjSat = 100; emb.adjMirror = false; emb.adjRotate = 0;
  paintMask = null; commit(); sync(); renderNow();
};

// Top bar controls
$('#modeAscii').onclick = () => setMode('ascii');
$('#modeEmb').onclick = () => setMode('embroidery');
$('#undo').onclick = undo;
$('#redo').onclick = redo;
$('#zoomOut').onclick = () => setZoom(zoom - 0.25);
$('#zoomIn').onclick = () => setZoom(zoom + 0.25);
$('#zoomFit').onclick = () => setZoom(1);
$('#cmp').onclick = () => { frame.classList.toggle('compare'); $('#cmp').classList.toggle('on'); };
$('#file').onchange = (e) => { handleFile(e.target.files[0]); e.target.value = ''; };
$('#themeSel').onchange = (e) => applyTheme(e.target.value);
$('#projectsBtn').onclick = () => openModal('projectsModal');
$('#exportModalBtn').onclick = () => openModal('exportModal');
$('#helpBtn').onclick = () => openModal('help');
$('#surpriseBtn').onclick = surpriseMe;
$('#resetBtn').onclick = resetAll;
$('#projSaveBtn').onclick = saveCurrentProject;

// Samples dropdown
$('#samplesBtn').onclick = (e) => { e.stopPropagation(); $('#samplesDrop').classList.toggle('open'); };
document.addEventListener('click', (e) => {
  if (!$('#samplesDrop').contains(e.target)) $('#samplesDrop').classList.remove('open');
});
$$('#samplesDrop [data-sample]').forEach((b) => {
  b.onclick = () => {
    $('#samplesDrop').classList.remove('open');
    const key = b.dataset.sample;
    if (key === 'camera') return startCamera();
    if (key === 'video') return loadVideoSrc(SAMPLES.video.url, SAMPLES.video.name);
    const sp = SAMPLES[key];
    if (sp) loadImageUrl(sp.url, sp.name, sp.embLook || null);
  };
});

// Close buttons & backdrop click for modals
$$('[data-close]').forEach((b) => (b.onclick = () => closeModal(b.dataset.close)));
$$('.modal').forEach((m) => m.addEventListener('click', (e) => { if (e.target === m) closeModal(m.id); }));

// Export Studio modal buttons
$('#expAsciiPng').onclick = () => { exportAsciiPng(); closeModal('exportModal'); };
$('#expAsciiSvg').onclick = () => {
  if (!lastFrame) return;
  downloadBlob(new Blob([exportAsciiSVG(lastFrame, s, Number(s.exportSize) || 16)], { type: 'image/svg+xml' }), 'ascii-studio.svg');
  toast('Saved ascii-studio.svg'); closeModal('exportModal');
};
$('#expAsciiHtml').onclick = () => {
  if (!lastFrame) return;
  downloadBlob(new Blob([exportAsciiHTML(lastFrame, s)], { type: 'text/html;charset=utf-8' }), 'ascii-studio.html');
  toast('Saved ascii-studio.html'); closeModal('exportModal');
};
$('#expAsciiTxt').onclick = () => { exportTxtFile(); closeModal('exportModal'); };
$('#expAsciiCopy').onclick = () => { copyText(); closeModal('exportModal'); };
$('#expAsciiRec').onclick = () => { closeModal('exportModal'); startRecording(); };

$('#expDst').onclick = () => {
  if (!lastEmbPlan) return;
  const bytes = encodeDST(lastEmbPlan, (photoSource && photoSource.name) || 'EMBROIDERY');
  downloadBlob(new Blob([bytes], { type: 'application/octet-stream' }), 'embroidery-studio.dst');
  toast(`Saved .DST (${lastEmbPlan.totalStitches.toLocaleString()} stitches · ${fmtBytes(bytes.length)})`, 3000);
};
$('#expPes').onclick = () => {
  if (!lastEmbPlan) return;
  const bytes = encodePES(lastEmbPlan, (photoSource && photoSource.name) || 'EMBROIDERY');
  downloadBlob(new Blob([bytes], { type: 'application/octet-stream' }), 'embroidery-studio.pes');
  toast(`Saved .PES (${lastEmbPlan.totalStitches.toLocaleString()} stitches · ${fmtBytes(bytes.length)})`, 3000);
};
$('#expJef').onclick = () => {
  if (!lastEmbPlan) return;
  const bytes = encodeJEF(lastEmbPlan);
  downloadBlob(new Blob([bytes], { type: 'application/octet-stream' }), 'embroidery-studio.jef');
  toast(`Saved .JEF (${lastEmbPlan.totalStitches.toLocaleString()} stitches · ${fmtBytes(bytes.length)})`, 3000);
};
$('#expExp').onclick = () => {
  if (!lastEmbPlan) return;
  const bytes = encodeEXP(lastEmbPlan);
  downloadBlob(new Blob([bytes], { type: 'application/octet-stream' }), 'embroidery-studio.exp');
  toast(`Saved .EXP (${lastEmbPlan.totalStitches.toLocaleString()} stitches · ${fmtBytes(bytes.length)})`, 3000);
};
$('#expEmbPng').onclick = () => { exportEmbPng(); closeModal('exportModal'); };
$('#expSvg').onclick = () => {
  if (!lastEmbPlan) return;
  downloadBlob(new Blob([encodeEmbroiderySVG(lastEmbPlan, emb)], { type: 'image/svg+xml' }), 'embroidery-studio.svg');
  toast('Saved embroidery-studio.svg');
};
$('#expSpec').onclick = () => { exportSpecSheet(); };

// Compare slider
const syncSplit = () => {
  const v = $('#splitR').value;
  origEl.style.clipPath = `inset(0 ${100 - v}% 0 0)`;
  vid.style.clipPath = `inset(0 ${100 - v}% 0 0)`;
  $('#splitL').style.left = v + '%';
};
$('#splitR').addEventListener('input', syncSplit);
syncSplit();

// Video transport
$('#playBtn').onclick = () => { if (source && source.kind === 'video') { vid.paused ? vid.play().catch(() => {}) : vid.pause(); } };
vid.addEventListener('play', () => ($('#playBtn').textContent = 'Pause'));
vid.addEventListener('pause', () => ($('#playBtn').textContent = 'Play'));
$('#scrub').addEventListener('input', (e) => { if (source && source.kind === 'video') { const t = Number(e.target.value); vid.currentTime = t; updateTransportTime(t); } });
vid.addEventListener('seeked', () => { if (source && source.kind === 'video') { updateTransportTime(); if (vid.paused) renderAsciiNow(); } });
$('#speedSel').onchange = (e) => { vid.playbackRate = Number(e.target.value) || 1; };
$('#loopBtn').onclick = () => { userLoop = !userLoop; vid.loop = userLoop; $('#loopBtn').classList.toggle('on', userLoop); };
$('#muteBtn').onclick = () => {
  isMuted = !isMuted;
  if (!audioCtx && !isMuted) ensureAudioGraph();
  if (speakerGain) speakerGain.gain.value = isMuted ? 0 : 1; else vid.muted = isMuted;
  $('#muteBtn').textContent = isMuted ? 'Muted' : 'Sound';
  $('#muteBtn').classList.toggle('on', !isMuted);
};
$('#recBtn').onclick = () => (recorder && recorder.state === 'recording' ? stopRecording(false) : startRecording());

// Drag & Drop + Paste
app.addEventListener('dragover', (e) => { e.preventDefault(); stage.classList.add('dragging'); });
app.addEventListener('dragleave', (e) => { if (e.target === stage || !app.contains(e.relatedTarget)) stage.classList.remove('dragging'); });
app.addEventListener('drop', (e) => { e.preventDefault(); stage.classList.remove('dragging'); handleFile(e.dataTransfer.files[0]); });
addEventListener('paste', (e) => {
  const it = e.clipboardData ? [...e.clipboardData.items].find((i) => i.type.startsWith('image/') || i.type.startsWith('video/')) : null;
  if (it) handleFile(it.getAsFile());
});

// Shortcuts
addEventListener('keydown', (e) => {
  const tag = e.target && e.target.tagName;
  const inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  const k = e.key.toLowerCase();
  if (k === 'escape') { $$('.modal.show').forEach((m) => closeModal(m.id)); return; }
  if ((e.metaKey || e.ctrlKey) && k === 'z') {
    if (tag === 'TEXTAREA' || (tag === 'INPUT' && e.target.type === 'text')) return;
    e.preventDefault(); e.shiftKey ? redo() : undo(); return;
  }
  if (inField) return;
  if (e.code === 'Space') { e.preventDefault(); if (mode === 'ascii' && source && source.kind === 'video') { vid.paused ? vid.play().catch(() => {}) : vid.pause(); } else if (mode === 'embroidery' && simOpen) { $('#simPlayBtn').click(); } }
  else if (k === 'v') setTool('select');
  else if (k === 'b' && mode === 'embroidery') setTool('brush');
  else if (k === 'l' && mode === 'embroidery') setTool('line');
  else if (k === 'x' && mode === 'embroidery') setTool('eraser');
  else if (k === 'i') setTool('eyedropper');
  else if (k === 'p' && mode === 'embroidery') toggleSim();
  else if (k === 'c') $('#cmp').click();
  else if (k === 'e') openModal('exportModal');
  else if (k === 'r' && mode === 'ascii' && source && (source.kind === 'video' || source.kind === 'camera')) startRecording();
  else if (e.key === '?') openModal('help');
});

addEventListener('resize', fit);

// Boot
$('#file').accept = ALL_MEDIA_ACCEPT;
applyTheme(loadSavedTheme());
sync();
loadImageUrl(SAMPLES.cat.url, SAMPLES.cat.name);
try { if (!localStorage.getItem('ascii-help-seen')) openModal('help'); } catch {}
requestAnimationFrame(tick);
