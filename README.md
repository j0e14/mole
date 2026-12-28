# Mole — AI proposes, physics and process push back

Mole (developed as Strata; this snapshot is Strata 2.13 Visual) is a pre-flight
verifier for construction and manufacturing plans: an AI proposes a design or
sequence, and a deterministic verifier checks it against material properties,
physics, process flow and constraints, rejecting proposals with stated reasons
instead of accepting them on confidence. Open `Mole.html` locally in a current
desktop browser — it is a single self-contained file with no runtime downloads.

> **GenHacks submission note:** The GenHacks submission version is v2.12 as
> of 2026-12-26 (deadline 2026-12-26 17:00 ET); the demo video shows the
> 2.13V screen. The Visual update in this repository (lighting, shadows and
> night mode) was added on 2026-12-29, after the deadline, and is not part
> of the GenHacks submission. Please evaluate the submission as described on
> Devpost.

## Roles and AI disclosure

- **Jou Iguchi (project owner):** set the theme and requirements, decided which
  audit findings to adopt or reject, ran acceptance judgement on each version,
  and held the standards that were not compromised (field perspective,
  practical usability, honest unknowns). Implementation ingenuity is not
  claimed as the owner's own work.
- **AI tools used:** ChatGPT and Codex (implementation, visual debugging,
  regression checks, writing), Gemini (independent code audits whose findings
  drove test cases and the lighting rework), and Muse / 料理長 (acceptance
  verification, audit triage, submission and repository preparation). No live
  AI generation is represented by the sample reviews.

## 2.13 Visual update

- Real lighting in the shader (`light.ts`): face normals derived from screen-
  space derivatives, time-dependent sun direction and colour, hemisphere fill,
  distance fog, and a 1280x1280 shadow map with PCF soft shadows — replacing
  the previous unlit flat-colour rendering.
- Night mode with lit windows, site lighting pools and blue ambient light
  instead of a flat dark overlay; road markings, varied facades and rooftop
  services, visible site facilities and workwear, clearer labels.
- Method-specific construction sequences for 8 work types (19-131 tasks),
  four-value verdicts (Accepted / Conditional / Unknown / Rejected; Unknown
  never falls through to acceptance), and the AI review loop are retained.
- Tests: 145/145 passing (131 core + 14 method), verified offline with
  `node --import ./offline.mjs --test ...` (see below). Type checking and the
  Vite build were also verified for this snapshot.
- Sample coordinates in `samples/site.geojson` are fictional.

## License

All rights reserved; viewing and evaluation only. See `LICENSE`.
Third-party components remain under their own licenses (`THIRD_PARTY.txt`).

---

## 2.13 Visual edition

Open Mole.html (the same executable as Strata.html in the source snapshot) locally in a current desktop browser. Project.html is the English project page. The separately distributed Strata-2.13-Visual.html is the same executable. No remote models, fonts, textures, accounts or runtime downloads are required.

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


A local React + TypeScript workbench for testing proposed design changes against explicit assumptions. The construction and PCB scenarios share material metadata, a dependency scheduler, input bounds, a deterministic result contract, review and evidence storage.

**Research demonstration only.** All sites, screening thresholds, material cards and process coefficients are synthetic. Results compare assumptions. They cannot establish real damage, safety, regulatory compliance, design capacity, yield or fitness for production. No survey, laboratory, field or manufacturer measurements have been imported.

## v2.13 · Method-specific construction

Open **Strata.html** locally. Construction sequence is the initial screen. Select a site at the top or use **Site builder** to change geometry. The initial cursor previews one characteristic operation. Use ↤ to rewind and Play to run through the site. Click a task, drag the time slider, orbit in 3D, use Plan or Follow crew. At 1× a typical operation takes five screen seconds. The slider uses worked minutes and skips overnight gaps. The temporary-state panel counts calendar minutes, including shift gaps.

**日本語**　上の工種を選び、左の工程をクリック。スマホでは工程一覧が下にあります。「確認記録」を未確認または不適合に変えると当該工程の終端で後続が止まります。「デモ仮定」で戻せます。これは記録の有無を試す操作です。実際の確認を証明する機能はありません。風速・班数・所要分・開始下限は入力後 Enter またはフォーカス移動で反映。施工画面での保存と読込は工種固有の工程用です。工種切替はタブ内の状態を保存します。現場ビルダーから新規生成する前に編集案を保存してください。

| Method | Default repeat units | Tasks | Temporary state to review |
|---|---:|---:|---|
| RC | 4 floors | 34 | Shoring through form removal, including a strength check |
| Steel | 18 floors | 102 | Temporary connections through final bolt tension |
| Timber | 2 floors | 19 | Posts until shear braces are attached |
| Hall | 6 bays | 35 | Standing columns through roof bracing |
| Bridge | 3 spans | 22 | Main girders before cross-frame connection |
| Road | 4 sections | 28 | Milled surface through cooling check |
| Demolition | 5 floors, descending | 37 | Slab breakup through debris removal |
| Shield | 30 rings | 131 | Advance through tail-void grouting |

### Reproduction and model cards

- **Programme**. methods.json contains the work breakdown, tools, trade descriptions, source proxies, minutes and gate prompts. One shared generator expands before / repeat / after lists. A plus sign groups eligible parallel trades. All predecessors must finish before the next group. One slot per named machine type and one available crew per job. Repeats use floors or ceil(length / nominal pitch), with equal segments. Pitch assumptions in metres are 6 for hall, 16 for bridge, 15 for road and 1.5 for shield. Changing 2 to 3 timber floors adds 4 operations. RC and steel service work can overlap partitions. No automatic resource optimisation.
- **Time**. Earliest start, duration and crew availability are in worked minutes. Duration defaults are task minutes times 0.55 + 0.45√(area/reference area), except fixed survey/test times. Area is normalised by 140 m² or one pitch × 9 m. Pit and shaft times also use 0.7 + 0.15 × depth in metres. Durations are compressed planning examples, including the strength check. Do not infer curing time, production capacity or permitted stripping time. A run stores integer durations 1–10,080 min and earliest starts 0–525,600 min. Calendar estimates assume recurring shifts and no holiday scheduling.
- **Open-state audit**. Each row above defines an opening task and the release task in the same unit. Off-shift minutes = release finish − opening start − worked interval, all in minutes. A positive gap calls for handoff review. It is a scheduling flag, with no structural failure probability. At the default bridge the first pair spans 1,165 minutes, including 960 off shift. Modifying a duration can change that interval. The tasks themselves use illustrative records. Missing evidence → Unknown, failed check → Rejected. The gate holds the full construction playback at that task's end. Returning to assumed data still leaves the plan conditional. The separate 10 m/s illustrative hold starts before high work or lifting. Full-plan projections and remaining flags are retained when progress is held. Numeric labels for peak refer to the shared whole-site screening envelope.
- **Response**. One shared solve/schedule pipeline feeds the same material equations, exposure integrator, off-site limits, field audit and proposal rerun. Technical units and models for the original engine are below. Task source power is a dimensionless illustrative index. Hoists and traffic multiply by 1 + stock mass / 150,000 kg. Dust is integrated power × preset dust coefficient in index·min. The cursor uses site-centred sources, elapsed duty and the mean installed fraction of a representative placement operation (removed fraction reversed for demolition) for ground loading. The stockyard load envelope remains a separate peak case. A crane-free programme omits lifting reach checks. The uncertainty band is a sensitivity assumption for responses, not a confidence interval for hazards or work times.
- **Graphics**. The 3D and plan views share the same phase state, generated coordinates, articulated equipment and scripted crew gestures. The scene highlights representative work fronts, with a cutaway for the shield. It does not resolve full worker biomechanics, actual exclusion distances, a validated load path, machine logistics or collision-free routes. Lifting envelopes in the common physical review use reference cranes and assumed routes, not the illustrated moving boom. Real concrete hardening, temporary stability, face pressure, grouting effectiveness, demolition engineering, asbestos testing and geotechnical behaviour require separate evidence. The route graphics and coefficients are uncalibrated. The 8 methods are illustrative choices, not site-specific construction instructions.
- **Storage & compatibility**. Save / Load in Construction sequence uses Strata/method/1 with design, seed, task overrides, record exceptions and cursor. Select AI review here to test the two offline proposals against that programme. The samples change common stock/support and barrier inputs. Analysis & PCB opens the original comparison workspace. Its 16-stage timeline, detailed hazard maps, site board, manual AI packet, 90-second guide, and legacy project files use the v2.12 reference schedule. They share design inputs, not the new task overrides or gates. Use Construction sequence to return. Builder Open site generates a new programme and replaces the in-memory draft for that template. Builder Save draft/Restore uses the legacy site format. The historical figures and instructions below refer to those reference runs only.
- **Checks**. Run `node --import ./offline.mjs --test *.test.mjs test.mjs` with Node 26 from the extracted root. The archive includes the offline resolver, 131 older tests, 14 new cases, test output and source. Use npm install, npm run check and npm run standalone for a source build. The browser check included a 390×844 viewport, all eight method selections, a missing record, bridge review and a changed timber floor count. Physical devices and surveyed works were not tested.
- **AI disclosure**. OpenAI ChatGPT/Codex assisted with programming, bilingual copy, example procedures and tests. The previous user-provided Gemini review informed the design. No live model connection is included.

### Method references

Reviewed December 24, 2026. The links support terminology and selected construction relationships. Equipment allocation, crew movement, sequencing assumptions, segment sizes, release rules, rates and all example values are Strata assumptions. These are not legal presets.

- [JSCE, bridge decks](https://committees.jsce.or.jp/struct/system/files/R5.3_hashi_tebiki%20%285%29.pdf#page=106)
- [MLIT, shield segments and backfill](https://www.qsr.mlit.go.jp/kakoku/works/road/touzai/pdf/kudarisen_setumeikai_231014.pdf#page=15)
- [MLIT, road resurfacing flow](https://www.qsr.mlit.go.jp/kakoku/works/road/touzai/pdf/kudarisen_setumeikai_231015.pdf#page=43)
- [MLIT, demolition specifications](https://www.mlit.go.jp/common/001472934.pdf#page=17)
- [MLIT, formwork and shoring checks](https://www.cgr.mlit.go.jp/ctc/pdf/technology/concrete/check.pdf#page=21)
- [MHLW, timber framing terminology](https://www.mhlw.go.jp/bunya/nouryoku/gaikoku/dl/3-5.pdf#page=6)

## 2.12 · Reference mode · One engine, eight sites

Choose **Site builder**, a structure, context, parcel, season and shift. Adjust dimensions, wind and rain, then Open site or play the 90-second guide. A generated draft is a new plan. **Resume edits** recalls the last in-memory state per template when switching sites. Save current exports the active design and schedule. Save draft exports the regenerated preview. Restore accepts the versioned project JSON files in samples/plan-1.json through plan-8.json. Replay seed regenerates the original random draw. Save the complete JSON to preserve later edits. Site board has its own export for surveyed points, progress and notes. The background image itself is not included.

**日本語**　現場ビルダー → 工種と条件を選択 → この現場を開く → AI検証デモ。配置図・図面・GeoJSON・企画書は開いた後に「図面」側から読み込みます。GeoJSONで原点がない場合、role=lot の外接矩形の中心を使います。現場ごとの手編集は「前回の編集を復元」で呼び戻し、再起動前に「現在案を保存」してください。試算の範囲外や資料の矛盾は不明です。

| Site | Main work | Checks to inspect |
|---|---|---|
| RC apartments | RC casting | Pipe settlement, boundary levels |
| Steel tower | Erection and bracing | Lift chart, wind and fall reach |
| Timber house | Ground screws and carpentry | Neighbour disturbance, school route |
| Industrial hall | Truss erection | Vehicle turning, simultaneous lifts |
| Bridge | Piers, bearings, launch, deck | Traffic, clearance and river review |
| Road renewal | Mill, grade, pave, roll | Night limits, deliveries and traffic |
| Demolition | Strip, dismantle, sort and haul | Dust, vibration and survey status |
| Tunnel | Shaft, shield, bore and lining | Subsidence proxy and groundwater review |

Three default sites side by side, seed 42. Numbers below are deterministic outputs of the synthetic model. Duration uses compressed minutes. A fixed sample widens the pad and adds a screen. A smaller pressure does not clear the other checks.

| Metric | RC apartments | Bridge | Road renewal |
|---|---:|---:|---:|
| Baseline minutes | 225 | 301 | 295 |
| Pad kPa, original → revised | 88.7 → 68.2 | 147.9 → 113.7 | 173.7 → 133.6 |
| Estimated kg CO₂e | 27.8 → 32.3 | 48.6 → 53.1 | 72.5 → 76.9 |
| Flag count | 19 → 17 | 17 → 17 | 22 → 20 |

### Structure and limits

- catalog.json contains shared stage definitions and eight template records. template.schema.json documents one record. catalog.ts checks the stage-slot contracts at runtime. Use the same 16 indexed roles and precedence graph to substitute operations, resources, source multipliers and durations. The sequence array is indexed by role, plan.order contains execution priority. The current UI imports site instances tied to the catalog. Adding arbitrary new stage graphs or entirely new geometries requires source changes.
- generate.ts produces inputs for the same solve, schedule, motion, fieldAudit and rerun functions. Seasonal scenarios affect assumed WBGT and road temperature. District controls move receptors and modify occupancy, road width or night limits. A seed selects a parameter combination and offsets. New seed chooses a random seed, then all draws are deterministic. A regenerated site can still fail review. Edited proposals are never sent to a network.
- Core screens remain on across every template to avoid silent omissions. Additional concrete, survey, containment and groundwater checks depend on template and context. River and groundwater flags request evidence only. No water-quality prediction, groundwater solver, asbestos clearance, tunnel lining analysis, verified crane chart, live weather or legal compliance. The default demolition record is explicitly simulated. Set it to Unknown for missing evidence. The example pipe crosses the pit and the synthetic trial and witness inputs remain assumptions.
- Construction phases retain common staging and lifting equipment even for road and tunnel work. Linear structures, trusses and removal use distinct geometry and progress, with schematic tools and workers. Bridge and road loads are nominal equivalent pressures, not an erection analysis. The pit and distributed loads remain simplified. Full temporary works stability, flexible dependencies and real sensor commissioning remain outside this version.
- Site package imports, checked() and proposal admission enforce bounds. Legacy low-level solve() retains normalization for old callers and rejects designated unsupported raw values at proposal review. A rejected numeric edit leaves the last valid plan visible. A status is not a permit. Model cards check declared unit expressions, not source code dimensional inference. Primary decisions and controls support Japanese. Some specialist labels, formulas and the requested English tour remain in English.
- Verification on Node 26 includes the original 109, nine audit cases and thirteen catalog cases. Run the offline command below. Use node benchmark.mjs to regenerate the eight samples. The in-app browser was used to check the bridge, road, Japanese interface, restoration of a 41-piece bridge plan, sample rejection, revision, sensitivity and narrow layouts. The optional Playwright Chrome launcher could not start in the sandbox. The browser exercise did not exhaust every view or run the full tour in real time.

## 2.11 · Audit a proposal

Select **90s guide** in construction for an offline sample with eight timed English captions. Pause or scrub, then Take control to inspect the selected plan. The rejected proposal is simulated only for comparison and cannot be adopted. Open **Verifier** for Conditions, Sensitivity, Without verifier, Model cards or Field CSV. In Japanese use 検証と前提 → 入力条件. Try changing excavation to 2 m over the default pipe, then inspect in 3D. Compare the trial-pit setting and the witness reminder. The excavation overlay shows the planned full-depth clearance, not a surveyed location.

- Model statuses are Unknown, Rejected, Conditional and Accepted. Missing or conflicting evidence and invalid inputs in checked runs are Unknown. This distribution uses estimated inputs and cannot grant unconditional acceptance. Hard blocks apply to proposed revisions. Forecasts can still be replayed as hypothetical examples. Domain errors retain the previous valid edit. Legacy solve() sanitizes numeric extremes for compatibility, use checked() at new data boundaries. Ordinary sensitivity uses ±20% response, near selected upper limits ±35%. The tornado holds the original target and metric fixed. Counts and kg round to whole inputs. A missing wall stays absent. No statistical inference.
- Synthetic C1/auxiliary static chart in assurance.ts assumes full extension. Interpolate at maximum trolley radius. Never substitute for a machine chart. Single pad reaction assumes 60% of 200 kN plus payload weight. Wet capacity multiplier 1/(1+0.015R), R in mm/h. Two sling legs, angle above horizontal and support half-spacing a. T = mg (1+e/a)/(2 sin θ). No sling dynamics. The crew check demands one qualified person per simultaneous lift for each role. Excavator sweep is an assumed 5 m disk against a line segment. Truck turn is a width/apron screen, not a steering solution. Concrete time is an editable elapsed interval and 90 min is a project assumption.
- Pit settlement uses 5, 3, 1.5 or 0.3 mm/m depth for clay, sand, gravel or rock, scaled by shoring and rain, decaying with distance from a rectangular pit. Centreline location band ±0.6 m, ±0.1 m after a trial pit. These are estimates. No groundwater or collapse analysis.
- Enter adjusted WBGT including clothing. Moderate and high workload references use MHLW table 1-1, https://www.mhlw.go.jp/content/11303000/001412263.pdf#page=9 checked 2026-12-24. Hold above the selected value is our model policy. No legal preset. Day zero and working hours are configurable. Quiet profiles for home, school, hospital, nursery and elder care adjust pressure and velocity limits by 1, .9, .75, .8 and .85. Hours and 80% alerts are illustrative. Two school windows each last one hour. No probability of complaints. A source level at 1 m is distinct from boundary and receiver estimates.
- Cards in trust.ts verify declared dimensional expressions, not a proof of the TypeScript implementation. Priority is capped relative severity (hard gate 5, generic 2) × assumed head count (4,12,6,2,10,8 or site staff) × irreversibility (3 for selected critical modes, otherwise 1). Does not change acceptance. Calibration estimates error, never silently changes thresholds.
- Offline tests below include the original 109. Node 26, Vite, TypeScript and React markup checks used locally. Optional browser script ui.mjs requires Playwright and Chrome. AI tooling is disclosed below. No real project sign-off or permitting function.

## 2.10 · Where should we put the stock?

**日本語**　都市工事 → 現場ボード → 配置・搬入 → 両方。ヤード X を −4 から −8 に変え、入力欄を離れます。荷下ろしとクレーン搬送を順に選び、平面図と3Dで軌跡を確認します。変更前後の比較はボードを開いた時点が基準です。旧版の現場ボードJSONを読み込むと、設定欄にあったヤード位置と寸法を引き継ぎます。カスタム案に反映する前に、追加された警告と解消された警告を両方確認してください。

In Urban construction, open Site board → Layout → Both. Leave Z at 3 m and change Yard X. Blur the field to commit the trial. Jump between unloading and transfer. The two traces show the planned trolley projection, with swing evaluated separately. The board compares against the plan at entry.

| Default synthetic project | X = −4 m | X = −8 m |
|---|---:|---:|
| C1 radius to stock centre | 9.06 m | 13.04 m |
| Peak added stress at the pipe | 85.30 kPa | 52.81 kPa |
| Modelled fall reach | 10.47 m | 11.74 m |

The same mass bears on the same area. The ground load moves farther from the representative pipe. A longer transfer can increase the estimated reach even as pipe stress drops below the illustrative 66.67 kPa limit. At X = −14 m the required 19.03 m exceeds the 17 m jib. The preview clips the path to the envelope and both application and AI rerun are blocked. The lot test checks the whole axis-aligned stock rectangle including re-entrant edges. The 1.5 m inner limit and optional 2.55–4.71 rad slew sector are model assumptions.

C1 uses the same polar trolley legs in the timeline and lift model. Each leg has a cosine speed profile and duration at least max(4 s, π hypot(ΔR, Rmax Δθ)/(2v)), rounded up to a 1/120 s step. The scheduler reserves time for the assigned lifts. With an imported one-minute nominal transfer the minimum scheduled slot goes from 4 to 5 min in this example. Longer slots may absorb the change. The release-speed screen uses the larger of the input and peak simulated horizontal load speeds on the two legs. This envelope is an estimate, not a predicted impact point.

Scope is the representative primary lift, with a shared stock count. Auxiliary lifts retain their independent paths. There is no automatic hand-off planning, surveyed rigging geometry, continuous collision guarantee or field validation. Never issue a work permit from these results.

## Run

Open Strata.html in a current desktop browser. The single file embeds the production bundle and CSS. No credentials or internet connection are needed for the example. For hosting, serve dist/ at any static path. The English project page is Project.html alongside Strata.html.

For source work use Node 26 and npm 11. In the extracted project folder run:

```sh
npm install
npm run dev
npm run check
npm test
npm run standalone
```

The last command builds dist/, writes outputs/Strata.html and checks initial React markup plus inline JavaScript syntax. Node runs the tests with native TypeScript stripping. The standalone was built with local Vite dependencies. Clean online installation and availability of these exact registry versions were not verified. If needed install mutually compatible Vite 8, React 19, react-dom 19 and corresponding type packages. No private registry, login, campaign or key is required by the app.

## v2.9 · Site board / 現場ボード

Open Urban construction → Site board → Both. The wide layout starts with a synchronized 3D view and plan. Phones start in 3D and stack both views on request. The main simulation, AI workflow, Evidence and PCB scenario remain available outside the board. WebGL 2 is required for the board's 3D and worker cameras. The plan remains usable independently.

**日本語の操作**　都市工事 → 現場ボード → 両方。干渉・KYの行を押すと、その注意点を最初に検出した時刻と位置を両方に表示します。3Dは指で回転し、＋と−で拡縮。「回転」を押すと移動モードになります。配置・搬入では平面図の＋印をドラッグするか数値を入力。工程・取込の実績は、時刻を合わせてから入力します。「戻す」は直近の変更を取り消します。「カスタム案に反映」で本体へ、現場ボードのJSONで地物・時刻・工程・メモ・実績も保存できます。×は編集を破棄します。現場の安全判断・作業許可には使用できません。

1. **Conflicts.** Select a flag to pause at the first sampled encounter and locate it in plan and 3D. Drag 3D to orbit or toggle pan, then zoom or reset. Worker view follows the modeled path at 1.6 m eye height. Use the three sliders for position, yaw and pitch. The board highlights possible pedestrian overlap, load, wire, support and scaffold conflicts. Height and excavation reminders are task triggers. The original main screen retains impact layers and detailed target diagnostics.
2. **Layout.** Move the yard, walkway and overhead line using the plan handles or enter metres. Scan the stock peak, crossing times and turn limits. In the example, five vehicles every 3 min with 6 min service generate two waiting vehicles (20 m) and 30 vehicle-min of delay. A 7 min headway removes that queue but leaves a 34 min operation in a 17 min slot. Extend delivery sizes the nominal duration with the live scheduler and moves completion from D1 +3:31 to D1 +3:48. Undo restores the earlier plan.
3. **What-if.** Select a task, delay, absent workers, relief crews and rates. Compare the current, trial and additional-crew plans. Stage a trial before applying it. Under the default rates a three-day slab postponement plus two absences produces D4 +4:11 and JPY 370,583. Adding a crew produces D4 +3:21 and JPY 367,292. These are illustrative costs for the listed items and change with assumptions.
4. **Schedule & files.** Select an observation time, enter a reported percentage, and compare it to modeled progress at that same time. Blanks stay unknown. Each task keeps one latest observation. Revisions recompute the comparison without changing reports or automatically rewriting dates. Edit earliest starts or durations, save locally or back up as board JSON. The board's undo history holds ten changes. Local storage is one draft on the current browser origin. Export before switching projects or clearing browser data. Board JSON preserves more information than the legacy design JSON.
5. **Share.** Add briefing notes, set a time, inspect target values and enter solar angles. Print to PDF, or download a read-only HTML snapshot from the standalone build. A brief URL embeds a compressed snapshot in the fragment on a hosted deployment, up to 8,000 characters. A localhost URL only works on the same host. Offline recipients should receive the HTML. These are static snapshots with no account, access control, synchronization or encryption. They include the site, rates, schedule, reported progress, survey subset and notes. Share only with authorized recipients. No data is automatically sent to others.

### Data contracts and limitations

- Try samples/site29.xlsx and samples/site29.json separately. XLSX reads sheet1 XML values with shared and inline strings. CSV/TSV supports simple delimited rows. Export the template for IDs 1–16, start_min (0–525600) and duration_min (1–720). Names may be Japanese or English. Partial rows update by ID or known name. Full row order sets scheduling priority subject to dependencies. Use values in minutes, no Excel dates, macros, formula cells or visual Gantt decoding. Actual reports use board JSON. The draft preview leaves the current plan intact until staged.
- Use local east/north/height, subtract the entered east/north origin and apply metres per unit. North maps to negative Z. There is no automatic coordinate reference transformation. Supported geometry uses local coordinates within ±500 m. ASCII DXF accepts straight LINE or LWPOLYLINE entities on LOT, ROAD, PIPE (one each) and BUILDING (polygon, thickness or 9 m default). IFC STEP supports a narrow subset of placed vertical rectangular extrusions, treated as obstacles from ground to top. Existing mesh buildings are retained when appending geometry. Up to 64 solids and 80 vertices per building. Unsupported objects can be skipped. Check against the original drawings. No general BIM, solids boolean, DWG or arbitrary IFC support.
- XYZ, ASCII PLY with XYZ first and uncompressed LAS reduce to the highest observation per 1 m cell, retaining up to 1,600 highest cells relative to the lowest included point. They are plan markers and samples for vehicle and crane checks, not a connected 3D surface. File size cap 40 MB. Use trusted, trimmed inputs.
- D1 starts at minute zero. Each day has a single working shift and no holiday calendar. Resource waits use working time after dependency and requested release plus crane coordination. The diamond marks jobs whose one-minute extension moves handover under current resource ordering. This is local sensitivity, not exhaustive schedule optimization. Strong wind caps execution. Planned totals past a stop are hypothetical.
- A nominal trade crew has three people. Absences and relief adjust manual durations inversely across the plan. Remaining headcount rounds up to crew slots for scheduling. Charge actual trade headcount once over the union of manual intervals, other equipment operator time by concurrent units, two supervisors through working hours, plus optional paid standby on postponement. Crane hire uses elapsed days rounded up, scaffold rent uses occupied days rounded up. Board costs are separate from the main estimate. No payroll, productivity calibration, contract rates, true earned value or material procurement model.
- One representative vehicle follows a rounded polyline in and reverses out. Queue demand uses 12 t equivalent loads, deterministic headways and a single service point. Gate width and slope are scalar checks. There is no steering solver, multi-point turn search, measured gradient or neighborhood traffic network. Yard fit uses aligned rectangular stacks in the better of two orientations. Support width is a square envelope. Equipment profiles, human routes and fall footprints are approximations. The board uses its own logistics overlays. Since 2.12, moving the yard updates the main crane path and stock load. Moving the lane still only affects the logistics analysis. Verify against rigging drawings independently.
- Discrete samples may miss contacts. Flag windows group the first and last sample per task, type and detail, and can span gaps. Flat-ground shadow polygons use manual angles in the shared plan. No solar ephemeris, VR headset mode, fall dynamics for people, soil failure prediction, automatic site measurements or legal compliance checks. No validation of five-minute adoption, glove operation, sunlight readability or real-site safety has been performed.

### Offline verification

With Node 24.24.0 or 26 run the following inside the unzipped directory, without npm install. The local resolver loads included third-party test dependencies. For source builds use the npm steps above.

```sh
node --import ./offline.mjs --test test.mjs phase1.test.mjs patch26.test.mjs patch27.test.mjs field.test.mjs ops.test.mjs yard.test.mjs assurance.test.mjs catalog.test.mjs method.test.mjs
```

See TEST-RESULTS.txt and THIRD_PARTY.txt. The 2.9 browser review covered 3D, plan and paired views, jumping to a flagged overlap, worker camera, numerical headway changes, extending the delivery slot, schedule import and undo, staffing cost, progress comparison and a read-only URL. The phone layout used a simulated 390 px viewport. Actual site files, downstream PDF layout, physical devices and field accuracy remain unverified.

## v2.8 · Work progress and impact rehearsal

Open **Simulate impacts** at the top of Urban construction. A click on an active task follows the work front. Selecting a timeline row starts that task in slow motion. Select Site for the wide view. The displayed percentage weights each of the 16 scheduled tasks by worked duration, including concurrent jobs separately. Quantities, floor counts, worked areas and hammer cycles are estimates from schedule and motion state. No as-built observations are connected.

1. The initial case follows the largest full-run relative response. Select a receptor and response, or start from a metric in the inspector. The first-crossing and peak buttons pause the 3D scene at the sampled time. Click the chart to inspect another point on the current run. The active receptor button reopens the same assessment.
2. Toggle rubber support, a lined steel barrier, expanded gravel support (area capped at 50 m²), one crew, or half speed and height with restricted slew. The two support types are mutually exclusive. The engine reruns the actual loaded design and edited schedule. No AI is involved in this panel. Check changes, time above the assumed limit, triggered tasks, costs, resource caps, new flags and residual flags before making a custom copy. This action replaces the custom slot and logs both designs with the trial. It does not constitute approval. A/B compares a custom design to the default. The trial panel and ledger retain its actual reference.
3. Example at the supplied default settings. Sampled buried pipe vibration during overlapping piling and transfer peaks at 14.79 mm/s at minute 66.1. The assumed rubber response gives 3.07 mm/s. Modeled time above 4.167 mm/s drops from 67 to 0 worked minutes and full-plan flags from 15 to 12. Estimated cost rises from JPY 99,506 to 101,206. In a separate run, adding gravel and increasing pad area from 6 to 12 m² brings additional pipe stress from 85.30 to 42.65 kPa. The pipe ovality proxy drops from 0.95% to 0.47%. The simplified section graphic magnifies the vertical and horizontal change by 20, capped at 64%. The emissions proxy exceeds the comparison budget in this example.
4. Run npm test after installing dependencies. field.test.mjs exercises the 16 camera targets, active stages, receiver availability, trial scope, clock, stop and effect changes. The standalone packager preserves strict module scoping for minified block functions. Browser inspection is still necessary.

### Interpretation limits

The plot uses the existing instant response equations. The horizontal axis normalizes each plan to its own working-time span, excluding closed shifts and truncating at a wind stop. Activity, dust accumulation and material loads are sampled at interval midpoints between job boundaries. Step is at most max(0.2, worked span / 1100) minutes. A sampled exceedance adds that interval to the estimate. Short spikes may be missed. Full-run inspector maxima and limits are separate envelope calculations. Time above a cumulative dust limit is not a dose rate. Fall exposure screens active reach against the minimum route gap, without proving a collision. Conservative uncertainty cases remain in the inspector.

The scenarios share assumed coefficients, including the support-to-vibration coupling. No probability of damage, actual pipe failure, injury, repair expense or field readiness is established. Verify model inputs and physical measurements separately. Work fronts use a schematic 8×8 footprint sweep. Teams, tools, lifts and plant locations are illustrative. They do not implement autonomous navigation, safe separation, site execution instructions, or surveyed worker tracking. Non-contiguous cells and floor transitions may involve jumps.

## v2.7 · Regression notes

After npm install run npm run check, npm test and node audit27.mjs with Node 26. See BEFORE-2.7.txt and AFTER-2.7.txt for reproducible examples. The v2.6 files below are historical.

* C1–C5 spacing drops from 51.86 to 35.47 m after relocation against 37 m required by this model. The frame takes two groups (760 instead of 380 model minutes). Outside masts are flagged, never silently relocated. Parked jibs and actual three-dimensional clearances remain unverified.
* Imported simple footprints participate in the sweep and horizontal drop checks. Land, district & fleet lets C1 use a restricted working sector (2.55–4.71 radians from +X toward +Z, 7 m counterjib). A conservative polygon encloses the sweep across relocation. Auxiliary and pair checks retain full circles. The tangent test now flags Geo 1. Restriction removes that conflict but leaves the boundary and roadway flags. No holes, vertical clearance guarantee or real limiter control.
* C2 with 8 vs 19 m jib previously inherited C1 data. Its own 120 Hz representative loaded stroke now gives 2.09 vs 0.53 m peak sway and 11.55 vs 7.31 m reach. A longer stroke can also take longer. Fleet peak can still be governed by C1. Auxiliary release uses sampled horizontal motion, C1 uses commanded speed. No drive, detailed reeving or fracture validation.
* WebGL uses concave outline triangulation, opaque depth first and sorted translucent faces without depth writes. Vias sit below components. Four triangles cover the L fixture's seven square units. Intersecting transparent faces and 2D fallback order are approximate.
* A/B stops at the earlier normalized interruption (test at minute 17 vs a full 238). Project JSON restores order, start and duration. Applying plain geometry keeps the edited plan. Images are not embedded. Strong wind and unmelted solder block the sample walkthrough at entry and explain why.

## v2.6 checks and assumptions

Run `node --test patch26.test.mjs` and `node audit26.mjs` with Node 26. The before and after measurements are in BEFORE-2.6.txt and AFTER-2.6.txt. The older Phase 1 numbers below are historical.

- Refuse increased above-limit overturning and sliding utilization (wind force / limiting friction). Remaining exceedances, slew conflicts and a relocated mast outside the parcel prevent unconditional acceptance. The initial crane assignment still uses the original mast.
- The packet lists eligible response metrics. Scope and inventory constants are excluded. Derived forecasts must actually move in this rerun. Labels refer to the first target.
- Count a coincident fence intersection at the boundary sensor only. The opening remains unscreened. With two crews, no barrier gives 82.15 dB and a 3 m steel sheet gives 72.13 dB.
- Illustrative acoustic offset in dB = −20 log10(k) for pressure sensitivity k of 0.8 at RC, 0.9 on roads and 1 elsewhere. RC limits are 76.94 and 71.94 dB. These are model assumptions without regulatory authority.
- Count each active source once. Hoist power follows wave size and frame groups including partial waves. The unloading exit has one truck. Integrate simultaneous source power and its square over active minutes only. At minute 60 the day and night noise maps count 599 and 1468 cells. Pipe vibration now peaks at 15.92 mm/s.
- Correcting source power lowers baseline emissions. The previous one-crane example would exceed the unchanged cap. The replacement sample uses 6.6 m², a 2 m plywood screen and one crew. Multiple cranes retain the earlier example.

## Phase 1 · six corrections (v2.5 archive)

With Node 26 in the extracted folder, run `node --test phase1.test.mjs` without installing packages. Run `node audit.mjs` for the numeric comparison. BEFORE.txt records the v2.4 run and AFTER.txt the v2.5 run. Both use seed 42 and default inputs unless stated below. For the complete suite install the packages above. The standalone build writes outputs/Strata.html. Copy it to Strata.html to update the project page launch target.

1. The pipe retains vibration, settlement, differential settlement, potential surface impact reach and added stress. Airborne noise (92.00 dB) and dust (56.79 index-min) are excluded, including in alerts, live readings and comparisons. Its leading ratio is 31.83 / 4.17 mm/s. Site boundary samples the nearest parcel edge to the origin at 1.5 m height, with 85.16 dB and 13.71 mm/s by default. It is one point, not a perimeter maximum. Other targets retain all seven metrics. Unused array slots serialize as null in AI packets.
2. The slew test uses the full swept disc of each boom and follows the primary mast from (5,4) to (9,4) m in the default plan. It flags possible encroachment even if the load never travels there. The loaded-path check uses separate segments per loaded leg, including pendulum samples at 120 Hz and 360 subdivisions per frame or roof stroke. It excludes empty returns. The road network uses the specified half-width, pedestrians a 2 m radius, pipes a surface projection, buildings their receptor points. Clearance changed from 17.00 to 5.28 m for roads and 18.44 to 10.82 m for pedestrians. The 7.25 m reach exceeds only the former of these two. A positive reach above a zero gap counts as an exceedance. For ranking alone, overlaps use 1 + (reach − gap)/reach to avoid division by zero. No vertical clearance, buried impact force or actual crash is inferred.
3. At constant wind ≥10 m/s, playback and seeking stop at the first flagged job. Unloading, transfer, frame, roof, facade, services, fit-out and removal are marked. Above 30 m/s a separate securing and overturning warning appears. At 35 m/s and 30 mm/h rain the stop is minute 17. The 238-minute schedule and full-run estimates remain visible as hypothetical forecasts. No restart under unchanged wind is assumed.
4. The grid and site boundary use the same day/night limits. At minute 60 in a 41×41 mesh, exceedance counts changed from 1139/1139 to 1139/1532 (day/night). Acoustic power ratios increase by 10^0.5. The affected area need not scale by this multiplier.
5. The reflow input now starts at 120 °C. Below the specified 217 °C gate the solder is treated as unmelted and modeled yield is set to zero (160 °C previously gave 91.95%). This is a binary screening assumption. FR-4 stress integrates separate intervals below and above 150 °C, giving 3.513, 3.542 and 3.555 MPa at 149, 150 and 151 °C. PI retains its own modulus.
6. The concrete sample reduces utilization from 263.23% to 240.29%. Residual overload now independently blocks unconditional acceptance and is recorded in the rerun. New or worsening overload is rejected. The previous sensitivity gate still applies. Unmelted solder and a wind stop block a proposed rerun from adoption.

All stop, limit and yield thresholds in this release are scenario assumptions. This application does not establish legal compliance or real-world safety.

## Site replay · 図面と地図

日本語 → 図面・地図・企画書で、企画文や外形図を読み込みます。例は samples/brief.txt と footprint.svg です。地図の中心に 34.68,135.18 を設定して samples/site.geojson を読み込むと、架空の区画・道路・周辺形状を確認できます。寸法、向き、道路、対象位置を照合して「設計を反映して再生」を選びます。完成形へ移動した後もタイムラインから途中へ戻れます。配置の再現にはプロジェクトJSONを保存し、工程を編集した場合は別途記録してください。実測との一致は未検証です。

Plans & map supports a new design from a preset, numeric controls, keyword extraction from Japanese or English plain text, or a cropped closed dark outline on white. An exterior fill reduces the plan to an editable 8×8 occupancy mask. Verify dimensions manually. Annotations, openings, rotations, interior walls and disconnected outlines can produce errors. No OCR, PDF, BIM or DWG parser. Footprints span 4–90 m by 4–90 m, with 1–40 uniform floors. The building is fixed at the local origin.

Use a north-up map centred on the project, set its ground width and click to trace geometry. A coordinate-bearing Maps URL sets the origin only. Short links, tiles, parcel lookup, image road recognition and automatic registration are unsupported. For higher fidelity, supply GeoJSON FeatureCollection [longitude,latitude] with role tags as in samples/site.geojson. Local metres use 111320 m/degree with cosine longitude correction. Use one lot, one road centreline and one pipe line, up to 40 points each. Context buildings use up to 64 outer rings of 80 points each, height or estimated storeys, no courtyards or terrain heights. Context buildings intercept sound and dust rays. The five inspector receptors are separate. Check their locations and nearest road and pipe distances. The project JSON stores numeric design and geometry, excluding underlay pixels and edited schedule. Keep the source map, schedule and version for repeatability. No cadastral accuracy or boundary checks are guaranteed.

Delivery through handover uses 16 compressed tasks. Excavation, footings, slab, frame, roof, facade, services, fit-out and landscaping are representative milestones. The timeline is illustrative and does not estimate actual project days. Equivalent trips = ceil(M/12000). The delivery duration multiplier includes 0.65 + 0.07 × trips. Added tasks scale by footprint, with floor count affecting frame, facade, services and fit-out. Frame pressure = floors × [3.8, 6, 2.1] kPa by structure, reported separately from stock pressure. The frame contributes to settlement and additional stress at the receptors. Site cost in JPY = staff × minutes × 42 + minutes × 110 + pad area × 900 + screen height × screen ID × 3600. CO₂e in kg = 0.12 × dose + 0.04 × minutes + 0.8 × area + 1.5 × screen height × screen ID. Support ID and liner add 850 and 2200 JPY per unit and 0.75 and 1.5 kg CO₂e respectively. These are comparison weights only. Night lowers the illustrative pre-adjustment comparison limit by 5 dB. Acoustic power scales by exp(cos(relative bearing) × wind speed / 40). Rain R scales dust by exp(−0.07R), settlement by 1+0.015R and friction by 1−0.012R.

## Guided review

1. Start at the midpoint of the first loaded transfer (about minute 60), when the hammer and crane overlap. Drag the view to orbit, use shift-drag, secondary drag or the four-arrow tool to pan, and use the wheel or +/− to zoom. Reset returns the original view. The expand control and Escape switch focus. The timeline ruler scrubs, rows jump to a time, Run restarts, and Play resumes. At 1×, two simulated construction minutes (12 PCB minutes) elapse per second.
2. Select Buried pipe and Settlement. Change contact area from 6 to 12 m² with the slider or commit a number with Enter or blur. Total mass stays 54,259.2 kg. Average pressure falls from 88.71 to 44.36 kPa. Inspect Added stress. Change ground, tiers or the 0 kg automatic unit mass override independently. An edit creates Custom. Baseline stays fixed. Material selection changes density, stiffness, allowable stress and motion coefficients.
3. Select any metric to see time-cursor estimate, margin, full-run difference from reference, response envelope, driver, path and mitigation. Bar ticks denote illustrative limits. The panel shows whole-run peaks or integrated quantities even when playback is paused. Blank cursor readings denote an inactive source or a PCB step not reached. PCB cursor readings reveal the final defect proxy when the relevant stage starts. The construction map is a normalized visual guide with red higher than yellow. Consult the inspector for numbers.
4. Edit schedule sets earliest start in elapsed minutes and nominal work minutes. Arrows reorder resource priority subject to predecessors. After lists 1-based step IDs. Invalid orders are rejected. Actual bounds include shift breaks. For a visible example, set pile duration to 30 and promote it immediately after delivery. Compare peak, wait and overlap exposure. Moving it after transfer with default durations changes the finish time. Some valid changes preserve the peak.
5. Return to Baseline. Choose AI review → Load sample → Validate & rerun. The single-crane sample increases support area by 10%, adds a plywood screen and changes two crews to one. Pressure falls from 88.71 to 80.65 kPa. Estimated timber-house noise moves from 76.13 to 74.43 dB and duration from 211 to 265 minutes. Ten review flags remain, including three slew restrictions. The A/B scenes share normalized playback position. Cause comparison and the table show channel-specific effects. Select Import critique → Load sample → Validate critique, enter a reason, then choose conditional acceptance or rejection. Boundary vibration is sensitive in this example. Accepted and conditional choices copy to Custom. Rejection restores the reference. The immutable baseline remains available. Switching scenarios clears uncommitted working designs.
6. For an external proposal, copy or export a packet and send it manually to a model you choose. Paste or import its JSON. Use origin external. Critique follows the same flow. Only send information you intend to share. The app performs no external calls. External origin is self-declared and cannot authenticate a provider. The in-app examples and samples/*.json carry origin sample. Evidence → Ledger exports the local history including full reruns, predictions, critique, decisions and reasons. File-origin storage varies by browser, so export important records before closing. A ledger is an audit aid without tamper protection.
7. Switch to PCB manufacturing. Review the 12 rows and change copper imbalance, ramp or drill time. Compare warpage, land offset, trace resistance, plating variation and yield. The Copper layer emphasizes routed paths. Geometry is schematic. English is the initial language. Select 日本語 at the top of the app or a dialog to switch to Japanese. Select English to return. The browser remembers your preference when local storage is available. Changes preserve the current design and review state. JSON keys, raw evidence, submitted text and units remain as provided.

日本語への切り替えは画面上部の「日本語」から行えます。英語に戻すには「English」を選択します。工事と基板の両方で、設計条件や再生位置を維持したまま切り替えられます。外部AIへの依頼データでは、検証に必要な項目名や単位を維持し、批判文の日本語出力を依頼します。

## Model register · v2.12 / seed 42

All length inputs are metres on site and millimetres on PCB unless labeled. The shared inputs and boards dictionaries define min, max, unit, increment and enum order. Invalid numerical test values are clamped or replaced by defaults in solve. A zero unit override deliberately selects density. AI responses are strictly rejected before execution on invalid ranges, increments, units, undeclared fields, missing predictions, bad dependencies and attempts to change locked scope. Nominal plan durations must stay within 0.5–2 times the reference. The reviewer may change process times, but no independent engineering minimum has been established. protocol.ts separates packet creation, validation and rerun from transport in main.tsx. Parsed text is rendered as React text. No formula, HTML or script from the model is executed.

### Audit changes · reproducible experiments

- At 8 tiers of timber, 35 m/s, 10 m² projected area and zero eccentricity, compare 8, 24 and 48 pieces. Each full stack has the same 125.65% screen ratio. Unrestrained identical stacks are assumed. The final partial stack is not checked separately.
- Change material to trigger a slower clip, or select Lift and play. Transfer peak sway is the maximum across a single representative loaded outbound path. The elapsed construction clock compresses this path. The edit preview follows physical seconds for part of a transfer. Gravity, world wind force divided by payload mass and negative trolley acceleration act on a bob at 120 Hz. Project displacement back to rope length and remove radial velocity after each step. Damping rate is 2ζ√(g/l). Period 2π√(l/g) is an ideal small-angle reference independent of mass. The reference equilibrium tilt is atan(Fwind/mg). The scene uses prescribed yaw and a longitudinal tilt from the pendulum and a 1.5 m eccentric sling. Hoist height is prescribed separately. The model resets initial conditions between cycles and assumes constant representative payload. The suspended bob excludes free torsion and slack. The release trial below handles six-axis contacts separately.
- The shared advance reducer stores stage snapshots in dependency order. Construction tracks stock, accumulated source dose and frame fraction. The PCB reducer carries drill error, adhesion, smear, coverage, spread, etch and reflow state. Concurrent snapshot order is logical, not chronological. The scene uses elapsed fractions for replay.
- Footings, slab and frame add 5%, 10% and 85% of the final building pressure. Compare the 4 and 18 floor default RC plans at handover. Pipe stress is 19.53 and 87.91 kPa respectively. Settlement estimates are 12.82 and 41.71 mm. This is an elastic proxy with a prescribed residual stock settlement of 60%. There is no excavation unloading, pile group response, coupled soil consolidation, seepage or liquefaction model.
- AI demo uses the active inputs and schedule. A proposal must match the recomputed first-target or derived value to within 20% of the computed magnitude (absolute tolerance 10 log10(1.2) for dB and 1e−8 rounding). These are product rules, not scientific validation. Support and liner options are editable. Project geometry and structural scope are locked. Low/high crossing channels disable unconditional acceptance. A fixed sample may also fail on a custom site. It cannot override constraints.
- Counts, coefficients and simplified material types are author estimates informed by the supplied audit. No claim that the audit's numeric master table is an official reference. Aluminium is the fourth selectable stock material. Timber sleepers, rubber pad, crushed stone and rock wool are treatment factors. The comparison lab covers the original three. The separate impact lab includes 23 families. Moisture, creep and breakage are illustrative proxies. Corrosion and detailed fracture mechanics are outside the model.

### Mechanics

- V = LWH, m = ρV or the manual value, M = Nm, F = 9.81M. Lifted mass uses the lesser of batch and N. Pressure = F/(1000A) kPa. Approximate one-metre spread = F/[1000(√A+1)²]. Independent effective support area represents pads. No contact meshing is performed.
- Momentum = mv. Kinetic energy = mv²/2. Free fall uses mgh and √(2gh). Impact impulse = m(1+e)√(2gh), equivalent average force assumes 80 ms. Friction bound μF, ideal stop v²/(2μg). Wind force = 0.613 × 1.3 × projected area × wind speed² N. The overturning moment sums wind × centroid height and weight × eccentricity. Resistance uses half the smaller of width and square-root footprint times weight. Ratio above one triggers a flag.
- n = min(quantity, tiers). One stack has mass nm, centroid nH/2 and pivot inertia nm(W²+(nH)²)/3. Positive excess moment divided by this inertia gives the initial acceleration used in the collapse sketch. Face 0 uses (L|sin θ| + W|cos θ|) times stack or lifted height. Static friction uses the stock coefficient times the selected ground or pad multiplier and rain factor. Sliding uses 0.8 times static. These are simplified pair estimates.
- For distributed total weight P = nmg on span S, stress = 0.75PS/(WH²) and deflection = 5PS³/(32EWH³) in SI. Automatic S = L/√(1+A/24 m²) assumes wider supports shorten the effective span. Override for known sleeper spacing. Timber bearing uses 500 MPa transverse modulus. Concrete uses a 3.2 MPa flexural screen. Above a limit the elastic extrapolation is a warning indicator. Load utilization is max(stress/allowable, pressure/ground allowance, payload/8000 kg). Capacity factor is reciprocal. Fatigue proxy = lift count × (stress/allowable)³.
- Fall radius adds the half diagonal, flight vt + at²/2, a single rebound 2evt at impact speed and skid v²/(2μg) at impact speed, assuming worst aligned wind. The legacy three-stock comparison integrates plane contact at 120 Hz. The separate Rapier trial generates fragments, excluded from this analytical radius. Compare the reach with minimum horizontal distance from the loaded trajectory. See the Phase 1 details above.
- Settlement = p√A/E mm with kPa, m² and MPa, rain factor and optional crushed stone factor 0.72. Attenuation is 1/(1+(r/R)²) with R=7 m for pad settlement, 5 m for pad stress and √building area for frame response. Report the larger of stock and final stage estimates per channel. Differential uses a radial 4 m increment. Settlement display is capped at 100×.

### Process and environment

A priority list assigns each job to an available lane after dependencies, resource release and earliest start. Ground work is active during the first shift hours of each 24 h day. Parallel crews control both lane count and source intensity. Nominal durations include a 4% congestion penalty per extra crew and quantity scaling (N/24)^0.65 except for piling. Transfer also scales inversely with speed and batch. Waiting counts resource delay. Dependencies and source strengths are declared in engine.ts. Off-shift periods contribute zero power.

The first six task IDs each have a normalized strength from [0.16, 0.32, 0.22, 1, 0.48, 0.27] × active resource count × (1+M/150000). Sum simultaneous strengths to get P. Peak uses max P. Cumulative dust source is ∫P dt, overlap exposure is ∫P² dt. Equal total source minutes can yield different overlap exposure. Heat and waste are arbitrary accounting proxies, 0.2 MJ per power-minute and 0.0002M times the one-based task index in kg. The schedule's failure column identifies checks, not individual failure probabilities.

- Vibration = 55 × peak × transmission factors × H / r^1.12 mm/s. H = hypot(1,2ζu)/hypot(1−u²,2ζu) for frequency ratio u. House and RC natural frequencies 6 and 3 Hz, rubber 3 Hz. Ground wave speeds 120, 220, 360, 480 m/s and sound 343 m/s are illustrative. Visual pulse rings use slowed time.
- Sound = 101 + 10 log10(peak × screen × wind factor) − 20 log10(r). For each intersected edge above the sightline, path excess δ gives screen = T + (1−T)/(3+40δ×500/343). Use strongest barrier, with a rain-dependent liner. Source and mesh receiver height 1.5 m, house and RC receivers 3 and 13 m. Default fence leaves the gate open. Traced parcel boundaries are closed. No spectral analysis, reflections or multiple diffraction.
- Dust = integral of stage-specific emission weights × screen × exp(wind projection/12 − 0.07 rain)/(1+r/6)². Excavation uses 4× and unloading 0.1× the power proxy. Relative index only. The 41×41 ground mesh at max(2 m, (furthest inner road offset + 20 m)/20) spacing draws threshold cell edges and an amber response band for factors 0.8–1.2. Ground layer thresholds are generic, receptor limits and building amplification differ. Individual cross-road building centres are evaluated separately even beyond the grid.

- Reference thresholds before receptor adjustments are 5 mm/s, 75 dB by day or 70 dB by night, 16 dose units, 8 mm, 3 mm, loaded-path clearance and 80 kPa. Factors [1, 0.8, 0.9, 1.2, 1, 1] divide thresholds except reach and noise. Building vulnerability also divides vibration threshold. Only the evaluated channels listed in the Phase 1 notes contribute flags. These are authored demonstration settings without legal or empirical authority.

### PCB adapter

Board volume, copper volume and component count contribute mass. The laminate uses a solid substrate plus copper films and components. Hole displacement is neglected. Effective batches = ceil(panel count / batch size). Job duration includes batch count, unit mass, area, layers and stage-specific work. Queue is an aggregate batch-minute proxy, so it can exceed makespan. The process is sequential with mask and finish allowed in either order. Each step propagates normalized state to subsequent checks.

Drill error grows with via count and aspect ratio, inversely with drill time. Desmear reduces residue, which affects seed coverage and plating spread. Etch loss = 0.00055 × foil thickness in µm × relative time × (1+variation) mm. Trace resistance = 0.017L/(remaining width × foil thickness) Ω in the stated units. Expansion = LαΔT and mismatch strain = (αCu−αFR4)ΔT relative to 25 °C. At Tg=150 °C, assumed FR-4 modulus switches from 20 to 4 GPa, Z-axis CTE from 60 to 260 ppm/K. Integrated Z mismatch subtracts copper expansion and enters the via and delamination proxies. c = foil × fill × layers/(100000H). Restraint = 110000c/(E + 110000c) in MPa units. Stress = Σ(Eᵢ × restraintᵢ × ΔTᵢ) × Δα × (1+ramp/8+dwell/240) × layers/6 for unit response factor. E_mean is the interval-weighted mean modulus. Warp = stress/E_mean × L²/H × imbalance/100 × (1+unit mass in kg) × relative reflow time / 8. At symmetry only the modeled mismatch curvature vanishes. Deflection is shown at 5×. Copper routes and placed parts are representative and capped for performance. The eight defect channels use separate synthetic limits. At or above 217 °C the yield proxy = 100 exp[−0.015 × sum(channel/limit)]. No field calibration, chemical recipe, conductor network solver, thermal profile integration or validated statistical yield model.

### Provenance and uncertainty

The source for every preset is the authored Strata v2.4 tables in engine.ts and materials.ts, exposed through property() and Evidence → Materials. The range is ±20%, low confidence, dry/uniform assumptions. These are estimates, including the density and modulus entries. No verified outside dataset or code standard was used. Coefficients and thresholds above are assumptions for demonstrating comparative reasoning. Unused properties are retained in the common material table. Standard algebraic approximations are stated explicitly so their consequences can be tested independently.

Sensitivity recalculates response factors 0.8, 1 and 1.2 for site transmission, acoustic power, dust, settlement, reach and stress, or PCB drilling, plating and thermal response. It does not vary every material independently. The envelope is neither a probability interval nor a certified safety factor. Fixed seed 42 affects scene sampling only.

## Implementation and verification

Vite, React, TypeScript and Three.js power the app. The orthographic city batches world geometry with a 2D annotation overlay. A canvas fallback is used when WebGL2 cannot initialize. The comparison lab uses Three.js with an SVG fallback. Rapier runs locally in bundled WebAssembly. No external service, survey database, or API key is required.

### Land, district and crew controls

Open Land, district & fleet or Plans & map → Large site · 4 cranes → Apply. In Japanese use 敷地・街区・重機 or 図面・地図・企画書 → 大型街区 · 4台 → 設計を反映して再生. Select Crane transfer, then Watch crew & excavator. Click Finished view to jump to handover. Long tasks play at an accelerated rate, with shift breaks skipped. Use the speed selector and timeline for detail.

Generated parcels span 16–240 m on each axis. Roads span 1–35 m in width, block pitch 32–100 m. The density control samples a deterministic fraction of context buildings and height scales those buildings 30–350%. The two named receptors remain independent. A traced parcel takes priority. A mapped district uses its own positions, and the automatic district can be restored from Plans. One project building with a uniform footprint is simulated. Check drawing scale, setbacks and access paths separately. Rectangular envelope checks cannot guarantee clearance for concave lots. Procedural buildings, roads, workstations and crew paths may intersect, especially at extreme settings.

One to six cranes use a fixed initial primary base at (5,4) and auxiliary perimeter bases. A greedy grouping forbids concurrent lifts when nominal circles overlap including a 1 m allowance or crews run out. Main reach 17 m, auxiliary 4–30 m. Work is split into ceil(quantity/batch) lifts. For unloading and transfer the effective parallelism is lifts / waves. For frame and roof it is towers / groups. The duration proxy divides nominal workload by this ratio and adds 0.35 min per overlapping pair. Source strength scales by active machine count. Initial bases drive early lifts. The relocated base drives frame and roof groups. The primary mast shifts during excavation, auxiliary loads use representative paths and stock, and workers, signs, tools and excavator are stage illustrations. There is no three-dimensional boom clearance, person tracking, crane capacity chart, load route or workforce safety verification.

The large preset preserves 7,680 m² through sample rejection and rerun. The sample halves crews rounded up for multiple cranes. Duration rises from 8,787 to 10,247 compressed minutes and review flags fall from 30 to 24. A single crew breaches the duration constraint. Other inputs can legitimately reject both drafts. The sample is rule-based. No live AI generation is implied.

### Cross-road buildings and measurement checks

Each line from the origin to a building centre is tested against road centrelines. Across-road impact shows each intersected building ID, current and full-run channels, plus the largest ratio in that group. Markers follow enabled layers. The main inspector totals cover the five named receptors. Additional buildings use a height-based frequency proxy. Crossing a road does not impose a special attenuation factor. IDs are local to a fixed geometry and may change after editing it.

Evidence → field comparison accepts a CSV with header station,target,minute,metric,unit,observed,uncertainty,split. Use an English target or a displayed building ID, Vibration, Noise, Settlement, Differential or Added stress, the corresponding displayed unit, nonnegative absolute tolerance and fit or holdout. Use distinct station IDs per split, up to 3,000 rows. Reports include signed bias, MAE, RMSE and the count outside tolerance. This does not estimate parameters, establish confidence coverage or certify accuracy. Independent survey, sensor calibration, matched times and locations, intended-use criteria, out-of-sample validation and qualified review remain outstanding.

### Six-axis release and material scope

Impact lab runs a 5 s simulation with 120 Hz Rapier time steps, cuboid colliders, gravity, rotation, CCD and contact, sampled at 60 Hz. A representative stack and projectile are simulated separately from the scheduled city. The site trial freezes the timeline. A preset incident energy per unit mass triggers pre-cut segments, with joint retention for laminated glass. Segments approximate breakage. No fracture toughness calibration, crack propagation or validated scatter model is provided. The 23 families have 26 selectable cards, with separate glass, composite and engineered timber variants. Fourteen are available as construction cargo. Soil, fibre, elastomer and laminate specimens are equivalent solids in this trial. Material-specific analytical responses include ground stiffness and delay, wet sand, pavement temperature, pipe ovality, FR-4 and PI thermal variation and a solder creep proxy. These do not reproduce the full constitutive response of each material.

## AI tool disclosure

OpenAI ChatGPT and Codex assisted with implementation, tests, explanatory presets, sample JSON and documentation. A Gemini audit provided by the user informed the Phase 1 regression cases. There is no automatic call to an AI service. Built-in examples are authored samples. AI statements are not measurements, standards or certifications.

## Verification

The original suite and regression cases run via npm test. See TEST-RESULTS.txt. TypeScript, Vite, bilingual markup and standalone syntax checks are included in the commands above. Browser checks covered the pipe and boundary selectors, overreach details, wind lock and seeking, the night legend, 160 °C reflow and conditional acceptance after critique. Mobile layout was checked at a simulated 390 px width. Physical devices, real-site accuracy, long-term performance and external AI responses remain unverified.
