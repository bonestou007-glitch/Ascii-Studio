// Universal media format helper for ASCII & Embroidery Studio
// Supports: JPG, JPEG, PNG, GIF, WebP, BMP, SVG, TIFF, HEIC/HEIF, Camera RAW (DNG/CR2/NEF/ARW/ORF/RW2/RAW)
// and Videos: MP4, M4V, MOV, WebM, AVI, WMV, MPA, MPG, MPEG, MKV.

const PHOTO_EXTS = new Set([
  'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg',
  'tif', 'tiff', 'heic', 'heif',
  'raw', 'dng', 'cr2', 'cr3', 'nef', 'arw', 'orf', 'rw2', 'pef', 'srw', 'raf',
]);

const VIDEO_EXTS = new Set([
  'mp4', 'm4v', 'mov', 'webm', 'avi', 'wmv', 'mpa', 'mpg', 'mpeg', 'mkv', 'ogv', '3gp',
]);

const RAW_EXTS = new Set([
  'raw', 'dng', 'cr2', 'cr3', 'nef', 'arw', 'orf', 'rw2', 'pef', 'srw', 'raf',
]);

const PHOTO_ACCEPT = [
  'image/*',
  '.jpg,.jpeg,.png,.gif,.webp,.bmp,.svg,.tif,.tiff,.heic,.heif',
  '.raw,.dng,.cr2,.cr3,.nef,.arw,.orf,.rw2,.pef,.srw,.raf',
].join(',');

const VIDEO_ACCEPT = [
  'video/*',
  '.mp4,.m4v,.mov,.webm,.avi,.wmv,.mpa,.mpg,.mpeg,.mkv',
].join(',');

const ALL_MEDIA_ACCEPT = PHOTO_ACCEPT + ',' + VIDEO_ACCEPT;

function fileExt(name) {
  const m = String(name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
  return m ? m[1] : '';
}

function classifyMediaFile(file) {
  if (!file) return 'unknown';
  const ext = fileExt(file.name);
  const type = (file.type || '').toLowerCase();
  if (VIDEO_EXTS.has(ext) || type.startsWith('video/')) return 'video';
  if (PHOTO_EXTS.has(ext) || type.startsWith('image/')) return 'image';
  return 'unknown';
}

const _scriptCache = {};
function loadExternalScript(url) {
  if (_scriptCache[url]) return _scriptCache[url];
  _scriptCache[url] = new Promise((resolve, reject) => {
    const sc = document.createElement('script');
    sc.src = url;
    sc.async = true;
    sc.onload = () => resolve();
    sc.onerror = () => reject(new Error('Could not load decoder script.'));
    document.head.appendChild(sc);
  });
  return _scriptCache[url];
}

function tryNativeImageDecode(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const im = new Image();
    im.onload = () => resolve({ img: im, url });
    im.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Native decode failed'));
    };
    im.src = url;
  });
}

// Extract the largest embedded JPEG preview from a camera RAW file (CR2, NEF, ARW, DNG, ORF, etc.)
function extractEmbeddedJpeg(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const len = bytes.length;
  let bestStart = -1;
  let bestEnd = -1;
  let bestSize = 0;

  let i = 0;
  while (i < len - 4) {
    // JPEG SOI marker: FF D8 FF
    if (bytes[i] === 0xff && bytes[i + 1] === 0xd8 && bytes[i + 2] === 0xff) {
      const start = i;
      // Search for matching EOI marker FF D9 (skipping tiny thumbnails < 8 KB if larger exists)
      let j = i + 3;
      let foundEnd = -1;
      while (j < len - 1) {
        if (bytes[j] === 0xff && bytes[j + 1] === 0xd9) {
          foundEnd = j + 2;
          // Keep scanning only if this was a very small segment; otherwise accept
          if (foundEnd - start >= 4096) break;
        }
        j++;
      }
      if (foundEnd > start) {
        const size = foundEnd - start;
        if (size > bestSize) {
          bestSize = size;
          bestStart = start;
          bestEnd = foundEnd;
        }
        i = foundEnd;
        continue;
      }
    }
    i++;
  }

  if (bestStart >= 0 && bestSize >= 1024) {
    return new Blob([bytes.subarray(bestStart, bestEnd)], { type: 'image/jpeg' });
  }
  return null;
}

async function decodeHeicFile(file, onStatus) {
  try {
    return await tryNativeImageDecode(file);
  } catch {
    // Fallback to heic2any from CDN
  }
  if (onStatus) onStatus('Converting HEIC image…');
  await loadExternalScript('https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js');
  if (typeof window.heic2any !== 'function') {
    throw new Error('HEIC decoder unavailable offline.');
  }
  const res = await window.heic2any({ blob: file, toType: 'image/png', quality: 0.95 });
  const pngBlob = Array.isArray(res) ? res[0] : res;
  return await tryNativeImageDecode(pngBlob);
}

async function decodeTiffFile(file, onStatus) {
  try {
    return await tryNativeImageDecode(file);
  } catch {
    // Fallback to UTIF from CDN
  }
  if (onStatus) onStatus('Decoding TIFF image…');
  await loadExternalScript('https://cdn.jsdelivr.net/npm/utif@3.1.0/UTIF.min.js');
  if (!window.UTIF) {
    throw new Error('TIFF decoder unavailable offline.');
  }
  const buf = await file.arrayBuffer();
  const ifds = window.UTIF.decode(buf);
  if (!ifds || !ifds.length) throw new Error('Invalid TIFF file.');
  window.UTIF.decodeImage(buf, ifds[0]);
  const rgba = window.UTIF.toRGBA8(ifds[0]);
  const c = document.createElement('canvas');
  c.width = ifds[0].width;
  c.height = ifds[0].height;
  const ctx = c.getContext('2d');
  const imgData = new ImageData(new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, rgba.byteLength), c.width, c.height);
  ctx.putImageData(imgData, 0, 0);
  const blob = await new Promise((resolve) => c.toBlob(resolve, 'image/png'));
  return await tryNativeImageDecode(blob);
}

async function decodeRawFile(file, onStatus) {
  if (onStatus) onStatus('Extracting preview from RAW photo…');
  const buf = await file.arrayBuffer();
  const jpegBlob = extractEmbeddedJpeg(buf);
  if (jpegBlob) {
    return await tryNativeImageDecode(jpegBlob);
  }
  // Some DNG/RAW files are TIFF-structured
  try {
    return await decodeTiffFile(file, onStatus);
  } catch {
    throw new Error('This RAW file has no embedded preview. Export it as JPEG, PNG, or DNG first.');
  }
}

async function decodePhotoFile(file, onStatus) {
  const ext = fileExt(file.name);
  const type = (file.type || '').toLowerCase();

  if (ext === 'heic' || ext === 'heif' || type.includes('heic') || type.includes('heif')) {
    return await decodeHeicFile(file, onStatus);
  }
  if (ext === 'tif' || ext === 'tiff' || type.includes('tiff')) {
    return await decodeTiffFile(file, onStatus);
  }
  if (RAW_EXTS.has(ext)) {
    return await decodeRawFile(file, onStatus);
  }
  return await tryNativeImageDecode(file);
}
