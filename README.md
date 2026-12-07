# ELSEWHERE

An independent cultural discovery platform built for curious travelers who want to explore India beyond familiar tourist circuits—crafted as a single-page responsive website in **pure semantic HTML5 and CSS3** with strictly **zero JavaScript**, no JSX/React, no external CSS frameworks, and no build tools.

## Live Demo & Deployment

- **Live URL:** _Add your GitHub Pages or Netlify URL here after deploying (e.g. `https://<username>.github.io/elsewhere/`)_
- **Deploy on GitHub Pages:** Push this repository to GitHub → **Settings** → **Pages** → **Deploy from a branch** (`main` / `root`). Because all assets and photographs in `images/` are local and relative, the site works out of the box with zero build steps.

## Project Structure

- `index.html` — Single-page semantic HTML5 layout containing the sticky header, animated editorial hero (`images/hero-india.jpg` + floating location pill), interactive pure-CSS Discovery Compass, 6 hidden-gem destination cards with `<details>`/`<summary>` archaeological clue panels, 5-step research verification strip, and Deep Indigo footer.
- `style.css` — Mobile-first CSS3 stylesheet implementing the **Deccan Terracotta & Indigo** design system, `@keyframes` hero animations (`prefers-reduced-motion: no-preference`), `:has()` mood filtering, and responsive grids (`375px` mobile through `1280px+` desktop).
- `images/` — Local high-resolution scenic photographs for offline and GitHub Pages reliability:
  - `hero-india.jpg` (Rani ki Vav stepwell, Gujarat — Wikimedia Commons)
  - `dholavira.jpg` (Dholavira Harappan water reservoir, Gujarat — Wikimedia Commons)
  - `sivasagar.jpg` (Rang Ghar Ahom pavilion, Assam — Wikimedia Commons)
  - `bishnupur.jpg` (Jor Bangla terracotta temple, West Bengal — Wikimedia Commons)
  - `chitradurga.jpg` (Chitradurga Fort ramparts & boulders, Karnataka — Wikimedia Commons)
  - `majuli.jpg` (Majuli river island landscape, Assam — Wikimedia Commons)
  - `meghalaya.jpg` (Double-decker living root bridge, Meghalaya — Wikimedia Commons)
- `README.md` — Design system documentation, interactive pattern notes, and local verification guide.

## Deccan Terracotta & Indigo Design System

- **Palette:**
  - Page canvas (Warm Alabaster): `#FAF6F0`
  - Elevated card surface (Pure Ivory): `#FFFFFF`
  - Interactive band tint (Soft Sandstone): `#F1E8DC`
  - Primary ink (Deep Charcoal): `#1E1B18`
  - Muted ink (Warm Umber): `#57504A`
  - Primary brand accent (Deep Indigo): `#23395B`
  - Highlight accent (Kiln Terracotta): `#B85032`
  - Hairline borders: `#E2D6C5`
- **Typography:** `Cormorant Garamond` (`600`, `700`, `italic 600`) for editorial headings and `Inter` (`400`, `500`, `600`) for UI controls and body text via Google Fonts, scaled fluidly with `clamp()`.

## Pure-CSS Interactive Patterns & Animations

1. **Hero `@keyframes` Choreography (`prefers-reduced-motion: no-preference`):**
   - Staggered `fadeRise` entrance (`opacity` + `translateY(14px)` → `0`) across the eyebrow, `h1`, subtitle, and CTA buttons (`0.1s`–`0.4s` delays).
   - 14-second ambient `kenBurnsAmbient` zoom (`scale(1)` ↔ `scale(1.05)`) inside `.hero-media-frame` (`overflow: hidden`) and subtle `pillFloat` animation (`translateY(-5px)`) on the location badge.
2. **Interactive Discovery Compass (`:has()` + `.sr-only`):**
   - Four native `<input type="radio">` inputs hidden via `.sr-only` (never `display: none`) paired with wrapping `<label>` pills (`min-height: 44px`).
   - Pure CSS `:has(#filter-engineering:checked)`, `:has(#filter-living:checked)`, and `:has(#filter-kingdoms:checked)` filters matching cards, updates the status summary, and highlights the active pill in Deep Indigo (`#23395B`).
3. **Progressive Disclosure (`<details>` / `<summary>`):**
   - Each card's `"Inspect Archaeological Clue & Travel Note"` accordion expands to show a verified historical fact, best season to visit, and primary source note.

## Local Image Containment & `375px` Zero-Overflow Strategy

- Global `*, *::before, *::after { box-sizing: border-box; }` and `minmax(0, 1fr)` grid tracks prevent horizontal expansion.
- `.hero-media-frame` and `.card-media` enforce `aspect-ratio: 16 / 10` with `overflow: hidden`, while `.hero-img` and `.card-img` use `width: 100%; max-width: 100%; height: 100%; object-fit: cover; display: block;` so every photograph crops cleanly without distortion or overflow at `375px`.

## Running & Verifying Locally

Open `index.html` directly in your browser, or run a local static server from the project root:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in Chrome/Edge DevTools Device Toolbar at **`375px`** (mobile) and **`1280px`** (desktop) and run:

```js
document.documentElement.scrollWidth <= window.innerWidth
```
