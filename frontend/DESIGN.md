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

NOVA is a deterministic, contextual evidence guide instead of an open-ended chatbot. It listens to actual operation states and stays quiet when idle or during dictation. A seven-second delay prevents unsolicited hints for routine loading. Each successful workflow has at most one educational hint per app session; new empty results and failures can prompt actionable guidance. Counts and verified character offsets come from responses rather than invented AI output. Guidance distinguishes a verified stored quotation from factual truth or current web content. It never sends research data to another assistant service.

The quiet launcher opens help for the current step, and optional prerecorded video explanations use the project's existing MP4s (all 19 media paths are in the source repository). Sound/video never auto-start by default. Users can opt in to automatic explanations for new meaningful events. Videos stop when context changes, dictation begins, or a native dialog covers the app; hidden tabs pause playback. Text remains usable if the video fails. The manual research launcher also provides the voice input guide and product walkthrough.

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
health states, NOVA state policy, quiet defaults, context-specific actions, delayed guidance, opt-in automatic video, playback and failure fallback, delayed-response duck loaders, Markdown preview cleanup, multi-result scroll reveals, mobile width, reduced motion and error feedback.
It does not require Ollama, Tavily, Serper or a database. Live end-to-end tests still require
the actual services and their credentials. Set `TEST_SCREENSHOT_DIR` to retain browser screenshots.
