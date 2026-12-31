# Proofline — frontend design & QA

## Design system

The UI uses editorial neobrutalism: warm paper, heavy ink contours, hard offset shadows,
yellow/lavender/mint/pink blocks, Space Grotesk variable display typography, and DM Sans
variable body typography. Design tokens are in `src/design.css`. The fonts are bundled
through Fontsource (OFL); the UI does not request remote fonts.

All interactive and state icons are rendered through `AppIcon.tsx` with
`@hugeicons/react` and the free Stroke Rounded set.

The research hero uses an original rendered 3D duck asset, compressed to transparent WebP.
The other three page heroes use newly generated dimensional renders derived from the licensed **GetIllustrations Zanzi** SVGs. The original palette-adapted SVGs are retained as local fallbacks. The new transparent WebP posters are 1254 × 1254; they are dimensional renders rather than live 3D meshes.
See `public/illustrations/LICENSE-getillustrations.txt` for the source and license. The footer opens an accessible Team Cupcake dialog with Abhiram, Manu, and Gowri, three separately licensed Zanzi character scenes, and staggered spring reveals. The artwork is symbolic, not actual member portraits; the license remains in the repository without outbound illustration or GitHub footer links.

The layered, cursor-reactive CSS 3D scene is informed by the free
[MotionSites 3D Website Builder](https://github.com/Motionsites-AI/3d-website-builder)
and its CSS 3D archive example. It is original Proofline art and layout, not a copied site.
No paid MotionSites API, WebGL dependency, or remote animation service is required.
Independent ambient motion and a spring-based pointer tilt give the posters depth. Motion pauses offscreen and when the tab is hidden; reduced-motion preferences disable animated effects.

NOVA keeps the project's original MP4 clips and guide sequence. All 19 media paths are
present in the source repository. The panel provides context suggestions, searchable topics, play/pause/replay, real playback timing and seeking, persistent mute preference, next clips, and a recoverable video failure state. It pauses audio during navigation/dictation instead of unexpectedly talking over the user. The assistant is a video guide, not an open-ended live AI conversation.

An original SVG duck hops during actual asynchronous research, search, evidence extraction, library fetch, and citation verification. It does not add artificial request delay or claim percentage-based backend progress. Search snippets are cleaned for display only; exact evidence and copyable quotations remain unchanged. Results reveal once in native viewport-driven 3D motion and respect reduced motion and printing. Warnings are grouped and citation metadata has distinct labels.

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
health states, NOVA controls and playback, delayed-response duck loaders, Markdown preview cleanup, multi-result scroll reveals, mobile width, reduced motion and error feedback.
It does not require Ollama, Tavily, Serper or a database. Live end-to-end tests still require
the actual services and their credentials. Set `TEST_SCREENSHOT_DIR` to retain browser screenshots.
