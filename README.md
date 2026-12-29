# Love Universe

A unified Next.js (App Router) project combining all five experiences behind a single password gate.

## Where to put your photos

All personal photos live in `private/` (outside `public/`) and are served only after login via `/api/photo` and `/api/photos`:

- **Particle Love (`/particle`)**: `private/particle.png` (preferred, transparent PNG) or `private/particle.jpg`
- **String Art (`/string`)**: `private/string.png`
- **Memory Mosaic (`/mosaic`)**:
  - Put your raw source photos in `photos/` (kept out of Git and Vercel uploads):
    - Main portrait: `photos/face.jpg`
    - Tile memories: `photos/memories/*` (`.jpg`, `.png`, or `.webp`)
  - Run `npm run photos` to resize and strip metadata into `private/face.jpg` and `private/memories/*.jpg`.

## Configuration & Environment

- **Password**: Set `SITE_PASSWORD` in `.env.local` (and in your Vercel project environment variables).
- **Messages & Name**: Edit `config.js` for per-experience text and `data.js` for the Recap 2026 stats.

## Commands

```bash
npm install
npm run photos   # optional: regenerate mosaic images from photos/
npm run dev
npm run build
```
