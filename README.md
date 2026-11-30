# Neon District — Emil Nigay

An interactive portfolio with two ways to explore the same work: a walkable 3D district and a project-focused portfolio page. Built with React, TypeScript, Three.js, and Vite.

## Run locally

Requires Node.js 22.18+; CI uses Node.js 24.

```sh
npm ci
npm run dev -- --port 5173
```

- live https://emil-nigay-portfolio.vercel.app/
- World: http://127.0.0.1:5173/
- Portfolio: http://127.0.0.1:5173/?view=portfolio

The portfolio URL works without loading Three.js or creating a WebGL context. Both views support browser Back and Forward. Project dialogs can also be linked with a hash, for example `?view=portfolio#rinae`.

```sh
npm run build
npm run preview
```

The UI output in `dist/` is a static website. On Vercel, `api/locale.ts` adds a small country-detection endpoint. No database, API keys, or environment variables are required. On other static hosts, language detection falls back to the browser language.

## Languages

Korean and English are available in both modes and in the project dialogs and printable résumé. KOR / ENG buttons switch immediately without resetting the 3D scene, selected filters, or gallery position. Brand names, technical product names, and original project screenshots retain their original wording.

Initial language priority is an explicit `?lang=ko` or `?lang=en` link, a saved manual choice, Vercel's IP country (`KR` selects Korean; other countries select English), then the browser language if country detection is unavailable. The country endpoint uses Vercel's `x-vercel-ip-country` header, returns only the country code, and disables shared caching. No external geolocation service is used. A late detection response cannot override a manual choice.

Examples:

- `/?lang=ko` opens the Korean world.
- `/?view=portfolio&lang=en` opens the English portfolio.
- `/?view=portfolio&lang=ko#resume` opens the Korean résumé.

Development serves `/api/locale` with an unknown country, so browser-language fallback is used locally. Country behavior can be tested with `npm run test:i18n`, which mocks the endpoint. Real IP detection requires deployment to Vercel; a VPN can affect the detected country.

`src/i18n/ko.ts` owns interface translations, `src/i18n/content.ts` owns Korean project copy and derives dates from the shared source data, and `src/i18n/LanguageProvider.tsx` owns language selection. Country lookup is nonblocking and has a bounded timeout.

## Interaction

Click a street to walk, drag to orbit, and scroll to zoom. WASD and arrow keys move relative to the camera. Clicking a building in the world routes the guide to its entrance before opening the project story. The Destinations list and Next project button open case studies immediately, without waiting for travel. Quick browsing cancels any pending journey and preserves the current room or world position. Close the story to explore the room; Escape or the exit returns outside. Sound is opt-in.

Portfolio mode includes project previews, skill filters, screenshot galleries, contact links, and a printable résumé. The GOOD stamp uses a damped spring and gravity-driven confetti. Repeated clicks add momentum and particles to the current effect, with bounded particle storage. Reduced-motion preferences disable decorative animation.

## Structure

| Location                                        | Responsibility                                                |
| ----------------------------------------------- | ------------------------------------------------------------- |
| `src/App.tsx`                                   | View/history state, shared dialogs, world navigation UI       |
| `src/Portfolio.tsx`                             | Portfolio sections, scrolling, project filtering              |
| `src/components/`                               | Project map, project cards, project marks, GOOD interaction   |
| `src/effects/stamp-physics.ts`                  | Spring and confetti motion, independent of React              |
| `src/data.ts`                                   | Project content, identity, screenshots, skill relationships   |
| `src/World.tsx`                                 | Three.js lifecycle, camera, input, movement, projected labels |
| `src/world/`                                    | Room construction and shared scene primitives                 |
| `src/CyberDistrict.ts`, `src/CyberBuildings.ts` | Procedural environment and project landmarks                  |
| `src/HoverShip.ts`, `src/JetExhaust.ts`         | Aircraft geometry and animated exhaust                        |
| `src/navigation.ts`, `src/world-layout.ts`      | Pathfinding, collision checks, shared scenery footprints      |
| `src/WorldAudio.ts`                             | Synthesized footsteps and chimes                              |
| `src/Panels.tsx`, `src/Resume.tsx`              | Case studies, About, Contact, printable résumé                |
| `tests/`, `scripts/check-*.mjs`                 | Unit and browser regression checks                            |

Shared layout lives in `styles.css`, world UI in `experience.css`, portfolio layout in `portfolio.css`, and the common visual theme in `cyberpunk.css`. The stamp owns its interaction styles in `components/good-stamp.css`.

## Design decisions

- **React for UI, Three.js for the scene.** Frame-by-frame movement updates scene objects directly rather than setting React state every frame. React handles dialogs, navigation, and user-facing progress.
- **A lightweight direct portfolio route.** The world is lazy-loaded. After it has loaded, switching views keeps it mounted and pauses rendering so exploration state survives.
- **Shared navigation footprints.** Visible props and collision geometry read the same layout data. A grid-based A* search routes around obstacles; swept checks prevent movement through thin rails. Bridge height follows the same surface function used for movement.
- **Procedural assets.** Buildings, the robot, aircraft, and room furnishings are generated from geometry. Repeated windows and scenery use instancing. This avoids an external model pipeline, at the cost of more geometry construction code.
- **Explicit resource cleanup.** Scene geometry, materials, textures, postprocessing, input listeners, and audio are released on unmount. Late image loads dispose their textures when the scene has already been destroyed.
- **Fallbacks and motion preferences.** Failed WebGL initialization exposes readable project stories. Hidden tabs and modal dialogs pause world rendering. Particle animation stops on unmount, when the tab is hidden, or when reduced motion is enabled.

## Validation

```sh
npm run check           # formatting, unit tests, TypeScript, production build
npm run format          # format source files
```

Browser checks require a running development server and Chromium:

```sh
npx playwright install chromium
npm run test:portfolio
npm run test:browser
npm run test:collisions
npm run test:i18n
```

The scripts prefer Playwright's Chromium and fall back to installed Chrome. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use another Chromium executable, or `PORTFOLIO_BASE_URL` to test another local server. Screenshots go to the ignored `test-results/` directory.

Unit tests cover collision boundaries, entrance and collectible reachability, bridge movement, frame-rate-independent effect motion, repeat-click bounds, and project asset integrity. Browser checks cover portfolio interactions, keyboard and mouse navigation, all four rooms, mobile layouts, dialogs, print styles, reduced motion, and the WebGL fallback. GitHub Actions runs `npm run check` on pushes and pull requests.

## Limits and next steps

The 3D view is the heavier experience and still needs performance profiling on physical mobile devices. Its Three.js chunk is loaded only when entering the world. Automated viewport checks do not replace device testing.

Project screenshots show the original products, including their original languages. The portfolio copy is available in English and Korean. Client work is presented as case studies, not as source code. A résumé can be printed or saved as PDF; there is no separate pre-generated CV download. Exploration progress lasts for the current session.
