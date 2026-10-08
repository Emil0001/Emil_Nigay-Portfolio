# Little Elsewhere — Emil Nigay's portfolio

A portfolio with two complementary views: an explorable 3D neighborhood and a bold, playful portfolio with an interactive project map. Both share the same verified project case studies.

## Run locally

Requires Node.js 22.18+ (tested with Node.js 24).

```sh
npm install
npm run dev -- --port 5173
```

Open http://127.0.0.1:5173.

Open http://127.0.0.1:5173/?view=portfolio for Portfolio mode directly. This link loads without the 3D engine or WebGL.

```sh
npm run build
npm run preview
```

The production output is `dist/`. It can be hosted as a static website. No database or environment variables are needed.

## Controls

- **View portfolio →** in the world header opens Portfolio mode; **Back to world** returns to the island. Browser Back and Forward support both modes.
- Portfolio mode includes an interactive connected project map, skill filters, project screenshots, roles, contributions, experience, and direct contact links.
- Hover or focus a map project for a live preview; choose a skill below the map to light up related projects and filter the work below.
- Project screenshot galleries can be browsed directly on the page, using their arrow buttons or Left/Right when the image is focused.
- The GOOD stamp has a small click surprise. A reading-progress line and subtle card entrances follow your exploration; reduced-motion preferences disable the extra movement.
- The Résumé panel has a **Print / save as PDF** action using the browser's print dialog.

- Click the ground to walk. The character finds a route around buildings.
- Click a building or its name to walk to its door. Its project information opens automatically upon arrival; close it to explore the 3D room.
- Drag to orbit. Scroll or use the + / − buttons to zoom.
- WASD / arrow keys also move the character, relative to the camera.
- Click an exhibit or the project-story button to open the full case study.
- Click the gold exit marker, Back outside, or press Escape to leave a room.
- Press E near an entrance to enter, or inside a room to read its project story.
- Find five golden sparks around the island. Collecting each plants a little flower.
- The musical-note button enables synthesized footsteps and chimes. Sound starts muted.
- The island has approximately 68% more land than the original layout, with an outer trail. The camera follows movement gently; Island overview restores the full view.
- Destinations offers direct navigation; About and Contact remain available throughout.

## Content and architecture

- `src/data.ts`: identity, public links, project copy, roles, dates, and image references.
- `src/World.tsx`: Three.js scene, procedural architecture, project-room interiors, lighting, movement, and pointer interaction.
- `src/Garden.ts`: original tiled pavilion roof, timber details, lanterns, instanced foliage, wind, petals.
- `src/WorldAudio.ts`: opt-in synthesized footsteps and interaction chimes.
- `src/navigation.ts`: pathfinding, swept collision checks, keyboard sliding, and bridge height.
- `src/world-layout.ts`: shared scenery positions and collision footprints, including room furniture.
- `src/App.tsx`: game interface, destination navigation, modal state, and discovery progress.
- `src/Portfolio.tsx` and `src/portfolio.css`: responsive workshop view, interactive connected project map, project modules, skill filters, and section navigation.
- `src/Resume.tsx` and `src/resume.css`: a factual résumé view with print formatting. Portfolio mode uses oversized poster typography, colorful project panels, a connected hero map, and larger body text.
- `src/Panels.tsx`: readable project stories, About, and Contact.
- `src/experience.css`: full-screen game layout and responsive interface.
- `src/styles.css`: shared UI and project-story styling.
- `public/projects/`: real project screenshots extracted from the supplied PDF, plus a capture of Rinae's public homepage.

The buildings, island, character, airship, windmill, plants, and interiors are original procedural geometry. No third-party 3D models or portfolio template are used. Typefaces are DM Sans and DM Serif Display, loaded from Google Fonts with system fallbacks.

Employment dates and role names follow the newer résumé screenshot. Rinae feature descriptions follow the supplied résumé and public homepage. There are no invented business metrics or client outcomes. FineTeacher and Wiki Security have no live-project button because an exact public project URL was not supplied. The public Glotr site may differ from the historical screenshots.

The résumé can be viewed and printed or saved as PDF; a separate pre-generated CV download has not been added. Exploration progress is session-only and stays available when changing modes in the same session. Screenshots of the original products retain their original languages; portfolio copy is English.

## Validation

```sh
npm test
npm run test:browser
node scripts/check-collisions.mjs
node scripts/check-portfolio.mjs
```

Browser checks expect the development server at port 5173 and Google Chrome at the standard Windows installation path. They exercise mouse and keyboard movement, all four room-entry flows, project galleries, contact copying, mobile layout, reduced-motion mode, and the non-WebGL fallback. Screenshots are saved to `test-results/`.

The world is lazy-loaded; opening Portfolio mode directly does not request Three.js. After the world has loaded, switching modes keeps it mounted and pauses rendering, preserving the island's state. Geometry, textures, listeners, and renderer resources are disposed on unmount. Rendering also pauses in hidden tabs and behind modal interfaces. Shadow updates are throttled while walking. Reduced-motion preferences disable ambient animation and camera damping.

## Next production steps

Review the wording and employment dates, add a downloadable current résumé, choose a domain, and test the scene on the specific mobile devices you want to support. No site has been published or connected to an external service.
