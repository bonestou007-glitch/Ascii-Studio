const $ = (q) => document.querySelector(q);
const $$ = (q) => [...document.querySelectorAll(q)];

const app = $('#app');
const out = $('#out');
const stage = $('#stage');
const frame = $('#frame');
const origEl = $('#orig');
const vid = $('#vid');

const MAX_IMAGE_BYTES = 40 * 1024 * 1024;
const MAX_VIDEO_BYTES = 500 * 1024 * 1024;
const TAINTED_MSG = 'Open through the local server or GitHub Pages to use the sample (see README).';
const CAM_ERR_MSG = 'Camera needs permission and https (works on GitHub Pages or localhost).';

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
  duoB: '#ffaf7b',
  transparent: false,
  glow: 0,
  glitch: 0,
  vignette: 0,
  scan: false,
  mirror: false,
  exportSize: 16,
  includeAudio: true,
};

const BASE = {
  charset: 'classic',
  edges: false,
  edgeOnly: false,
  dither: 'none',
  glow: 0,
  invert: false,
  scan: false,
  color: 'mono',
  cutoff: 0,
  sat: 100,
  gain: 100,
  sharpen: 0,
  glitch: 0,
  vignette: 0,
};

const LOOKS = [
  { name: 'Bloom', s: { charset: 'dense', color: 'original', bg: '#000000', cutoff: 12, sat: 150, gain: 130, contrast: 20 } },
  { name: 'Darkroom', s: { ink: '#e8e0cf', bg: '#141513' } },
  { name: 'Matrix', s: { charset: 'binary', ink: '#39ff6a', bg: '#020702', glow: 7, scan: true } },
  { name: 'VHS', s: { color: 'original', glitch: 35, scan: true, sat: 160, bg: '#08060a' } },
  { name: 'Newsprint', s: { ink: '#16150f', bg: '#efe9dc', invert: true, dither: 'bayer' } },
  { name: 'Blueprint', s: { charset: 'dots', ink: '#e4f1ff', bg: '#123a7a', edges: true, edgeOnly: true, edgeT: 22 } },
  { name: 'Sunset', s: { charset: 'dense', color: 'duotone', duoA: '#3a1c71', duoB: '#ffaf7b', bg: '#0d0614', dither: 'floyd' } },
  { name: 'Pop Blocks', s: { charset: 'blocks', color: 'original', bg: '#0b0b0b' } },
  { name: 'Neon Edge', s: { color: 'spectrum', bg: '#05030a', edges: true, edgeT: 28, glow: 9 } },
  { name: 'Riso', s: { charset: 'dense', color: 'duotone', duoA: '#ff48b0', duoB: '#0078bf', bg: '#f4efe4', invert: true, dither: 'floyd' } },
];

const NUM_KEYS = new Set(['cols', 'spacing', 'bright', 'contrast', 'gamma', 'cutoff', 'sharpen', 'edgeT', 'sat', 'gain', 'glow', 'glitch', 'vignette', 'exportSize']);
const BOOL_KEYS = new Set(['bold', 'invert', 'edges', 'edgeOnly', 'transparent', 'scan', 'mirror', 'includeAudio']);

function loadSavedSettings() {
  try {
    const raw = localStorage.getItem('ascii-settings');
    if (!raw) return { ...DEF };
    const parsed = JSON.parse(raw);
    return { ...DEF, ...parsed };
  } catch {
    return { ...DEF };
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

let s = loadSavedSettings();
let hist = [];
let fut = [];
let last = JSON.stringify(s);
let activeLook = 'Darkroom';
let lastFrame = null;

let source = null; // { kind: 'image' | 'video' | 'camera', el, name }
let blobUrl = '';
let camStream = null;
let raf = 0;
let taintedNotified = false;
let thumbsNeedsFrame = false;

// Audio graph for video playback & recording
let audioCtx = null;
let mediaSrcNode = null;
let speakerGain = null;
let audioDest = null;
let isMuted = true;
let userLoop = true;

// Recording state
let recorder = null;
let recChunks = [];
let recStream = null;
let recWorkCanvas = null;
let recCanvas = null;
let recMime = '';
let recTimer = null;
let recStartTime = 0;
let recStopRequested = false;

function makeSampleImage() {
  const c = document.createElement('canvas');
  c.width = 960;
  c.height = 640;
  const x = c.getContext('2d');
  let g = x.createLinearGradient(0, 0, 960, 640);
  g.addColorStop(0, '#f6c27a');
  g.addColorStop(0.5, '#3d6a78');
  g.addColorStop(1, '#12172a');
  x.fillStyle = g;
  x.fillRect(0, 0, 960, 640);
  g = x.createRadialGradient(780, 150, 10, 780, 150, 130);
  g.addColorStop(0, '#fff6d8');
  g.addColorStop(1, 'rgba(255,230,170,0)');
  x.fillStyle = g;
  x.fillRect(600, 0, 360, 320);
  x.fillStyle = 'rgba(10,16,26,.55)';
  x.beginPath();
  x.arc(470, 330, 230, 0, 7);
  x.fill();
  g = x.createRadialGradient(430, 250, 20, 470, 290, 180);
  g.addColorStop(0, '#ffe0b0');
  g.addColorStop(1, '#b97a55');
  x.fillStyle = g;
  x.beginPath();
  x.ellipse(470, 290, 128, 164, 0, 0, 7);
  x.fill();
  x.fillStyle = '#2a2426';
  x.beginPath();
  x.ellipse(470, 222, 142, 88, 0, Math.PI, 7);
  x.fill();
  x.fillRect(326, 215, 18, 82);
  x.fillRect(596, 215, 18, 82);
  x.fillStyle = '#1f2228';
  x.beginPath();
  x.ellipse(424, 292, 12, 8, 0, 0, 7);
  x.ellipse(516, 292, 12, 8, 0, 0, 7);
  x.fill();
  x.strokeStyle = '#8c4f49';
  x.lineWidth = 6;
  x.beginPath();
  x.arc(470, 348, 36, 0.25, Math.PI - 0.25);
  x.stroke();
  g = x.createLinearGradient(0, 440, 0, 640);
  g.addColorStop(0, '#d9805f');
  g.addColorStop(1, '#6b2f2a');
  x.fillStyle = g;
  x.beginPath();
  x.moveTo(300, 640);
  x.quadraticCurveTo(320, 440, 470, 440);
  x.quadraticCurveTo(620, 440, 640, 640);
  x.fill();
  for (let i = 0; i < 8; i++) {
    x.fillStyle = `rgba(255,255,255,${0.04 + i * 0.012})`;
    x.fillRect(40 + i * 24, 500 - i * 30, 12, 140 + i * 30);
  }
  return c.toDataURL('image/png');
}

function toast(msg, ms = 2000) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), ms);
}

function fmtTime(sec) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const sPart = Math.floor(sec % 60);
  return `${m}:${String(sPart).padStart(2, '0')}`;
}

function fmtBytes(bytes) {
  if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  return Math.max(1, Math.round(bytes / 1024)) + ' KB';
}

function handleRenderError(err) {
  if (err && err.message === 'TAINTED') {
    if (!taintedNotified) {
      taintedNotified = true;
      toast(TAINTED_MSG, 4500);
    }
  } else if (err) {
    console.error(err);
    toast('Could not render this frame.');
  }
}

function fit() {
  if (!out.width || !out.height) return;
  const W = Math.max(120, stage.clientWidth - 48);
  const H = Math.max(100, stage.clientHeight - 102);
  const k = Math.min(W / out.width, H / out.height);
  out.style.width = Math.round(out.width * k) + 'px';
  out.style.height = Math.round(out.height * k) + 'px';
}

function renderNow() {
  if (!source || !source.el) return;
  const t = performance.now();
  try {
    const r = draw(out, s, source.el, 12);
    if (!r) return;
    lastFrame = r;
    fit();
    const ms = Math.round(performance.now() - t);
    $('#hud').textContent = `${r.cols} × ${r.rows} · ${(r.cols * r.rows).toLocaleString()} glyphs · ${ms} ms`;
  } catch (err) {
    handleRenderError(err);
  }
}

function render() {
  if (recorder && recorder.state === 'recording') return;
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(renderNow);
}

function buildThumbs() {
  $$('.look').forEach((b) => b.remove());
  if (!source || !source.el) return;
  LOOKS.forEach((l) => {
    const b = document.createElement('button');
    b.className = 'look' + (l.name === activeLook ? ' on' : '');
    b.type = 'button';
    const c = document.createElement('canvas');
    try {
      draw(c, { ...DEF, ...BASE, ...l.s, cols: 64, mirror: false }, source.el, 8);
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

function sync() {
  $$('[data-k]').forEach((el) => {
    const k = el.dataset.k;
    if (el.type === 'checkbox') el.checked = !!s[k];
    else el.value = s[k];
  });
  $$('[data-out]').forEach((oEl) => {
    const k = oEl.dataset.out;
    const v = s[k];
    if (k === 'gamma') oEl.textContent = (+v).toFixed(2);
    else if (k === 'spacing' || k === 'sat' || k === 'gain' || k === 'cutoff' || k === 'sharpen' || k === 'glitch' || k === 'vignette') {
      oEl.textContent = v + '%';
    } else {
      oEl.textContent = v;
    }
  });
  $$('[data-seg]').forEach((g) => {
    g.querySelectorAll('.chip').forEach((c) => {
      c.classList.toggle('on', s[g.dataset.seg] === c.dataset.v);
    });
  });
  $('#customIn').classList.toggle('hide', s.charset !== 'custom');
  $$('.duo').forEach((e) => e.classList.toggle('hide', s.color !== 'duotone'));
  $$('.orig-only').forEach((e) => e.classList.toggle('hide', s.color !== 'original'));
  $('#inkL').classList.toggle('hide', s.color !== 'mono');
  frame.classList.toggle('checker', !!s.transparent);
  $('#undo').disabled = hist.length === 0;
  $('#redo').disabled = fut.length === 0;
}

function commit() {
  const j = JSON.stringify(s);
  if (j !== last) {
    hist.push(last);
    if (hist.length > 60) hist.shift();
    fut = [];
    last = j;
  }
  try {
    localStorage.setItem('ascii-settings', j);
  } catch {
    // ignore storage quota errors
  }
  $('#undo').disabled = hist.length === 0;
  $('#redo').disabled = fut.length === 0;
}

function undo() {
  if (!hist.length) return;
  fut.push(JSON.stringify(s));
  s = JSON.parse(hist.pop());
  last = JSON.stringify(s);
  try {
    localStorage.setItem('ascii-settings', last);
  } catch {}
  sync();
  render();
}

function redo() {
  if (!fut.length) return;
  hist.push(JSON.stringify(s));
  s = JSON.parse(fut.pop());
  last = JSON.stringify(s);
  try {
    localStorage.setItem('ascii-settings', last);
  } catch {}
  sync();
  render();
}

function applyTheme(t) {
  const theme = t === 'crt' || t === 'paper' ? t : 'pro';
  app.className = 'skin-' + theme;
  $('#themeSel').value = theme;
  try {
    localStorage.setItem('ascii-theme', theme);
  } catch {}
  setTimeout(fit, 40);
}

function cleanupSource() {
  stopRecording(true);
  if (camStream) {
    camStream.getTracks().forEach((tr) => tr.stop());
    camStream = null;
  }
  if (vid.srcObject) {
    vid.srcObject = null;
  }
  vid.pause();
  vid.removeAttribute('src');
  if (blobUrl) {
    URL.revokeObjectURL(blobUrl);
    blobUrl = '';
  }
  taintedNotified = false;
}

function setVideoModeUI(kind) {
  const isVid = kind === 'video' || kind === 'camera';
  const isCam = kind === 'camera';
  stage.classList.toggle('is-video-stage', isVid);
  stage.classList.toggle('is-camera', isCam);
  frame.classList.toggle('is-video', isVid);
  updatePlayBtn();
  updateLoopBtn();
  updateMuteBtn();
}

function updatePlayBtn() {
  $('#playBtn').textContent = vid.paused ? 'Play' : 'Pause';
}

function updateLoopBtn() {
  $('#loopBtn').classList.toggle('on', userLoop);
}

function updateMuteBtn() {
  $('#muteBtn').textContent = isMuted ? 'Muted' : 'Sound';
  $('#muteBtn').classList.toggle('on', !isMuted);
}

function updateTransportTime(displayTime) {
  if (!source || source.kind !== 'video') return;
  const dur = isFinite(vid.duration) ? vid.duration : 0;
  const cur = displayTime != null ? displayTime : (isFinite(vid.currentTime) ? vid.currentTime : 0);
  $('#scrub').max = dur > 0 ? dur : 1;
  if (displayTime == null && document.activeElement !== $('#scrub')) {
    $('#scrub').value = cur;
  }
  $('#timeTxt').textContent = `${fmtTime(cur)} / ${fmtTime(dur)}`;
}

function loadImageSrc(url, name, isBlob = false) {
  cleanupSource();
  if (isBlob) blobUrl = url;
  const im = new Image();
  im.onload = () => {
    source = { kind: 'image', el: im, name };
    origEl.src = url;
    $('#fname').textContent = name;
    setVideoModeUI('image');
    buildThumbs();
    render();
  };
  im.onerror = () => {
    toast('Could not open that image.');
  };
  im.src = url;
}

function loadVideoSrc(url, name, isBlob = false) {
  cleanupSource();
  if (isBlob) blobUrl = url;
  vid.loop = userLoop;
  vid.playbackRate = Number($('#speedSel').value) || 1;
  vid.muted = audioCtx ? false : true;
  if (speakerGain) speakerGain.gain.value = isMuted ? 0 : 1;
  vid.src = url;
  vid.load();

  const onLoaded = () => {
    vid.removeEventListener('loadeddata', onLoaded);
    source = { kind: 'video', el: vid, name };
    $('#fname').textContent = name;
    setVideoModeUI('video');
    vid.play().catch(() => {});
    updatePlayBtn();
    updateTransportTime();
    thumbsNeedsFrame = true;
    buildThumbs();
    renderNow();
  };
  const onError = () => {
    vid.removeEventListener('error', onError);
    toast('Could not open that video format in this browser.');
  };
  vid.addEventListener('loadeddata', onLoaded, { once: true });
  vid.addEventListener('error', onError, { once: true });
}

async function startCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    toast(CAM_ERR_MSG, 4000);
    return;
  }
  cleanupSource();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 1280, height: 720 },
      audio: false,
    });
    camStream = stream;
    s.mirror = true;
    commit();
    sync();
    vid.srcObject = stream;
    vid.muted = true;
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

function handleFile(file) {
  if (!file) return;
  if (file.type.startsWith('image/')) {
    if (file.size > MAX_IMAGE_BYTES) return toast('Image is larger than 40 MB.');
    const url = URL.createObjectURL(file);
    loadImageSrc(url, file.name, true);
  } else if (file.type.startsWith('video/')) {
    if (file.size > MAX_VIDEO_BYTES) return toast('Video is larger than 500 MB.');
    const url = URL.createObjectURL(file);
    loadVideoSrc(url, file.name, true);
  } else {
    toast('Choose an image or video file.');
  }
}

function ensureAudioGraph() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return true;
  }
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
  } catch {
    return false;
  }
}

function pickRecorderMime() {
  if (typeof MediaRecorder === 'undefined') return '';
  const list = [
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  return list.find((m) => MediaRecorder.isTypeSupported(m)) || '';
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
    const rctx = recCanvas.getContext('2d');
    rctx.drawImage(recWorkCanvas, 0, 0, recCanvas.width, recCanvas.height);
  } catch (err) {
    handleRenderError(err);
  }
}

function finishRecording(cancelled) {
  clearInterval(recTimer);
  recTimer = null;
  const chunks = recChunks;
  recChunks = [];
  const mime = recMime || (chunks[0] && chunks[0].type) || 'video/webm';
  const ext = mime.includes('mp4') ? 'mp4' : 'webm';
  if (source && source.kind === 'video') {
    vid.loop = userLoop;
  }
  updateRecUI(false, '0%');
  recorder = null;
  recStream = null;

  if (!cancelled && chunks.length) {
    const blob = new Blob(chunks, { type: mime });
    if (blob.size > 0) {
      const a = document.createElement('a');
      const url = URL.createObjectURL(blob);
      a.href = url;
      a.download = `ascii-studio.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast(`Saved ascii-studio.${ext} (${fmtBytes(blob.size)})`, 3000);
    } else {
      toast('Recording was empty. Try again.');
    }
  }
  render();
}

function stopRecording(cancelled = false) {
  if (!recorder) return;
  recStopRequested = cancelled;
  if (recorder.state !== 'inactive') {
    try {
      recorder.stop();
    } catch {
      finishRecording(cancelled);
    }
  } else {
    finishRecording(cancelled);
  }
}

async function startRecording() {
  if (!source || (source.kind !== 'video' && source.kind !== 'camera')) {
    return toast('Load a video or start the camera to record.');
  }
  if (recorder && recorder.state === 'recording') {
    stopRecording(false);
    return;
  }
  const mime = pickRecorderMime();
  if (!mime) {
    return toast('Video recording is not supported in this browser.');
  }

  recWorkCanvas = document.createElement('canvas');
  recCanvas = null;
  recChunks = [];
  recMime = mime;
  recStopRequested = false;

  if (source.kind === 'video') {
    vid.pause();
    vid.loop = false;
    if (vid.currentTime > 0.01) {
      await new Promise((resolve) => {
        const done = () => resolve();
        vid.addEventListener('seeked', done, { once: true });
        vid.currentTime = 0;
        setTimeout(done, 800);
      });
    }
  }

  drawRecFrame();
  if (!recCanvas) {
    if (source.kind === 'video') vid.loop = userLoop;
    return toast('Could not capture the first video frame.');
  }

  const stream = recCanvas.captureStream(30);
  if (source.kind === 'video' && s.includeAudio) {
    if (ensureAudioGraph() && audioDest) {
      audioDest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
    }
  }
  recStream = stream;

  try {
    recorder = new MediaRecorder(stream, { mimeType: mime });
  } catch {
    try {
      recorder = new MediaRecorder(stream);
      recMime = recorder.mimeType || mime;
    } catch {
      if (source.kind === 'video') vid.loop = userLoop;
      return toast('Could not start MediaRecorder in this browser.');
    }
  }

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) recChunks.push(e.data);
  };
  recorder.onstop = () => finishRecording(recStopRequested);

  recStartTime = performance.now();
  recorder.start(250);
  updateRecUI(true, '0%');

  if (source.kind === 'video') {
    const onEnded = () => stopRecording(false);
    vid.addEventListener('ended', onEnded, { once: true });
    vid.play().catch(() => {});
  }

  recTimer = setInterval(() => {
    if (!recorder || recorder.state !== 'recording') return;
    if (source.kind === 'video') {
      const dur = isFinite(vid.duration) && vid.duration > 0 ? vid.duration : 1;
      const pct = Math.min(100, Math.round((vid.currentTime / dur) * 100));
      updateRecUI(true, pct + '%');
    } else {
      const elapsed = (performance.now() - recStartTime) / 1000;
      const pct = Math.min(100, Math.round((elapsed / 60) * 100));
      updateRecUI(true, `${Math.floor(elapsed)}s`);
      if (elapsed >= 60) stopRecording(false);
      else $('#recText').textContent = `Recording… ${pct}% (${Math.floor(elapsed)}s / 60s)`;
    }
  }, 150);
}

function exportPng() {
  if (!source || !source.el) return;
  const c = document.createElement('canvas');
  try {
    const r = draw(c, s, source.el, Number(s.exportSize) || 16);
    if (!r) return;
    c.toBlob((b) => {
      if (!b) return toast('Could not export PNG.');
      const a = document.createElement('a');
      const url = URL.createObjectURL(b);
      a.href = url;
      a.download = 'ascii-studio.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast(`Exported ${c.width}×${c.height} PNG`);
    }, 'image/png');
  } catch (err) {
    handleRenderError(err);
  }
}

async function copyText() {
  if (!lastFrame) return;
  const r = lastFrame;
  const lines = [];
  for (let y = 0; y < r.rows; y++) {
    lines.push(r.chars.slice(y * r.cols, (y + 1) * r.cols).join(''));
  }
  try {
    await navigator.clipboard.writeText(lines.join('\n'));
    toast('ASCII text copied');
  } catch {
    toast('Clipboard blocked — try selecting text after exporting.');
  }
}

function surpriseMe() {
  const keys = Object.keys(CHARSETS);
  const colors = ['mono', 'original', 'duotone', 'spectrum'];
  const dithers = ['none', 'floyd', 'bayer'];
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const randHslHex = (sat, lit) => {
    const h = Math.floor(Math.random() * 360);
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    const x = c.getContext('2d');
    x.fillStyle = `hsl(${h} ${sat}% ${lit}%)`;
    x.fillRect(0, 0, 1, 1);
    const d = x.getImageData(0, 0, 1, 1).data;
    return '#' + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('');
  };
  s = {
    ...s,
    charset: pick(keys),
    color: pick(colors),
    dither: pick(dithers),
    edges: Math.random() < 0.5,
    duoA: randHslHex(85, 28),
    duoB: randHslHex(95, 72),
    contrast: Math.floor(Math.random() * 61) - 10,
    cutoff: Math.floor(Math.random() * 21),
  };
  activeLook = '';
  $$('.look').forEach((b) => b.classList.remove('on'));
  commit();
  sync();
  render();
}

function resetAll() {
  s = { ...DEF };
  activeLook = 'Darkroom';
  $$('.look').forEach((b) => b.classList.toggle('on', b.textContent === 'Darkroom'));
  commit();
  sync();
  render();
}

function toggleCompare() {
  frame.classList.toggle('compare');
  $('#cmp').classList.toggle('on');
}

function togglePlay() {
  if (!source || source.kind !== 'video') return;
  if (vid.paused) vid.play().catch(() => {});
  else vid.pause();
  updatePlayBtn();
}

function openHelp() {
  $('#help').classList.add('show');
}

function closeHelp() {
  $('#help').classList.remove('show');
  try {
    localStorage.setItem('ascii-help-seen', '1');
  } catch {}
}

// Animation loop for video / camera / recording
function tick() {
  if (recorder && recorder.state === 'recording') {
    drawRecFrame();
  } else if (source && (source.kind === 'video' || source.kind === 'camera')) {
    if (!vid.paused && vid.readyState >= 2) {
      renderNow();
      if (source.kind === 'video') {
        updateTransportTime();
        if (thumbsNeedsFrame && vid.currentTime >= 0.4) {
          thumbsNeedsFrame = false;
          buildThumbs();
        }
      }
    }
  }
  requestAnimationFrame(tick);
}

// Wire inspector controls
$$('[data-k]').forEach((el) => {
  const k = el.dataset.k;
  const onChange = () => {
    if (BOOL_KEYS.has(k)) s[k] = el.checked;
    else if (NUM_KEYS.has(k)) s[k] = Number(el.value);
    else s[k] = el.value;
    sync();
    render();
    if (el.type === 'checkbox' || el.type === 'text' || el.tagName === 'SELECT') commit();
  };
  el.addEventListener('input', onChange);
  el.addEventListener('change', commit);
});

$$('[data-seg]').forEach((g) => {
  g.addEventListener('click', (e) => {
    const c = e.target.closest('.chip');
    if (!c) return;
    s[g.dataset.seg] = c.dataset.v;
    commit();
    sync();
    render();
  });
});

$$('.rail button').forEach((b) => {
  b.onclick = () => {
    $$('.rail button').forEach((x) => x.classList.remove('on'));
    b.classList.add('on');
    const sec = $('#' + b.dataset.go);
    if (!sec) return;
    sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    sec.classList.add('flash');
    setTimeout(() => sec.classList.remove('flash'), 700);
  };
});

// Header buttons
$('#undo').onclick = undo;
$('#redo').onclick = redo;
$('#file').onchange = (e) => handleFile(e.target.files[0]);
$('#sampleImgBtn').onclick = () => loadImageSrc(makeSampleImage(), 'sample · portrait.png');
$('#sampleVidBtn').onclick = () => loadVideoSrc('sample-flower.mp4', 'sample · flower.mp4');
$('#camBtn').onclick = startCamera;
$('#cmp').onclick = toggleCompare;
$('#copy').onclick = copyText;
$('#export').onclick = exportPng;
$('#themeSel').onchange = (e) => applyTheme(e.target.value);
$('#helpBtn').onclick = openHelp;
$('#helpClose').onclick = closeHelp;
$('#helpGotIt').onclick = closeHelp;
$('#help').addEventListener('click', (e) => {
  if (e.target === $('#help')) closeHelp();
});

// Inspector top buttons
$('#surpriseBtn').onclick = surpriseMe;
$('#resetBtn').onclick = resetAll;

// Compare slider
const syncSplit = () => {
  const v = $('#splitR').value;
  const clip = `inset(0 ${100 - v}% 0 0)`;
  origEl.style.clipPath = clip;
  vid.style.clipPath = clip;
  $('#splitL').style.left = v + '%';
};
$('#splitR').addEventListener('input', syncSplit);
syncSplit();

// Video transport
$('#playBtn').onclick = togglePlay;
vid.addEventListener('play', updatePlayBtn);
vid.addEventListener('pause', updatePlayBtn);
$('#scrub').addEventListener('input', (e) => {
  if (!source || source.kind !== 'video') return;
  const t = Number(e.target.value);
  vid.currentTime = t;
  updateTransportTime(t);
});
vid.addEventListener('seeked', () => {
  if (source && source.kind === 'video') {
    updateTransportTime();
    if (vid.paused) renderNow();
  }
});
$('#speedSel').onchange = (e) => {
  vid.playbackRate = Number(e.target.value) || 1;
};
$('#loopBtn').onclick = () => {
  userLoop = !userLoop;
  vid.loop = userLoop;
  updateLoopBtn();
};
$('#muteBtn').onclick = () => {
  isMuted = !isMuted;
  if (!audioCtx && !isMuted) {
    ensureAudioGraph();
  }
  if (speakerGain) {
    speakerGain.gain.value = isMuted ? 0 : 1;
  } else {
    vid.muted = isMuted;
  }
  updateMuteBtn();
};
$('#recBtn').onclick = () => {
  if (recorder && recorder.state === 'recording') stopRecording(false);
  else startRecording();
};

// Drag & drop / paste
app.addEventListener('dragover', (e) => {
  e.preventDefault();
  stage.classList.add('dragging');
});
app.addEventListener('dragleave', (e) => {
  if (e.target === stage || !app.contains(e.relatedTarget)) {
    stage.classList.remove('dragging');
  }
});
app.addEventListener('drop', (e) => {
  e.preventDefault();
  stage.classList.remove('dragging');
  handleFile(e.dataTransfer.files[0]);
});
addEventListener('paste', (e) => {
  const items = e.clipboardData ? [...e.clipboardData.items] : [];
  const it = items.find((i) => i.type.startsWith('image/') || i.type.startsWith('video/'));
  if (it) handleFile(it.getAsFile());
});

// Keyboard shortcuts
addEventListener('keydown', (e) => {
  const tag = e.target && e.target.tagName;
  const inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  const k = e.key.toLowerCase();

  if (k === 'escape') {
    if ($('#help').classList.contains('show')) closeHelp();
    return;
  }
  if ((e.metaKey || e.ctrlKey) && k === 'z') {
    if (e.target && e.target.type === 'text') return;
    e.preventDefault();
    e.shiftKey ? redo() : undo();
    return;
  }
  if (inField) return;
  if (e.code === 'Space') {
    e.preventDefault();
    togglePlay();
  } else if (k === 'c') {
    toggleCompare();
  } else if (k === 'e') {
    exportPng();
  } else if (k === 'r') {
    if (source && (source.kind === 'video' || source.kind === 'camera')) {
      if (recorder && recorder.state === 'recording') stopRecording(false);
      else startRecording();
    }
  } else if (e.key === '?') {
    openHelp();
  }
});

addEventListener('resize', fit);

// Boot
applyTheme(loadSavedTheme());
sync();
loadImageSrc(makeSampleImage(), 'sample · portrait.png');
try {
  if (!localStorage.getItem('ascii-help-seen')) openHelp();
} catch {}
requestAnimationFrame(tick);
