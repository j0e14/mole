## 2.13 Visual edition

Open Strata.html locally in a current desktop browser. Project.html is the English project page. The separately distributed Strata-2.13-Visual.html is the same executable. No remote models, fonts, textures, accounts or runtime downloads are required.

This edition retains the method-specific 2.13 simulation and tests. It adds time-dependent directional lighting, atmospheric depth, road markings, different facades and rooftop services, visible site facilities, workwear and clearer labels. Follow crew or hover near the currently active crew for its equipment tag. Use the timeline to compare the construction phase with handover. The reference guide also uses an eased camera.

The surrounding streets, windows, vehicle details, lighting and shadows are illustrative context. They are not additional measured receptors, mapped traffic routes, a solar study or new inputs to the verifier. Custom plots may intersect the illustrative scenery. Lighting follows the scenario clock and night setting, without astronomical calibration. A depth-buffered software renderer supports the construction sequence when WebGL2 is unavailable. It has simplified edges and lighting, and playback can slow down on large sites. Reference views have their own rendering fallback.

### Reproduce the numerical checks

In the extracted source folder use Node 24.24.0, with no npm installation for these tests.

```sh
node --import ./offline.mjs --test test.mjs phase1.test.mjs patch26.test.mjs patch27.test.mjs field.test.mjs ops.test.mjs yard.test.mjs assurance.test.mjs catalog.test.mjs
node --import ./offline.mjs --test method.test.mjs
node --import ./offline.mjs measure.mjs
```

The first suite passed 131/131 and the method suite passed 14/14. See TEST-RESULTS.txt and VISUAL-REVIEW.md. Open the source HTML directly to run the distributed build. For this snapshot, standalone.cjs used the local Babel transform in Playwright 1.62.1 to compile the modules. Run node standalone.cjs with that package installed or set BABEL_BUNDLE to the absolute path of its lib/transform/babelBundle.js file. It uses locally bundled React runtime code from Strata 2.10, the supplied 2.13 offline dependencies and a local SVG box projection adapter for the impact lab. The original Vite project configuration remains available. Neither the Vite build nor type checking was verified in this release. Older sections below describe the original releases and reference mode.

OpenAI ChatGPT and Codex assisted with implementation, visual debugging, regression checks and writing. A user-supplied Gemini critique informed test cases. The project owner credits Muse for earlier review. No live AI generation is represented by the sample reviews.
