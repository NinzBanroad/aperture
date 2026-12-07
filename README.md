# Aperture

A local image console for the browser. Compress, resize, crop, convert, enhance and cut out backgrounds — all processing happens on your device, so images never leave your machine.

## Tools

| Route        | Tool     | What it does                                              |
| ------------ | -------- | --------------------------------------------------------- |
| `/`          | Compress | Batch-compress images, compare before/after, download as ZIP |
| `/resizer`   | Resize   | Resize to exact dimensions, with optional aspect-ratio lock |
| `/cropper`   | Crop     | Crop images to a selected region                          |
| `/converter` | Convert  | Convert between JPEG, PNG and WebP                        |
| `/enhancer`  | Enhance  | Adjust brightness, contrast, saturation and sharpening    |
| `/remove-bg` | Cut-out  | Remove image backgrounds in-browser (`@imgly/background-removal`) |

## Tech stack

- [Next.js 15](https://nextjs.org/) (App Router) + React 19
- Tailwind CSS 3
- JSZip for batch downloads
- `@imgly/background-removal` (WebAssembly) for background removal

## Getting started

Requires Node.js 18.18 or later.

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command         | Description                      |
| --------------- | -------------------------------- |
| `npm run dev`   | Start the development server     |
| `npm run build` | Build for production             |
| `npm run start` | Serve the production build       |
| `npm run lint`  | Run ESLint                       |

## Project structure

```
app/          Routes (one folder per tool), layout, theme provider, global styles
components/   Shared UI: header, drop zone, image cards, controls, summary bar
lib/          Image processing helpers (compression, formatting, canvas utils)
```

## Privacy

Every operation runs client-side using the Canvas API and WebAssembly. No images are uploaded to a server.
