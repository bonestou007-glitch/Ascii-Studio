# STITCH × ASCII Studio Pro

A flagship, zero-dependency creative suite that runs 100% locally in your browser. Switch seamlessly between **ASCII Art Studio** (photos, videos, live camera) and **3D Embroidery Studio** (realistic embroidered patches exported directly to `.DST`, `.PES`, `.JEF`, and `.EXP` machine files).

**Live app:** [https://bonestou007-glitch.github.io/Ascii-Studio/ascii-studio-web/](https://bonestou007-glitch.github.io/Ascii-Studio/ascii-studio-web/)

## Run locally

- **Double-click `index.html`** for your own photos and videos.
- **For built-in samples (`Tabby Cat`, `Strawberry Patch`, `Yellow Star`, `Sample Video`) & live camera:**
  ```bash
  cd path/to/ascii-studio-web
  python3 -m http.server 8765
  ```
  Then open [http://localhost:8765](http://localhost:8765).

## Features

### 1. Embroidery Studio (Photo + Typography → Real Machine Files)
- **Custom Physical Sizing (`mm`, `cm`, `in`):** set any custom Width × Height with Lock/Unlock ratio and quick presets (`2×2"`, `3×3"`, `4×4"`, `5×7"`, `6×10"`, `8×8"`). Exported `.DST`/`.PES`/`.JEF`/`.EXP` stitch coordinates match your exact chosen dimensions.
- **Control Thread Sewing Order (`2. Colors`):** defaults to base-first order (largest base color sews underneath, details on top). Drag `⋮⋮`, tap **`↑` / `↓`**, click **`Auto (Base → Top)`**, or **`Reverse ⇅`** to control which color sews first and which goes on top — reflected in the preview, Stitch Simulator, Spec Sheet, and exported machine files.
- **Vector Clean edges:** high-res tracing, stitches clipped to vector outlines, sharp corners + smooth curves.
- **True Straight-Line Control (`3. Lines`):** **Vector Clean** / **Crisp Lines** / **Smooth Curves** presets, optional **Snap edges to 0°/45°/90°**, ruler-straight satin border segments on polygon edges, and an interactive **`╱ Draw Straight Thread Line`** canvas tool (`L`, hold `Shift` to snap 45°).
- **Hyper-realistic 3D Rayon Thread Engine:** cylindrical thread shading, stitch-to-stitch glossy specular sheen (`Shine` slider), raised pillowing, and true outer perpendicular satin/merrowed borders (auto-match edge color or custom picker, sew **Last** or **First**).
- **Friendly Numbered Inspector (`1. Size | 2. Colors | 3. Lines | 4. Text`):** 2-column visual Stitch Look cards, plain-English controls, double-click any slider to reset.
- **Interactive Canvas Tools:** **Thread Brush** (`B`), **Straight Line** (`L`), **Eraser** (`X`), **Eyedropper** (`I`), **Select / Pan / Drag Text** (`V`), **Zoom** (`25%–400%`), and animated **Stitch Simulator Player** (`P`).
- **4 Real Machine Formats + Spec Sheet:** **`.DST`**, **`.PES`**, **`.JEF`**, **`.EXP`**, **`.SVG`**, high-res **`.PNG`**, and printable **Thread Production Spec Sheet**.

### 2. ASCII Studio (Photo + Video + Camera)
- **Custom Output Sizing (`in`, `cm`, `mm`, `px`):** set any physical or pixel size + DPI (`150` / `300`) with Lock Ratio and quick print presets (`4×6"`, `8×10"`, `A4`, `18×24"`, `10×10"`). Exports PNG and SVG at exact physical dimensions.
- **9 Character Sets:** Classic, Dense, Blocks, **Braille HD (2×4 subpixels)**, Dots, Binary, Lines, Kanji, and Custom.
- **4 Dithering Algorithms:** None, Floyd–Steinberg, Bayer, and **Atkinson**.
- **6 Color Modes:** Mono, Original, Duotone, **Tritone**, Spectrum, and **Thermal**.
- **Pro Post FX & Framing:** Glow, **Chromatic RGB Split**, Glitch, **Film Grain**, Vignette, Scanlines, **Editorial Poster Frame** with custom caption, and draggable **Typography Overlay**.
- **12 Looks:** Bloom, Braille HD, Editorial, Cyber RGB, Thermal, Darkroom, Matrix, VHS, Newsprint, Blueprint, Sunset, Riso.
- **Exports:** **`.PNG`**, **`.SVG` Vector** (Figma/Illustrator ready), **`.HTML`** colored webpage, **`.TXT`**, Clipboard Copy, and **MP4 / WebM Video Recording**.

### 3. Pro Workspace
- **Zero-overflow 3-zone top bar** with `Samples ▾` dropdown, Zoom controls, Undo/Redo, Compare slider, Theme switcher (**Studio Pro**, **Terminal**, **Paper**).
- **Saved Projects Gallery:** save, thumbnail-preview, load, and delete your designs directly in browser storage.
- **Wide File Format Support:** `JPG`, `JPEG`, `PNG`, `GIF`, `WebP`, `BMP`, `SVG`, `TIFF`, `HEIC`/`HEIF`, Camera `RAW` (`.dng`, `.cr2`, `.nef`, `.arw`, `.orf`, `.rw2`, `.raw`), and `MP4`, `M4V`, `MOV`, `WebM`, `AVI`, `WMV`, `MPA`, `MPG`, `MKV`.
