# VisionLab — Machine Vision Engineering

**From Photons to Pixels, Intelligence and Industrial Integration.**

VisionLab is a personal, offline-capable engineering knowledge base and interactive
laboratory for machine vision. It follows the complete data journey bottom-up:

```
Physical object → Reflected light → Lens → Image sensor → Photodiode → Analog signal → ADC
→ RAW pixel data → ISP → Frame buffer → Communication controller → PHY → USB/Ethernet cable
→ Host PHY → Host controller → DMA → RAM → Device driver → SDK → Application
→ Image processing → Measurement result → PLC / Robot / Gantry
```

It is a fully static React application: no backend, no API keys, no accounts. All
calculators, simulations and image processing run in your browser, and all personal
data (progress, notes, bookmarks, quiz/flashcard state, calculator history) stays in
your browser's `localStorage`, with an explicit JSON backup/restore.

## Contents

| Area | What you get |
|---|---|
| Knowledge base | 25 modules (light → illumination → optics → lens specs → optical calculations → sensors → ADC → Bayer → ISP → colour → memory → formats/compression → image size → acquisition → bandwidth → storage → camera hardware → USB → GigE & interfaces → stereo → laser triangulation → 3D technologies → software integration → CV algorithms → case studies). Each has engineering dossiers, worked examples, diagrams, embedded calculators/simulations, summary, revision questions, quiz, flashcards, exercises and references. |
| Calculator laboratory | 30 calculators with formula, variables & units, intermediate steps, presets, validation, assumptions, theoretical vs practical results, reverse modes, copy / JSON / CSV export, history and saved configurations. |
| Simulation laboratory | Optical bench, camera sensor, ADC, Bayer & demosaicing, ISP pipeline, image memory inspector, JPEG DCT, RAW decoder, USB NRZI/bit-stuffing/8b10b, stereo triangulation, laser profile scanning, bandwidth pipeline. |
| Image playground | Upload images (never leave the browser): pixel inspector, channels, histograms, threshold/Otsu/adaptive, Gaussian/median, Sobel/Canny, morphology, contours, crop/resize, compare, JPEG/PNG/WebP compression lab with artifacts, KB/MP and PSNR. Heavy operations run in a Web Worker. |
| Reference | Searchable formula library, troubleshooting workflows, glossary, interactive system knowledge graph with a layered debugging model. |
| Learning | Section completion tracking, module progress, bookmarks, notes, recently viewed, quizzes, Leitner flashcards, revision sessions, exercises, import/export. |

## Quick start

Requirements: **Node.js 20+** (22 LTS recommended) and npm.

```bash
npm install
npm run dev          # http://localhost:5173
```

| Command | Purpose |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run typecheck` | TypeScript type checking |
| `npm test` | Unit & integration tests (Vitest): calculations, codecs, simulations, image algorithms, store, content integrity |
| `npm run build` | Type check + production build into `dist/` (includes the service worker) |
| `npm run preview` | Serve the production build locally |
| `npm run test:e2e` | Browser tests (Playwright, desktop + mobile) against the production build served under `/visionlab/` |
| `npm run test:all` | Everything above in sequence |

First-time Playwright setup: `npx playwright install chromium`.

## Deploying to GitHub Pages

The build uses a **relative base (`./`)** and **hash-based routing**
(`https://<user>.github.io/<repo>/#/learn/adc`). GitHub Pages cannot rewrite unknown
paths to `index.html`, so hash routes are what make direct navigation and page
refresh work on any repository subpath with zero server configuration.

1. Create a GitHub repository and push this project to the `main` branch:
   ```bash
   git remote add origin https://github.com/<user>/<repo>.git
   git push -u origin main
   ```
2. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. The workflow `.github/workflows/deploy.yml` runs type check, unit tests, the
   production build and the Playwright suite, then publishes `dist/` to Pages.
4. Open `https://<user>.github.io/<repo>/`.

Optional: to build for a fixed absolute base (e.g. a custom domain root), set
`BASE_PATH`, for example `BASE_PATH=/ npm run build`.

Manual alternative (no Actions): `npm run build` and publish the `dist/` folder to a
`gh-pages` branch (e.g. with `npx gh-pages -d dist`).

## Offline use (PWA)

After the first visit the app is cached by a service worker (Workbox via
`vite-plugin-pwa`). It works fully offline and can be installed from the browser
("Install app"). New versions are picked up automatically on the next load.

## Your data and backups

Everything personal is stored under the `visionlab-user` key in `localStorage` of the
browser/profile/origin you use. Clearing site data or switching browsers loses it,
so use **Settings & backup → Export backup** regularly. Import supports **merge**
(union of progress/history, newest note wins) and **replace**.

## Architecture

```
src/
  app/App.tsx                 Routes (HashRouter), lazy-loaded pages
  components/
    layout/                   App shell, sidebar, breadcrumbs, global search
    content/                  Markdown renderer (GFM + KaTeX + callouts + widgets)
    calculator/               Generic calculator framework UI
    learning/                 Quiz, flashcards, exercises
    ui/                       Design-system primitives
  content/
    domains.ts                Canonical module ids/slugs and domains
    modules/<id>-<slug>/      meta.ts + content.md per module (auto-discovered)
    diagrams/                 SVG diagram components (auto-discovered)
  calculators/
    defs/NN-<id>.ts           One CalculatorDef per file (auto-discovered)
  simulations/<id>/           meta.ts + index.tsx per simulation (auto-discovered)
  lib/
    calc/                     Pure, tested engineering calculations
    sim/                      Pure, tested simulation models
    image/                    Pure, tested image-processing algorithms
    pixelFormats.ts           Pixel format catalogue + PFNC/MIPI/GigE packing codecs
    units.ts                  Decimal/binary units and formatting
    store/learning.ts         Persisted user state, backup/restore
    search.ts                 Client-side search index
  data/                       Formulas, glossary, troubleshooting, knowledge graph
  workers/                    Web Workers for heavy image operations
  pages/                      Route components
tests/e2e/                    Playwright browser tests
docs/CONTENT_GUIDE.md         Authoring & extension guide
```

Design principles:

* **Separation of concerns** — knowledge content (Markdown + typed metadata), UI,
  calculation functions, simulation models, image algorithms, persistence and tests
  live in separate layers. All maths is in pure functions with unit tests.
* **Auto-discovery** — modules, calculators, simulations and diagrams register
  themselves via `import.meta.glob`, so adding content never touches a central file.
* **Epistemic labelling** — content distinguishes verified manufacturer
  specifications, engineering principles, simplified models, calculated values,
  assumptions, estimates and measured values with dedicated callouts.
* **No external services** — no CDN fonts or APIs at runtime; everything is bundled
  and cached for offline use.

## Maintenance and chapter expansion

See **[docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md)** for the full contract. In short:

* **Expand a chapter:** edit `src/content/modules/<id>-<slug>/content.md`. Every `##`
  heading becomes a tracked section. Embed widgets with
  ```` ```widget ```` blocks (`calc:<id>`, `sim:<id>`, `diagram:<name>`).
* **Add quiz questions / flashcards / exercises:** edit the module's `meta.ts`
  (ids must be prefixed with the module id and unique).
* **Add a module:** register it in `src/content/domains.ts`, then create its folder.
* **Add a calculator:** write the maths in `src/lib/calc/`, add tests, then add
  `src/calculators/defs/NN-<id>.ts`.
* **Add a simulation:** create `src/simulations/<id>/meta.ts` and `index.tsx`, with the
  model in `src/lib/sim/` and tests.
* **Add formulas, glossary terms or troubleshooting workflows:** edit the files in
  `src/data/`.
* Run `npm run test:all` before pushing; the content-integrity tests verify metadata,
  quiz answer indices, widget references, internal links and section anchors.

## Known limitations

* **OpenCV.js is not bundled.** It would add ~8 MB to every offline cache. The image
  playground implements the classical algorithms (filters, thresholding, Otsu,
  adaptive threshold, Sobel, Canny, morphology, connected components, contours,
  resize, DCT) directly in TypeScript, run in a Web Worker, and covered by unit tests.
* **Simulations are educational models** (paraxial thin-lens optics, linear EMVA-style
  sensor model, idealised triangulation, discrete-time queues). Each simulation lists
  its limitations on its page.
* **Manufacturer specifications** are cited with sources where verified; values that
  could not be verified are explicitly marked as estimates/assumptions. Always confirm
  against the current datasheet before design decisions.
* Personal data is per-browser; use export/import to move it.

## Licence

Personal engineering reference. Third-party libraries retain their own licences
(React, Vite, Tailwind CSS, KaTeX, react-markdown, Recharts, Zustand, lucide-react, Workbox).
