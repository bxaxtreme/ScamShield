# ScamShield

**Plain-language scam, phishing, and misinformation checker for messages, links, and screenshots.**

ScamShield helps everyday and elderly users quickly judge whether an SMS, WhatsApp forward, email, website link, or screenshot looks like a scam, phishing attempt, or misinformation — and explains *why* in clear, 6th-grade language (English & Hindi).

---

## Architecture Overview

```mermaid
flowchart TD
    U[Static Frontend: GitHub Pages / Vercel / Netlify] -->|POST API_BASE_URL/api/analyze| API[Backend Server + CORS Allowlist]
    API --> A1{Screenshot?}
    A1 -- Yes --> Vision[Step A: Gemini Vision OCR + Bounding Boxes]
    A1 -- No --> TextExt[Step A: Deterministic Entity Extractor]
    Vision --> TextExt
    TextExt --> B[Step B: Fast Rule Signals - Urgency, OTP, Advance Fee, Brand Mismatch]
    TextExt --> Redact[PII Redaction - Phones, Cards, Email Usernames]
    Redact --> C[Step C: SSRF-Safe URL Analyzer - Redirects, Lookalikes, RDAP Age, SafeBrowsing/VT]
    Redact --> D[Step D: Misinformation Check - Gemini + Google Search Grounding]
    B --> E[Step E: Gemini Structured JSON Reasoning]
    C --> E
    D --> E
    E --> UI[Verdict Badge, Recharts Risk Gauge, Highlighted Text/Image, Action Checklist]
```

---

## Static Hosting & Deployment Guide

ScamShield builds into a fully static frontend (`dist/`) using **relative paths only (`./`)** via `base: './'` in `vite.config.ts`, so it runs from root domains (`vercel.app`, `netlify.app`) or project subpaths (`username.github.io/repo-name/`).

### 1. Deploy the Backend First (Render / Railway / Cloud Run)
1. Deploy `server.ts` (`npm install && npm run build && npm start`) on Render, Railway, or Google Cloud Run.
2. Set environment variables on your backend host (never in frontend code):
   - `GEMINI_API_KEY` (required)
   - `GOOGLE_SAFE_BROWSING_API_KEY` (optional)
   - `VIRUSTOTAL_API_KEY` (optional)
   - `ALLOWED_ORIGIN` (optional custom frontend origin, e.g. `https://check.yourdomain.com`)
   *(CORS automatically allows `*.github.io`, `*.vercel.app`, `*.netlify.app`, `localhost`, and `ALLOWED_ORIGIN`.)*
3. Note your backend URL, e.g. `https://scamshield-api.onrender.com`.

### 2. Configure the Backend URL in One Place
Edit `public/js/config.js` (or `dist/js/config.js` after building):
```js
window.SCAMSHIELD_CONFIG = {
  API_BASE_URL: "https://scamshield-api.onrender.com"
};
```

### 3. Deploy the Static Frontend

#### Option A — GitHub Pages
1. Run `npm run build` (copies `.nojekyll`, `404.html`, and `js/config.js` into `dist/`).
2. Push `dist/` to your `gh-pages` branch (or configure GitHub Actions `upload-pages-artifact` pointing to `./dist`).
3. In **Settings → Pages**, select **Deploy from a branch** (`gh-pages` / `/root`) or **GitHub Actions**.
4. Root `.nojekyll` and `404.html` ensure Vite assets resolve cleanly without Jekyll stripping `_` folders.

#### Option B — Vercel
1. Connect your repository in Vercel (`vercel.json` is preconfigured with `buildCommand: "npm run build"` and `outputDirectory: "dist"`).
2. Update `public/js/config.js` with your backend URL before deploying.
3. Click **Deploy**.

#### Option C — Netlify
1. Connect your repository in Netlify (`netlify.toml` is preconfigured with `command = "npm run build"` and `publish = "dist"`).
2. Update `public/js/config.js` with your backend URL before deploying.
3. Click **Deploy site**.

---

## Troubleshooting Static Deploys

- **Broken CSS/JS paths on GitHub Pages (`/repo-name/`):** Ensure `vite.config.ts` keeps `base: './'` and `index.html` references `./js/config.js` and `./src/main.tsx` (never leading `/`).
- **CORS errors in browser console:** Verify your backend's `server.ts` CORS allowlist matches your exact frontend origin (`https://<user>.github.io`, `https://<app>.vercel.app`, `https://<site>.netlify.app`, or `ALLOWED_ORIGIN`).
- **404 on page refresh:** Ensure `404.html` (GitHub Pages), `vercel.json` rewrites, or `netlify.toml` redirects are present in the deployed output.
- **Old `API_BASE_URL` cached after updating `js/config.js`:** `vercel.json` and `netlify.toml` disable caching on `/js/config.js`. On GitHub Pages, do a hard reload (`Ctrl+Shift+R`) or append a cache-busting query only if needed.
- **GSAP CDN blocked offline:** GSAP + ScrollTrigger (`v3.12.5`) are loaded with `defer` from jsDelivr; if blocked or offline, `PinnedHowItWorksSection` and `ShowcaseAndMarqueeSection` automatically fall back to interactive click steps and native horizontal scrolling, or you can install `gsap` locally via npm.

---

## Customizing Colors, Fonts & Animation Speed

All visual and motion tokens live in `src/index.css` inside `:root` and `.dark`:

```css
:root {
  --bg-canvas: #faf9f6;       /* Page background */
  --bg-surface: #ffffff;      /* Card surface */
  --accent-cobalt: #1d4ed8;   /* Primary buttons & focus ring */
  --font-display: 'Plus Jakarta Sans', ...;
  --font-body: 'Public Sans', ...;
  --anim-speed: 1;            /* Set 0.5 for 2x faster, 1.5 for slower */
  --anim-duration: 520ms;     /* Default reveal duration */
}
```

All animations respect `@media (prefers-reduced-motion: reduce)` automatically.

---

## Animation Inventory

| Section / Component | Animation | Implementation |
|---|---|---|
| Global Preloader (`PreloaderOverlay`) | Shield float reveal before hero | CSS transform + opacity (`NavigationChrome.tsx`) |
| Scroll Progress Bar | Top reading bar scaling `0 → 1` | `transform: scaleX()` on scroll (`NavigationChrome.tsx`) |
| Side Scroll-Spy Dots | Active section dot indicator + tooltip | Scroll listener (`NavigationChrome.tsx`) |
| Smart Header (`Header`) | Hides on scroll down, shows on scroll up + glass blur | Scroll direction listener (`Header.tsx`) |
| Side Drawer Menu | Slide-in right drawer with Esc & focus trap | React state + keyboard trap (`NavigationChrome.tsx`) |
| Floating Quick Actions | `Check Now` & `Back to Top` slide in after 300px | Scroll threshold (`NavigationChrome.tsx`) |
| Hero (`HeroBanner`) | Subtle aurora drift, word-by-word title, floating shield, scan line sweep | CSS keyframes (`src/index.css`, `LandingSections.tsx`) |
| Problem Cards (`ProblemSection`) | Alternating left/right slide-in + animated red underlines | `IntersectionObserver` `.is-visible` (`LandingSections.tsx`) |
| How It Works (`PinnedHowItWorksSection`) | 4-step pinned scrollytelling morphing right visual | GSAP `ScrollTrigger` v3.12.5 + click fallback (`LandingSections.tsx`) |
| Features (`FeaturesAndStatsSection`) | Staggered 100ms reveal + desktop-only 3D pointer tilt | `IntersectionObserver` + pointer tilt disabled on touch |
| Stats Counters (`CountUpNumber`) | Eased count-up when scrolled into view | `IntersectionObserver` + `requestAnimationFrame` |
| Showcase (`ShowcaseAndMarqueeSection`) | Horizontal verdict cards driven by vertical scroll | GSAP `ScrollTrigger` horizontal scrub + mobile scroll fallback |
| Scam Types Marquee | Dual opposing infinite marquee rows (pauses on hover) | CSS `@keyframes` `translate3d` |
| Testimonials | Swipeable touch carousel + dot indicators | Touch events + buttons (`LandingSections.tsx`) |
| FAQ Accordion | Smooth CSS grid-row height + opacity expand | CSS grid-template-rows transition |
| Checker Tabs (`App.tsx`) | Sliding underline + content crossfade | `motion` `layoutId` + `AnimatePresence` |
| Screenshot Upload (`App.tsx`) | Drag-over pulse + laser scan bar across preview | CSS keyframes (`laser-scan-bar`) |
| Analyzing Progress (`App.tsx`) | 4-step live checklist with animated checkmarks | Timed step progression (`App.tsx`) |
| Verdict & Risk Gauge (`ResultReport`) | Verdict bounce pop-in + Recharts circular gauge + counting number | `motion` spring + `Recharts` `PieChart` (`RiskGaugeChart.tsx`) |
| Red Flags & Actions (`ResultReport`) | Staggered left slide-in, expandable details, right-slide warnings | `motion` + CSS grid accordion |
| Evidence (`HighlightedEvidence`) | Sequential phrase highlight chips + screenshot box fade-in | CSS keyframe stagger + `motion` |
| Copy Family Warning (`ResultReport`) | Button click ripple + slide-in toast | `motion` ripple + `AnimatePresence` toast |

---

## Exact System Prompt (Step E)

See `server/pipeline/prompts.ts` (`buildScamShieldSystemPrompt`).

## 15 Built-In Test Cases & 2-Minute Pitch

All 15 test cases live in `src/data/testCases.ts` and are runnable interactively under **Try 15 real-world examples**.
