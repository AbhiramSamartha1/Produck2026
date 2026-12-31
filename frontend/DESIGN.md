# Proofline — frontend design & QA

## Design system

The UI uses editorial neobrutalism: warm paper, heavy ink contours, hard offset shadows,
yellow/lavender/mint/pink blocks, Space Grotesk variable display typography, and DM Sans
variable body typography. Design tokens are in `src/design.css`. The fonts are bundled
through Fontsource (OFL); the UI does not request remote fonts.

All interactive and state icons are rendered through `AppIcon.tsx` with
`@hugeicons/react` and the free Stroke Rounded set.

The research hero uses an original rendered 3D duck asset, compressed to transparent WebP.
The other page heroes use three palette-adapted, licensed **GetIllustrations Zanzi** SVGs.
See `public/illustrations/LICENSE-getillustrations.txt` for the source and license.

The layered, cursor-reactive CSS 3D scene is informed by the free
[MotionSites 3D Website Builder](https://github.com/Motionsites-AI/3d-website-builder)
and its CSS 3D archive example. It is original Proofline art and layout, not a copied site.
No paid MotionSites API, WebGL dependency, or remote animation service is required.
The artworks are visibly static on reduced-motion or non-pointer devices.

NOVA keeps the project's original MP4 clips and guide sequence. All 19 media paths are
present in the source repository. The panel provides text guidance, explicit play/pause,
mute, next, topic navigation, and a recoverable video failure state.

## Run and verify

```sh
npm ci
npm run dev
```

The frontend shares a single API base URL. Set `VITE_API_URL` to your backend's base URL
(default: `http://127.0.0.1:8000`). The system-status route checks the real backend health endpoint.

```sh
npm run build
npx playwright install chromium
npm run smoke
```

The smoke suite serves the built Vite app, intercepts API requests with fixtures matching
the backend response contracts, and tests research, citations, clipboard, report history,
web filters and inspection, evidence lookup, saved source deletion and cancellation,
health states, NOVA controls, mobile width, reduced motion and error feedback.
It does not require Ollama, Tavily, Serper or a database. Live end-to-end tests still require
the actual services and their credentials. Set `TEST_SCREENSHOT_DIR` to retain browser screenshots.
