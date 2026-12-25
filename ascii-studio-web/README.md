# ASCII Studio

A fast, browser-based image and video-to-ASCII editor with live effects, dithering, directional edges, custom character ramps, and video recording. Everything runs locally in your browser—no backend and no uploads.

**Live app:** `https://<user>.github.io/ascii-studio/`

## Open locally

- **Double-click `index.html`:** works immediately for images and your own uploaded videos.
- **For the built-in sample video and camera:** browsers block sample video canvas reads and camera access over `file://`. Run a tiny local server instead:
  ```bash
  cd path/to/ascii-studio-web
  python3 -m http.server 8000
  ```
  Then open [http://localhost:8000](http://localhost:8000).

## How to use

1. **Open media:** click **Open** (or drag-and-drop / paste any image or video), try **Sample image** / **Sample video**, or turn on **Camera**.
2. **Pick a Look:** click a thumbnail in the bottom bar. Try **Bloom** on video for vibrant colored glyphs with a blank black background.
3. **Fine-tune:** adjust settings in the right-hand inspector (or click **✦ Surprise me** for random styles, **Reset** to restore defaults).
4. **Compare:** toggle **Compare** and drag the split slider to inspect the original next to the ASCII output.
5. **Export:** click **Export PNG** for a high-resolution image, **Record** on video/camera to capture a clip, or **Copy text** to copy plain characters.

## Tools

| Control | What it does |
| --- | --- |
| **Mirror** | Flips the source horizontally (auto-enabled for camera). |
| **Export glyph size** | Sets character resolution (12–24 px) for PNG and video exports. |
| **Include audio** | Includes the source video's audio track when recording. |
| **Columns** | Number of character columns (40–240). |
| **Character set** | Choose Classic, Dense, Blocks, Dots, Binary, Lines, or Custom characters. |
| **Spacing** | Adjusts vertical character aspect ratio (70–150%). |
| **Font / Bold** | Switch between System Mono and Courier New, with optional bold weight. |
| **Brightness / Contrast / Gamma** | Core tone adjustments before character mapping. |
| **Cutoff** | Leaves cells darker than this threshold blank (great for isolating subjects on black). |
| **Sharpen** | Boosts local contrast before dithering and edge detection. |
| **Invert** | Flips light and dark mapping. |
| **Dither** | Apply Floyd–Steinberg or Bayer ordered dithering. |
| **Edges / Threshold / Line art only** | Replaces strong edges with directional glyphs (`|`, `\`, `-`, `/`) or renders outlines only. |
| **Color mode** | Mono, Original, Duotone, or Spectrum. |
| **Saturation / Color gain** | Boosts or softens glyph colors in Original color mode. |
| **Ink / Paper / Shadow / Light** | Color pickers for Mono, background, and Duotone modes. |
| **Transparent background** | Omits background fill for transparent PNG exports. |
| **Glow** | Adds a soft phosphor glow around glyphs. |
| **Glitch** | Randomly shifts horizontal rows for an animated VHS look. |
| **Vignette** | Darkens edges with a radial fade. |
| **Scanlines** | Draws subtle horizontal CRT lines. |
| **Theme** | Switches the app interface between Studio Pro, Terminal, and Paper without altering your artwork. |

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Space` | Play / Pause video |
| `⌘Z` / `Ctrl+Z` | Undo |
| `⇧⌘Z` / `Ctrl+Shift+Z` | Redo |
| `C` | Toggle Compare |
| `E` | Export PNG |
| `R` | Start / Stop Recording (video or camera) |
| `?` | Open Help |
| `Esc` | Close modal |

## Export notes

- Recording uses the browser's built-in `MediaRecorder`. **Chrome and Firefox** typically save `.webm`; **Safari** saves `.mp4`.
- Longer videos or high column counts record more slowly because every frame is rendered at the selected export glyph size.
- While recording, live preview updates pause and a progress overlay shows recording status.

## Privacy

All image, video, and camera processing happens completely inside your browser. No files or frames are ever uploaded to a server.

## Publish or update on GitHub Pages

1. Create a **public** GitHub repository named `ascii-studio`.
2. Push all files (`index.html`, `styles.css`, `engine.js`, `app.js`, `sample-flower.mp4`, `README.md`) to the `main` branch (or upload them via GitHub's web uploader).
3. In the repository, go to **Settings → Pages → Build and deployment → Deploy from a branch**, select **`main`** / **`(root)`**, and click **Save**.
4. Wait 1–2 minutes and open `https://<your-username>.github.io/ascii-studio/`.

To update the live site later, commit and push changes to `main`—GitHub Pages redeploys automatically.

## Credits

- Built-in sample video (`sample-flower.mp4`): CC0 flower clip from [MDN interactive examples](https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4).
