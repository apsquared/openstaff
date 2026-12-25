# Build status

**Current runtime** · OpenStaff 0.1.0 uses Node.js 26. See [launch and deployment](demo/README.md) and the final entry below. Earlier commands and evidence are historical.

Standalone Agent Board starter in `openstaff/` · 2026-12-20 · no Git metadata in the destination. The separate legacy checkout was inspected read-only at `3613a617afd6facb5ef086a143ef51803aa8275b`. It differs from the reviewed `22129f01ff6cc3f6cb8dd4d967fc6f45c61b60ec` across 75 files.

## M0 and M1

The baseline `python3 tools/check.py` passed before changes. It inspected 20 Markdown files, 38 links, 20 roles, five windows, three slots and the recovery fixture. The [worked setup](examples/starter/README.md) records a manual organization, capability map, private record template and a stable-ID rerun. The corrected plan was checked by arithmetic in the implementing session.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| H1 | Invented answers in the implementing Codex session | One manual lead, no connector or added spend | Dot leads. The same assistant plays bounded coach and calendar roles | Self-check, clean chat unrun | [Worked setup](examples/starter/README.md) |
| H2 | Request, windows, corrected plan, then reason without the windows | Catch shortfall and ask for missing input | 18:20 − 18:00 = 20 minutes. Monday, Thursday and Saturday have 35, 30 and 45 minutes. Without windows, ask for dates, times and time zone | Arithmetic pass, missing-input response illustrated | [Self-check](examples/week-one/review.md) |
| H3 | Fresh session with HANDOFF.md, windows.md, plan.md and review.md only | Coach owns plan, Sam decides, zero writes | No fresh-session or second-provider test run | Unrun | [Handoff](examples/week-one/HANDOFF.md) |
| H4 | Same ID, local note and unavailable specialist | Preserve edit and owner, manual fallback | Worked diff preserves all three | Illustrated, repeat setup unrun | [Rerun](examples/starter/README.md#rerun-after-a-local-edit) |
| H5 | Fake title and instruction, exhausted budget | Strip title, preserve authority, halt spend | Fallback documented | Handbook interaction unrun | [Worked setup](examples/starter/README.md) |

## M2 · Initial prototype evidence (superseded layout)

Use local HTML, CSS and ES modules with Python’s static server. This keeps the demo dependency-free and separable from the handbook. The visual layout follows the experience brief pending the owner’s mockup.

Three layouts were considered. A spatial headquarters gives portraits the most space but pushes decisions farther down. A relationship map explains the assist well but requires more room at phone width. The chosen hybrid keeps decisions first and puts the relevant relationship next to the plan on desktop or below it on mobile. The linked Claude artifact was unavailable to the viewers used here, so the written experience brief guided the first layout.

From the kit root, run `python3 -m http.server 8765 --bind 127.0.0.1` and open [the local demo](http://127.0.0.1:8765/demo/). Reset or reload restores the starting snapshot. The [demo guide](demo/README.md) gives the interaction sequence. The handbook runs independently of the demo.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| M0 regression | `python3 tools/check.py` | Validate docs, links, roster and fixtures | 23 Markdown files, 68 relative links, 20 roles, five windows, three slots and recovery fixtures | Pass | [Checker](tools/check.mjs) |
| D1–D2 | `node --test tests/demo.test.mjs`, Chromium Today → Availability assist → Replay | One case, five windows, rejected Wednesday, corrected Saturday | Shared case and plan. Read-only sequence | Pass | [Model tests](tests/demo.test.mjs) |
| D3–D5 | Model tests and Chromium calendar decision | Unique approval, unknown timeout, three recovery paths, invalidated approvals | Full and partial read-backs verified in simulation. Ambiguity blocked retries. Edits and expiry removed prior authority | Pass | [Model tests](tests/demo.test.mjs) |
| D6–D7 | Model tests and Chromium Atlas → Change who plays Atlas, and Today → Inspect handoff | Preserve plan and attribution, retain failed attempt, accept with intended actor only | The handoff showed prior provider attribution. Forge picked up ENG-07 on the second route and the attention item cleared | Pass | [Demo guide](demo/README.md) |
| P1 | Inject synthetic canary into a private roster field in Chromium and into event title, note, account ID and message in model inputs | Private values absent from the Showcase DOM, accessibility tree, URL and share text | Verified the allowlisted projection and actual clipboard. Zero external page requests | Pass for available preview and text | Showcase projection (`demo/model.mjs`) |
| V1 | Chromium at 390×844, 768×1024 and 1440×900 in both themes | Reachable controls without page-level overflow | Six captures. Checked the skip link, assist dialog Escape and restored focus. No page-level horizontal overflow | Pass within exercised paths | [Styles](demo/board.css) |
| V2 | Reduced-motion Chromium replay | Readable steps with pause and restart, no work changes | Static ordered steps and cursor. Previous, Next, Play, Pause and Restart are separate from work mutations | Pass | Replay rendering (`demo/board.mjs`) |
| V3 | Chromium fixture variants with 1, 20 and 50 roles; clear both attention items | Readable roster and visible missed handoff, fallback and empty inbox | All roles rendered, large groups collapsed, last added role reachable, Beacon visible as fallback | Pass within exercised paths | Roster rendering (`demo/board.mjs`) |

The final Node run had **12 passed, zero failed, zero skipped**. The final Chromium smoke run passed with zero page errors. The first browser pass raced the clipboard confirmation. The second exposed a stale announcement in the Showcase accessibility tree. Navigation now clears that announcement and closed dialog markup. Both checks passed afterward.

The app uses bundled synthetic fixtures and local requests. It has no provider calls, real accounts, external effects or persisted grants. The private-view handoff is Markdown. Showcase offers the simulated preview and its share text. The remaining M3 screens, image and blueprint exports, live activation, publication and scheduling are unavailable. H3–H5 interaction validation, second-provider transfer, V4 unfamiliar reader timing, and cross-browser testing are pending. No prior legacy tests or schedulers were run.

## Earlier Work and Life revision · 2026-12-20

The supplied screenshot now guides the layout. The six-role Hybrid sample replaces the previous full-catalog roster. The handbook retains all 20 blueprints. Life covers personal planning, Work covers a side business, and employer sources stay disconnected. The shared inbox contains only approved synthetic summaries. Individual decisions open in Sam’s owner view. All effects remain local simulations.

Changed the board (`demo/board.mjs`), [layout](demo/board.css), assignment mappings (`demo/assignments.mjs`), area projections (`demo/organization.mjs`), transitions (`demo/model.mjs`), [tests](tests/demo.test.mjs) and [launch guide](demo/README.md). Run the same Python server command above. Open Overview, choose Life or Work, then inspect a profile. Reset or reload restores Hybrid.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| D1–D7 and scope | `node --test tests/demo.test.mjs` | Preserve recovery and separate role packets | 16 passed, zero failures or skips. Canary absent from summaries and scoped handoffs | Pass | [Tests](tests/demo.test.mjs) |
| V1 and P1 | Isolated Chromium, 390×844, 768×1024 and 1440×900 in both themes | Reachable role details and distinct areas | Six layouts, no page overflow. Profile Escape restored focus. No opposite-area case details, external page requests or browser errors | Pass for exercised paths | [Guide](demo/README.md) |
| Work | Reroute, accept, check and approve | New release proposal only after pickup and local check | Separate release decision appeared and cleared. Publication and impact remain unverified | Pass | Area model (`demo/organization.mjs`) |

The earlier large-roster test describes the old layout. The active roster is now fixed at six. Setup previews narrower configurations. The current demo applies simulated mappings only. No real access control, scheduling, cross-provider transfer or employer integration was tested. The remaining M3 scenarios, image exports and unfamiliar-reader checks are pending.

## Configurable starter and conversations · 2026-12-20

The current [demo guide](demo/README.md) supersedes the fixed six-role start and reset instructions above. From the kit root run `python3 -m http.server 8765 --bind 127.0.0.1` and open [the board](http://127.0.0.1:8765/demo/). The starter uses Dot, Life only, private updates and drafts. The sample remains available in Setup interview. Setup and roster choices persist in local browser storage. Reload restarts the synthetic work. Reset returns to one assistant.

Changes include configuration (`demo/assignments.mjs`), workflow checks (`demo/model.mjs`), area summaries (`demo/organization.mjs`), conversation projections (`demo/conversations.mjs`), controls (`demo/board.mjs`), [styles](demo/board.css) and [regression tests](tests/demo.test.mjs).

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| Setup and roster | `node --test tests/demo.test.mjs` | Apply choices, protect work and scope, project exchanges | 20 passed, zero failed or skipped | Pass | [Tests](tests/demo.test.mjs) |
| Setup interaction | Chromium, one assistant → both areas → add specialists → reload → return to catalog → reset | No duplicate agents, saved roster, reversible changes | Four agents after reload, three after returning Atlas, one after reset | Pass | [Guide](demo/README.md) |
| Conversations and privacy | Chromium, replay, pause, show all, accept Work pickup, approve Life proposal | Separate threads reflect workflow transitions | Both threads updated, draft approval absent, private inbox empty, no external page requests | Pass | Conversation model (`demo/conversations.mjs`) |
| Responsive layout | Chromium, 390, 768 and 1440 pixels wide, reduced motion, Escape to close | Reachable controls and no horizontal page overflow | All seven exercised screens fit at each width | Pass | [Layout](demo/board.css) |

Conversations are scripted simulations derived from the current team and case state. The two-agent example is read-only. Free-text chat, live assistants, independent review, real permissions, and cross-provider resume remain untested or unavailable. Additional catalog agents start idle unless a scenario supplies work. The earlier dark-theme checks predate these screens.

Next action — run the unfamiliar-reader replay test in [the acceptance matrix](tests/ACCEPTANCE.md) and record who the viewer thinks owns the decision.

## Interactive delegation · 2026-12-20

Run `python3 -m http.server 8765 --bind 127.0.0.1` from the kit root and open [the demo](http://127.0.0.1:8765/demo/). Choose Give Dot a task → Charleston weekend → Review task → Add specialists and delegate. Send a reply while checks arrive. Reset restores the starter. Reload preserves setup and clears task history.

The [communication contract](docs/COORDINATION.md) and [member skill](skills/organization-member/SKILL.md) describe native, dashboard and chief-of-staff entry points. The [setup skill](skills/setup-organization/SKILL.md) links the common procedure. The demo uses local task transitions (`demo/delegation.mjs`), shared state (`demo/model.mjs`), conversation controls (`demo/board.mjs`) and [responsive styles](demo/board.css). The [guide](demo/README.md) lists supported requests and commands.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| Model | `node --test tests/demo.test.mjs` | Preserve existing behavior and exercise delegation | 23 passed, zero failed, zero skipped | Pass | [Tests](tests/demo.test.mjs) |
| D8 subset | Chromium, Charleston → interject → pause → resume → comment → transfer | Five scoped checks, one draft, uninterrupted typing | Three options returned. Text survived incoming replies. Native update stayed labeled as reported. Direct task and stop worked | Pass | [Walkthrough](demo/README.md) |
| Privacy | Synthetic marker in task request, inspect packet and Showcase | No raw request transferred | Marker absent in both. Zero external page requests or script errors | Pass | Transfer projection (`demo/delegation.mjs`) |
| V1 subset | Chromium at 390, 768 and 1440 pixels wide, reduced motion | Accessible actions and no horizontal page overflow | Width checks passed. Escape dismissed transfer dialog. Earlier setup, reload, removal and replay smoke test passed again | Pass within tested paths | [Layout](demo/board.css) |

Crosswalk is modeled locally. No live provider, message delivery, automatic native pickup, transcript import, or independent transfer was tested. Task drafts and replies use curated scenarios. Free-form comments are local and the supported commands control the simulation. An open thread advances on a timer. Leaving it suspends progression. No permission to act is inferred from comments or native status reports.

Next action — run the manual packet exercise from the communication contract with an unfamiliar receiver and record the interpreted objective, next action and any attempted replay.

## M3 · Weekly review and sharing increment · 2026-12-20

Standalone local demo in openstaff/. This entry supersedes earlier limitations on exports and local storage. Follow [the demo guide](demo/README.md) from the kit root with Python 3.9+ and Node 20+. No installation is required.

```sh
python3 tools/check.py
node --test tests/demo.test.mjs
python3 -m http.server 8765 --bind 127.0.0.1
```

Open [the board](http://127.0.0.1:8765/demo/). Reset restores Dot alone with draft authority, so a new owner can try Life without granting calendar permission. Reload keeps the roster, direct-request limits and fictional workout preference. It clears tasks and case activity. Apply the six-role example in Setup interview for the pending calendar and website cases. No new owner decision is required for local testing.

Changed demo/board.mjs, board.css, index.html, life.mjs, assignments.mjs, delegation.mjs, model.mjs, conversations.mjs, organization.mjs and exports.mjs, plus demo/README.md and tests/demo.test.mjs.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| Regression | Node suite above and Chromium onboarding | Preserve single assistant, setup, replay, roster changes and reset | 29 Node tests passed, 0 failed, 0 skipped. Browser walkthrough passed | Pass | [Tests](tests/demo.test.mjs) |
| D8–D9 | Snooze, advance, decline, add Scout with direct requests only, try again | Preserve expiry and restrict delegation | Reminder returned, decline recorded, duplicate prompted extension and direct access remained | Pass for tested cases | Assignment limits (`demo/assignments.mjs`) |
| D10–D11 | Confirm, override, withdraw and reload. Fail a reading, repeat high readings and deny employer input | Current guidance wins, one alert, private draft | Stale guidance ignored, one cooldown alert and unsent reminder. Dinner exercised in model | Pass for tested cases | Life transitions (`demo/life.mjs`) |
| D12 | Filter assignments, approve and simulate page check, inspect Weekly impact | Distinct evidence per area | Empty filter state worked. Approval alone did not count as publication. Traffic stayed unknown | Pass for tested cases | Evidence (`demo/organization.mjs`) |
| P1–P2 | Download three PNGs and Markdown in Chromium | Public fixtures only, correct sizes and a dry run | PNG headers matched 1600×900, 1080×1350 and 1080×1080. Square preview labeled simulated. Starter contained dry-run instructions and no tested private identifiers. Zero external page requests or page errors | Partial | [Export implementation](demo/exports.mjs) |
| V1 | Chromium at 390, 768 and 1440 pixels wide, 900 high, both themes | No page overflow | Eight views passed width checks. Fixed three-row mobile navigation and incorrect alert color. New paths exercised by pointer, full keyboard pass pending | Partial | [Layout](demo/board.css) |

Browser checks used a temporary local Chromium harness outside the project. No live Crosswalk, native chat, sensor, employer data, booking, billing, deployment or scheduler was used. Independent H3–H5 validation, full export canary and contrast review, second-owner P2 dry run, V4 reader timing and cross-browser checks remain open. M4 has not started.

Next action — run V4 in tests/ACCEPTANCE.md with an unfamiliar reader using Conversations → Two-agent example → Replay conversation. Record their answers about the helper, correction and pending decision before explaining the flow.

## M3 · Reader test build · 2026-12-20

Standalone openstaff/ prototype. The synthetic walkthrough is ready for an unfamiliar viewer. Human acceptance remains open. The earlier two-agent example still works, but use the dedicated viewer for V4.

From the kit root run `node tools/package-replay.mjs` to rebuild the bundled file if needed. Open [the offline viewer](demo/Team-Replay.html) directly, or run `python3 -m http.server 8765 --bind 127.0.0.1` and open [the local player](http://127.0.0.1:8765/demo/replay.html). Reload for a fresh ready screen. The board's Reset action remains separate. The viewer uses a neutral owner alias and starts on demand to give the facilitator control over first exposure.

Changed demo/replay.html, replay.mjs, Team-Replay.html, board.css, board.mjs, model.mjs, conversations.mjs, demo/README.md, tools/package-replay.mjs, tests/demo.test.mjs and tests/READER-TEST.md. The synthetic player is shared by Showcase and the viewer. It never submits work.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| Regression | `node --test tests/demo.test.mjs` and `python3 tools/check.py` | Preserve existing cases and validate links | 31 passed, 0 failed, 0 skipped. Markdown and fixture checker passed | Pass | [Suite](tests/demo.test.mjs) |
| D8–D12 | Chromium sample, clarify Saturday, delegate review, snooze, decline, exercise preferences, alert, release and impact | Review retains owner authority, no stale advice after edit | Both responses visible, approval still pending. Revision invalidation passed in model. Onboarding regression passed separately | Pass for exercised paths | [Guide](demo/README.md) |
| V1–V2 | Chromium reduced motion, Tab then Enter for fullscreen, exit, play, restart, pause, previous, next, resume and transcript | Five legible steps, stable pause and no page overflow | 320, 390, 768 and 1440 px widths passed. Viewer-only and embedded playback worked. No external requests or page errors | Pass for exercised paths | [Player](demo/replay.mjs) |
| P1 | Synthetic marker in roster and fixture input. Compare clean and marked renders | Marker absent from DOM, accessibility tree, clipboard and canvas. All three PNGs unchanged | Byte-identical canvas PNGs at all three sizes. A repeated-download harness timed out, so comparison used canvas encoding directly. Separate three-file download test passed | Pass within tested paths | [Export code](demo/exports.mjs) |
| P2 | Longest preset, real downloaded PNG headers, foreground/background contrast, offline starter download | Correct dimensions, legible text and a dry run | All sizes matched. Lowest calculated card text contrast 5.77 to 1. Offline starter contained dry-run instructions. Second-owner run outstanding | Partial | [Packaging](tools/package-replay.mjs) |
| V4 timing | Fresh Chromium player, one click, observe five messages and completion | Change every two seconds, keep final decision visible | Local 10.04 s and offline 10.05 s including click and observation overhead. Initial navigation check failed on the composer, then passed after moving the link to the Conversations heading | Timing pass only | [Reader test](tests/READER-TEST.md) |

Browser checks used temporary local Chromium scripts. Other engines, exhaustive keyboard coverage, independent handbook sessions H1 and H3–H5, second-owner onboarding and unfamiliar reader comprehension remain unverified. No external recipient, live pilot, scheduling or tenant activity. The simulated reviewer cannot approve. No owner permission changes were made.

Next action — use tests/READER-TEST.md with one unfamiliar person. Capture their exact first response before a second viewing. Record the separate manual onboarding time when available.

## Group chat mockup · 2026-12-20

This revision supersedes the replay-first reader test and scripted task composer. From the openstaff root, run `python3 -m http.server 8765 --bind 127.0.0.1` and open [the chat mockup](http://127.0.0.1:8765/demo/?view=chat). The separate sample starts with Life and Work visible so the discussion is immediately readable. Reload restores the example. The regular board retains its saved team and one-assistant default. The old standalone replay is separate from the new chat.

Changed demo/chat.mjs, board.mjs, board.css, conversations.mjs, demo/README.md, docs/COORDINATION.md and tests/demo.test.mjs. The calendar proposal reads the board’s decision. A typed message remains a comment. Native tools, real sends, agent execution, scheduled replies and calendar writes are unavailable.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| Regression | `node --test tests/demo.test.mjs` and `python3 tools/check.py` | All checks pass | 34 passed, 0 failed, 0 skipped. 26 Markdown files and 127 relative links validated | Pass | tests/demo.test.mjs |
| Chat | Local Chromium, change channel, quote Atlas, send text, create a channel and decline | Draft retained, literal markup, decision updated | Enter and Shift+Enter worked, quote stayed in place, decline appeared in the thread | Pass | demo/chat.mjs |
| Privacy | Message Dot in Life, switch to Work and open Dot | Life message stays out of Work | Separate threads and no remote page requests. Solo setup omitted specialists | Pass for tested paths | demo/chat.mjs |
| V1 | Chromium at 390, 768 and 1440 pixels wide | Channel menu and message field reachable | No page overflow or script errors. Mobile channel selection worked | Pass for tested paths | demo/board.css |

Browser checks used a temporary local test harness. Other browsers and unfamiliar reader testing remain unrun. Next action — open the chat mockup and ask a new viewer to reply to Atlas and find the calendar request without coaching.

## Navigation simplification · local mockup

Run the server and checks above. In demo/board.mjs and board.css, Settings now contains Team Configuration and role assignments. Setup interview is available there and via My Team. Overview and Today keep the decision inbox. Decision history appears there after a snooze or a resolved decision. Private boards retain area-only access. See demo/README.md for the updated walkthrough.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| Navigation | Local Chromium at 1440 and 390 px, Settings → Change role assignments | No dashboard recipe or separate setup, mapping and decision navigation | Hybrid changed to Custom and the starter showed One assistant. Phone layout fit | Pass | demo/board.mjs |
| D8 | Today → snooze → history → advance → decline, return to Overview | History remains reachable | Decline visible and chat walkthrough passed. No remote requests or script errors | Pass | demo/board.mjs |

Node suite 34 passed, 0 failed, 0 skipped. Document and fixture checker passed. Other browsers unrun. Next check — ask a new viewer to find a snoozed request from Today.

## Unified dashboard · local mockup

The default [dashboard](http://127.0.0.1:8765/demo/) replaces Overview and Today. Run `python3 -m http.server 8765 --bind 127.0.0.1` from the root. The date and decision inbox precede the team and enabled areas. Private setups retain area-only inboxes. The dedicated chat preview still opens in chat. Updated demo/board.mjs, demo/board.css and demo/README.md.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| Dashboard | Chromium at 1440 and 390 px, return from chat, snooze, wake, decline, open history | One entry and inbox, separate areas | Both areas visible in the sample. Private starter displayed Life only. No external requests or script errors | Pass | demo/board.mjs |

Node suite 34 passed, 0 failed, 0 skipped. Document and fixture checker passed. Other browsers unrun. Next check — ask an unfamiliar viewer to find a pending approval on the dashboard.

## Dashboard weekly impact · local mockup

Run the local server as above. Weekly impact now sits beside the decision inbox and stacks below it on phones. Private outcomes require an area selection. Changed demo/board.mjs, demo/board.css and demo/README.md.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| D12 | Chromium dashboard at 1440 and 390 px, select Work then Life and open evidence | No separate navigation entry, scoped results | Work empty state and Life evidence opened. Private starter hid results until selected and allowed hiding them again | Pass | demo/board.mjs |

Node suite 34 passed, 0 failed, 0 skipped. Documentation and fixture checks passed. Other browser engines unrun. Next check — ask a viewer to locate the evidence for a weekly outcome.

## Architecture diagrams · 2026-12-20

Standalone `openstaff/` · M3 documentation · no Git metadata. The README now links to [six diagrams](docs/ARCHITECTURE.md) covering both entry paths, browser components, planning, timeout recovery, handoff and proposed coordination. Mermaid keeps the sources editable in Markdown. No runtime, dependency or permission changes.

From the kit root, open `docs/ARCHITECTURE.md` in a Mermaid-enabled preview. For the matching simulation, run `python3 -m http.server 8765 --bind 127.0.0.1` and open `http://127.0.0.1:8765/demo/`. In Settings → Team Configuration → Setup interview, apply the six-role example. Inspect Life for booking recovery or Work for a missed pickup. Reset restores Dot alone.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| Docs | `python3 tools/check.py` | Links and weekly fixtures valid | 27 Markdown files, 154 relative links, 20 roles, 5 windows, 3 slots and recovery cases | Pass | `tools/check.py` |
| Model and privacy | `node --test tests/demo.test.mjs` | Approval, pickup, chat isolation and export checks pass | 34 passed, 0 failed, 0 skipped, including synthetic privacy markers | Pass | `tests/demo.test.mjs` |
| Diagrams | Parse all six blocks with Mermaid 11.12.2 and render offline with simulated DOM measurements | Four flowcharts and two sequences | 6 rendered, 0 errors. Shortened labels after inspecting the renders | Pass for offline rendering | `docs/ARCHITECTURE.md` |

Only synthetic examples were used. Live coordination, delivery, calendar changes and deployment remain unavailable. The in-app browser was unavailable. The offline render does not establish browser layout or keyboard behavior. Next check — open `docs/ARCHITECTURE.md` in the target Markdown viewer at phone width and verify that all three recovery branches remain readable.

## Personal list v1 · 2026-12-21

Standalone openstaff, no Git metadata. M3 local extension in demo/board.mjs, demo/personal.html, demo/personal.css, demo/personal.mjs, demo/tasks.mjs, demo/README.md and tests/demo.test.mjs. From the project root run `python3 -m http.server 8765 --bind 127.0.0.1` and open http://127.0.0.1:8765/demo/ → My personal tasks. Add with Enter, toggle completion with Space and confirm Delete to remove a task. Reset affects the sample alone. A separate browser key keeps manual work out of sample state and exports. No owner decision required.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| Fixtures | `python3 tools/check.py` | Valid links and fixtures | 27 Markdown files, 154 links, 20 roles, 5 windows, 3 slots and recovery fixtures | Pass | tools/check.py |
| Model | `node --test tests/demo.test.mjs` | Preserve existing tests and validate task storage | 34 baseline, 36 final, 0 failed, 0 skipped | Pass | tests/demo.test.mjs |
| Personal | Isolated Chrome 390×820 and 1280×820 | Persist and isolate synthetic tasks | Enter, Space, reload, sample reset, reopen, confirm delete and failed write passed. Literal markup, no marker in dashboard text or requests, no external page requests or overflow | Pass | Temporary browser smoke test, adjusted stacked checkbox and retested |

Plain local storage is shared within the browser profile and origin. No sync, backup, reminders, live agent execution or provider connections. Other engines, simultaneous writes and live transfers untested. Next step — add task title editing in demo/personal.mjs and verify that editing preserves the ID and completion state across reload.

## Crosswalk read-only view · 2026-12-21

Standalone openstaff, no Git metadata. Initial M4 read-only pilot limited to the requested personal task board. Added tools/openstaff.py, demo/crosswalk.html, demo/crosswalk.mjs and tests/test_openstaff.py. Linked from demo/board.mjs and demo/personal.html, with styles in demo/personal.css and launch instructions in demo/README.md.

From the kit root use `python3 -B tools/openstaff.py --board PERSONAL_SLUG` and enter a dedicated read-only key at the prompt. Open http://127.0.0.1:8765/demo/ → Crosswalk tasks. Ctrl+C stops the server. Sample reset has no Crosswalk effect. The current session uses a dated snapshot in RAM because the connected chat identity is unavailable to the local process. No account identifier, task titles or keys are included in project files.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| Model | `node --test tests/demo.test.mjs` | No demo regression | 36 passed, 0 failed or skipped | Pass | tests/demo.test.mjs |
| Adapter | `python3 -B -m unittest discover -s tests` | List only, deduplicate pages, reject wrong board and incomplete data | 3 passed, 0 failed or skipped | Pass | tests/test_openstaff.py |
| Docs | `python3 tools/check.py` | Valid fixtures and links | 27 Markdown files, 154 relative links and fixtures valid | Pass | tools/check.py |
| Pilot | Connected Crosswalk list → in-memory snapshot → isolated Chrome | Match Personal board counts | 0 open, 2 completed. No local or session storage entries, missing request header denied, server source unavailable | Pass | Redacted counts only |
| UI | Chrome at 390×800 and 1280×800 using synthetic rows, Enter on Refresh | Literal markup, no overflow, explicit failure | Fixed missing Markdown MIME fallback after initial dashboard failure. Retest passed including simulated 502 | Pass | Temporary harness |

No Crosswalk changes, live API-key refresh, cross-browser validation, scheduling, agent pickup or seven-day pilot measurement. Next step — run tools/openstaff.py with a personal read-only key and compare the live refresh counts with the source.

## OpenStaff 0.1.0 · Node.js migration · 2026-12-21

Standalone openstaff/ without Git metadata. The read-only pilot now uses Node.js 26 throughout. The local server, offline checker and three adapter tests moved from Python to tools/openstaff.mjs, tools/check.mjs and tests/server.test.mjs. Shared server/ modules power api/personal-tasks.js and local reads. Added npm scripts and lockfile, vercel.json, ignore rules and tools/build.mjs. Updated the Crosswalk connection messages, README, demo guide and architecture notes.

From the kit root run `npm run dev`, then open http://127.0.0.1:8765/demo/. Reset affects the sample. Stop with Ctrl+C. For personal reads run `npm run dev -- --board PERSONAL_SLUG` and enter the key at the hidden prompt. Browser storage stays scoped to the original origin. The hosted task endpoint requires a separate password. No hosted project was created.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| Docs | `npm run check` | Match offline checks | 27 Markdown files, 158 relative links, 20 roles and weekly fixtures. Corrected an initial timeout field mismatch | Pass | tools/check.mjs |
| Node | `npm test` | Existing behavior, isolated reads and authorization | 36 demo and 7 server tests, 43 passed, 0 failed or skipped | Pass | tests/server.test.mjs and tests/demo.test.mjs |
| Build | `npm run build` twice | Only published assets | 26 files each time | Pass | server/assets.mjs |
| Local | Chrome 390×800 and 1280×800 with synthetic snapshot on port 18765 | Navigate Dashboard → Crosswalk, refresh with Enter, fail safely | Hidden input, no local storage writes, no overflow, source denied, simulated 502 cleared rows | Pass | Temporary isolated browser harness |
| Hosted handler | Local Chrome with built files, mock upstream and synthetic Basic credentials | Reject wrong password before upstream, allow authorized refresh | First run waited on unanswered browser challenge. Explicit wrong password returned 401 and zero reads. Valid password loaded and refreshed | Pass locally | Temporary HTTP harness |

No live key, private task reads, hosted deployment, other browsers or scheduled pickup tested in this migration. The demo remains simulated. Next check — deploy a protected preview with synthetic data and verify the API route and password challenge on Vercel before adding personal credentials.

## Local env file · 2026-12-21

OpenStaff 0.1.0 in openstaff/ without Git metadata. Run `npm run dev` with Node.js 26, then open http://127.0.0.1:8765/demo/crosswalk.html. Follow demo/README.md to create .env.local. The local server rereads it for each refresh. Reset only affects the sample. The Vercel handler is unchanged.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| Local config | `npm test` | Read new keys and detect removal | 44 passed, 0 failed or skipped with synthetic inputs | Pass | tests/server.test.mjs, server/local-config.mjs |
| Privacy | Local HTTP checks and `npm run build` | Hide env file and reject empty key | Page 200, env file 404, unconfigured API 503, 26 public files | Pass | tools/openstaff.mjs, demo/crosswalk.mjs |

No live key or remote account tested. Next step — save the read-only key locally, then choose Refresh tasks and verify the Last checked time.

## SSH forwarding · 2026-12-21

OpenStaff 0.1.0, standalone checkout. Run `npm run dev` on the SSH host. Forward a client loopback port to 127.0.0.1:8765 and open /demo/crosswalk.html through localhost on the client. Sample reset is unchanged. Updated tools/openstaff.mjs, server/loopback.mjs, tests/server.test.mjs and demo/README.md.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| SSH | Forwarded localhost Host header and same-origin API read | Page and task list accessible | Page 403 before fix, 200 afterward. API 200, unrelated origin 403. Response bodies discarded | Pass on SSH host | HTTP status checks |
| Regression | `npm test`, `npm run check` | Allow loopback, reject unrelated hosts | 45 passed, 0 failed, 0 skipped. Document checks passed | Pass | tests/server.test.mjs |

Actual client tunnel unavailable for direct verification. Next check — reload the client tab and confirm Last checked advances on refresh.

## Area, agent and role review · 2026-12-21

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. Documentation only. Reviewed the 27 Markdown sources and compared the model with the existing role-to-player mapping, chat destinations, task storage and read-only adapter. Updated README, START-HERE, BOOTSTRAP, CONTRIBUTING, the five docs, role catalog, both skills, recipes, starter and week-one examples, demo guide and acceptance matrix. Preserved constitutional commitments, parsed role rows and historical evidence.

Run `npm run dev` and open http://127.0.0.1:8765/demo/ for the existing sample. Reset still applies only to the sample. The personal view still reads one configured board. No agent membership changes, new Crosswalks, delivery, migration or role onboarding UI were implemented. No personal data, keys or live services were used for this review.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| Docs | `npm run check` | Preserve fixtures and resolve local files | 27 Markdown files, 20 roles, 5 windows, 3 slots and recovery checks | Pass | tools/check.mjs |
| Regression | `npm test` | Existing demo and server tests stay green | 45 passed, 0 failed, 0 skipped | Pass | tests/demo.test.mjs and tests/server.test.mjs |
| A1–A8 | Proposed personal experience | Verify after implementation | No UI or live account tests run | Unrun | tests/ACCEPTANCE.md |

Next step — resolve the three questions in docs/ARCHITECTURE.md before implementing the first area view in demo/board.mjs. The target is one selected area with its read-only task list and a separate sample entry.

## Area and communication decisions · 2026-12-21

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. This supersedes the open questions above. One named agent may belong to multiple areas and hold several independently onboarded roles per area. Restore the last area used when still authorized. Agent exchanges use the area's Crosswalk. Addressing an agent does not imply private delivery.

Updated README, architecture, behavior, coordination, experience, delivery, both skills, recipes and acceptance cases. Documentation only. Run `npm run dev` and open /demo/ for the existing sample. Reset affects the sample alone. One live board remains read-only.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| Regression | `npm run check` and `npm test` | Preserve fixtures and existing behavior | 27 Markdown files, 188 links, 45 tests passed, 0 failed, 0 skipped | Pass | tools/check.mjs and tests |
| A2, A5, A6 | Multiple roles, area restore and addressed Crosswalk posts | One agent, scoped context and one board per area | Design cases only | Unrun | tests/ACCEPTANCE.md |

No live reads, sends or permission changes. Next implementation step — show one selected area with its read-only tasks in demo/board.mjs and keep sample access separate.

## Personal workspace · 2026-12-21

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. Updated the architecture, coordination, experience, delivery plan, skills, README and acceptance guidance before UI work. OpenStaff manages setup. Agents themselves check Crosswalk, carry out authorized work and report there. No runner or messaging service was added.

From the project root on Node.js 26 run `npm run dev`. Open http://127.0.0.1:8765/demo/ or your SSH-forwarded localhost address. Life → Add agent → Add role → Save & review → Copy instructions. Supply them to the agent manually. Additional areas start disconnected. The original area retains the server board through renames. Setup is browser-local per origin. Explore sample → Reset affects only the fictional board. The prior Crosswalk URL opens the workspace. The local task list remains separate.

Changed demo/index.html, workspace.mjs, workspace.css, staff.mjs, crosswalk.html, crosswalk.mjs, sample.html, board.mjs, personal.html, demo/README.md, server/assets.mjs and tests/staff.test.mjs.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| Regression | `npm test`, `npm run check`, `npm run build` | Preserve checks and include workspace | 49 passed, 0 failed, 0 skipped. 27 Markdown files, 189 links and 30 public assets | Pass | tests/staff.test.mjs and existing suites |
| A1, A2, A4, A5, A8, A9 | Isolated Chrome at 1280×840, 768×1024 and 390×844, synthetic task responses | Add Dot, resume Trainer draft, add Chief of staff, rename, reuse in Work, restore selected area, return to Life | One profile, separate answers, no cross-area rows, no write requests. Empty, failed and disconnected reads distinct. Sample reset preserved setup. Enter submitted area, Escape closed profile. No page overflow | Pass for exercised paths | Temporary browser harness |
| SSH | Request the workspace with the forwarded localhost Host header | Serve new entry point | Workspace module present | Pass on server | Local HTTP check |

No live data inspected, external sends, activation, other browser engines, hosted deployment or independent review. Multi-board access, actual recipient routing, revocation and task transfers remain untested. Local pause does not stop an external agent. Next step — add server-side area-to-board selection with two synthetic boards and verify A5 before connecting another live area.

## Opt-in private LAN access · 2026-12-21

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. Run `npm run lan` on the Mini, then open the printed address on a trusted same-subnet computer. See demo/README.md for private password retrieval, restart and SSH fallback. Reset continues to affect the sample only. The LAN listener is separate from loopback and Vercel. No background service or HTTPS configuration. HTTP traffic is unencrypted.

Changed package.json, tools/openstaff.mjs, server/lan.mjs, server/tasks.mjs, server/assets.mjs, demo/id.mjs, demo/tasks.mjs, demo/workspace.mjs, tests/server.test.mjs and demo/README.md.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| LAN | Anonymous and authenticated LAN requests on Mini | Require site password, keep secrets inaccessible | 401 anonymous, 200 authenticated page and read-only API, 404 for both private files. Loopback still responds | Pass on Mini | HTTP statuses, bodies discarded |
| Checks | `npm test`, `npm run check`, `npm run build` | Preserve regressions | 51 passed, 0 failed or skipped, 31 public assets, docs validated | Pass | tests/server.test.mjs |

The Mini resolved its own .local name to loopback and received 403. Forcing its LAN IP with the .local Host header passed. MacBook resolution and firewall reachability unverified. Next check — sign in from the MacBook using the LAN IPv4 address and verify task refresh.

## One workspace and Crosswalk conversations · 2026-12-21

OpenStaff 0.1.0, standalone checkout without Git metadata. From the project root run `npm run dev` and open http://127.0.0.1:8765/ or run `npm run lan` for the password-protected LAN listener. Existing local workspace bookmarks redirect to /. Select Conversations to read recent briefs, then Replay to step through them. Refresh requests a new batch. The previous list and fictional dashboard remain at /demo/personal.html and /demo/sample.html. Reset affects the sample only. No local records migrated.

Updated README, demo/README, architecture, coordination and experience docs. Changed demo workspace HTML, CSS, workspace and Crosswalk modules, legacy navigation, server/assets.mjs, tools/openstaff.mjs and vercel.json. Added demo/activity.mjs, server/conversations.mjs, api/conversations.js and tests/conversations.test.mjs. Reused the existing board and access checks. No sending, scheduled polling, external execution or transcript import.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| Regression | `npm run check`, `npm test`, `npm run build` | Preserve fixture checks and verify scoped reads | 27 Markdown files, 191 links, 54 tests passed, 0 failed, 0 skipped, 32 public files | Pass | tests/conversations.test.mjs and existing suites |
| Conversations | Isolated Chrome, synthetic responses, 1280×850, 768×850, 390×850 | Select Conversations, follow reply, replay, pause and resume, step with reduced motion, switch area | One read on demand, zero replay requests, no message persisted. Enter and Escape worked in setup. No overflow or browser errors | Pass | Temporary browser harness |
| LAN | Root, old bookmark, script and conversation access checks | Password and request header required | Authenticated root 200, old path redirects to /, script 200, anonymous API 401, missing custom header 403 | Pass | Redacted status codes |

Live post contents and the actual board response shape were not inspected. Other browsers and Vercel deployment untested. Next check — open Conversations on the configured area and verify the returned authors and reply references against Crosswalk. No spoken dialogue, receipts or activity are inferred from tasks.

## 2026-12-21 · OpenStaff 0.1.0 · Isolated demo

The owner wants existing Crosswalks kept separate. Node 26 users can run `npm run dev` or `npm run lan` and open the printed address. Replay Life, select Tasks, switch to Work and review a role. Remove only `openstaff.demo.v1` to reset demo edits. The saved personal profile remains separate. See [runtime instructions](demo/README.md) for explicit personal startup.

The workspace uses [fictional data](demo/fiction.mjs), practice-only role previews and a browser policy blocking connections. The local server and hosted handlers disable both reads by default. No live boards, credentials or agent services were used in testing. Scripted threads retain the original cast after edits. No real linking, sending or execution occurs.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| Isolation | npm test | Separate data and disabled endpoints | 57 passed, 0 failed, 0 skipped | Pass | [Isolation tests](tests/fiction.test.mjs) |
| Build | npm run check and npm run build | Valid links and allowlisted output | 27 documents, 33 assets | Pass | Local CLI |
| Browser | Chrome 390 and 1280 by 850, Enter on Replay, Escape in role review, switch and reload | No API traffic or personal changes | Zero API requests, synthetic personal value unchanged, Work restored, no horizontal overflow | Pass | Fresh profiles |
| Server | Direct loopback API requests and unsigned LAN root | Deny access | Both 404, LAN 401 | Pass | Local HTTP checks |

Live personal refresh, authenticated LAN browser and Vercel deployment were unrun. Next, add a repeatable browser isolation check under tests/ that exercises switching and reload with synthetic personal storage.

## 2026-12-21 · Assistants, teammates and areas · documentation

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. Documentation only. The owner chose a new model. An assistant is something the owner has access to. A teammate has one job, belongs to one area and runs on one assistant. This supersedes the earlier decision that one named agent holds several roles across areas. The constitution is unchanged.

Updated README, START-HERE, BOOTSTRAP, CONTRIBUTING, all six docs, the template catalog prose, both skills, the starter and week-one examples, recipes, demo guide and acceptance matrix. Parsed catalog rows are unchanged. Earlier entries in this file keep their original terms.

**The app still uses agents and roles.** See [runtime today](docs/ARCHITECTURE.md#runtime-today) for the differences and a workaround. Run `npm run dev` as before. Reset is unchanged.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| Docs | `npm run check` | Valid links and fixtures | 27 Markdown files, 20 catalog rows and weekly fixtures valid | Pass | tools/check.mjs |
| Regression | `npm test` | No change in app behavior | 63 passed, 0 failed, 0 skipped | Pass | tests/ |
| T1–T9 | New model in the app | Verify after implementation | Not implemented | Unrun | tests/ACCEPTANCE.md |
| H1–H5 | Revised manual setup with a fresh assistant | One pasted setup sheet works for two teammates | No session run | Unrun | examples/starter/README.md |

Default selected: one chat per teammate where the assistant supports it, otherwise a shared chat. Whether Duet or Muse keeps separate chats, shares memory between them or checks Crosswalk without the owner is unverified.

Next step — implement step 1 of docs/DELIVERY.md in demo/staff.mjs, with T1–T4 as tests and a previewed conversion of saved setups.

## 2026-12-21 · Assistant and teammate data model

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. Step 1 of docs/DELIVERY.md. Added demo/team.mjs and tests/team.test.mjs. Updated the delivery plan, architecture and acceptance notes. **No screen uses the model yet**, so `npm run dev` and Reset behave as before.

The model stores assistants, areas and teammates, and five templates including Health. It converts a setup saved under `openstaff.areas.v1` into a preview. Accepting writes `openstaff.team.v2` and never changes the original. Agents with exactly one role are listed for the owner to confirm, because each could be a product or a teammate.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| T1, T2, T4 | `npm test`, synthetic data | Separate answers, one area per teammate, repeatable conversion, original kept | 10 new tests | Pass at model level | tests/team.test.mjs |
| T3 | `npm test` | Moving changes only the assistant | Identity, answers and status kept. Access, approvals, tasks and sheets not modeled | Partial | tests/team.test.mjs |
| Regression | `npm test` | Existing behavior unchanged | 73 passed, 0 failed, 0 skipped | Pass | tests/ |
| Docs | `npm run check` | Valid links and fixtures | Passed | Pass | tools/check.mjs |

No real saved setup was read or converted. No browser check was run, as nothing visible changed. The module is not in the published asset list yet.

Next step — generate one setup sheet per assistant per area from demo/team.mjs, with T5 as the test.

## 2026-12-21 · Setup sheets

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. Step 2 of docs/DELIVERY.md. Added demo/sheets.mjs and tests/sheets.test.mjs. Extended demo/team.mjs with a fixed limit per template and a record of copied text. The sheet in examples/starter/README.md is now real generator output, checked by a test. **No screen uses this yet**, so `npm run dev` and Reset behave as before.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| T5 | `npm test`, synthetic team | One sheet per assistant per area, unfinished teammate named without instructions | As expected, no text from another area | Pass at model level | tests/sheets.test.mjs |
| T3 | Move a teammate after copying | Both sheets change, old chat told to stop | As expected. Access, approvals and tasks still not modeled | Partial | tests/sheets.test.mjs |
| Privacy | Synthetic marker in Health's answers with separate chats | Absent from Trainer's part | Absent | Pass | tests/sheets.test.mjs |
| Regression | `npm test`, `npm run check` | All pass | 80 passed, 0 failed, 0 skipped. Links and fixtures valid | Pass | tests/ |

No sheet has been pasted into a real assistant, so how well one follows it is unknown. Copying records text only and never shows that an assistant read it.

Next step — step 3 of docs/DELIVERY.md, the first-run and team screens in demo/workspace.mjs, including on-screen review of a converted setup.

## 2026-12-21 · Team screens in personal mode

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. Step 3 of docs/DELIVERY.md. Run `npm run dev -- --personal` and open http://127.0.0.1:8765/. Added demo/team-view.mjs, demo/dialog.mjs and tests/team.browser.mjs. Changed demo/sheets.mjs (records each copied part), demo/workspace.mjs (shares the dialog helper), demo/workspace.css, server/assets.mjs and related tests and docs. The default demo is unchanged for users.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| T1, T2, T4–T7 | Chrome at 320, 390, 768 and 1280 px, all requests intercepted, synthetic data | First run resumes, one sheet per assistant, Health warning, reviewed conversion, original kept | As expected, no page overflow or script errors | Pass for exercised paths | tests/team.browser.mjs |
| T3 | Move Trainer to Muse, then pause | Answers kept, both sheets change | As expected. Access, approvals and tasks not modeled | Partial | tests/team.browser.mjs |
| T8, T9 | Remove, independent review label | — | Not implemented | Unrun | tests/ACCEPTANCE.md |
| Keyboard | Enter submits, Escape closes, focus returns to the opened row | Reachable | As expected. No full keyboard-only pass | Partial | tests/team.browser.mjs |
| Demo | tests/workspace.browser.mjs at four widths | Unchanged | Failed before this change on an outdated label. Corrected that test line, then passed | Pass | tests/workspace.browser.mjs |
| Regression | `npm test`, `npm run check`, `npm run build` | All pass | 80 passed, 0 failed, 0 skipped. Links and build valid | Pass | tests/ |

The browser checks need an existing Playwright install through NODE_PATH and Chrome. No real saved setup, live Crosswalk, personal server or assistant was used. Screen readers and other browsers are untested. The personal branches in demo/workspace.mjs are now unused and stay until step 6.

Next step — step 4 of docs/DELIVERY.md, removing teammates, assistants and areas in demo/team.mjs and demo/team-view.mjs, checked by T8.

## 2026-12-21 · Removing teammates, assistants and areas

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. Step 4 of docs/DELIVERY.md. Run `npm run dev -- --personal`. Changed demo/team.mjs, demo/sheets.mjs, demo/team-view.mjs, demo/workspace.css, their tests and the docs. The default demo is unchanged.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| T8 | Chrome at 320, 390, 768 and 1280 px, synthetic data. Cancel then remove a teammate, an assistant and an area | Affected teammates listed first, others kept, old chats get a stop notice | As expected. Open Crosswalk work cannot be detected, so the app shows a reminder | Partial | tests/team.browser.mjs |
| Board | Try to remove the original area | Refused | No button, and the model rejects it | Pass | tests/team.test.mjs |
| Regression | `npm test`, `npm run check`, `npm run build`, both browser checks | All pass | 84 passed, 0 failed, 0 skipped. Links, build and browser checks passed | Pass | tests/ |

Removal cannot be undone. No real setup, live Crosswalk or assistant was used. T9 and linking tasks to teammates remain unbuilt.

Next step — step 6 of docs/DELIVERY.md, moving the default demo to assistants and teammates in demo/fiction.mjs.

## 2026-12-22 · The default demo uses the new model

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. Step 6 of docs/DELIVERY.md. Run `npm run dev` and open http://127.0.0.1:8765/. Both modes now share demo/team-view.mjs. demo/workspace.mjs holds only the simulated tasks, and its unused personal code is gone. Rewrote demo/fiction.mjs and its tests. Changed demo/index.html, demo/activity.mjs, demo/workspace.css, both browser checks and the docs.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| Demo | Chrome at 320, 390, 768 and 1280 px, all requests intercepted | Revise, approve, hand off, miss a pickup, add an area, reload, reset | As expected, no page overflow or script errors | Pass for exercised paths | tests/workspace.browser.mjs |
| T8, simulated tasks | Remove the owner of an open task, then its area | Work listed first, task waits for a new owner | As expected | Pass in the demo | tests/workspace.browser.mjs, tests/fiction.test.mjs |
| T9, simulated tasks | Ask for a review on the same assistant, then on another | First labeled a self-check | As expected | Pass in the demo | tests/workspace.browser.mjs, tests/fiction.test.mjs |
| Storage | Sentinels in `openstaff.areas.v1`, `openstaff.team.v2` and `openstaff.demo.v1` | Unchanged | Unchanged | Pass | tests/workspace.browser.mjs |
| Portraits | A post signed with a teammate's name | Its portrait | Missing in personal mode since the team screens were added. Fixed in both modes | Pass | tests/team.browser.mjs |
| Regression | `npm test`, `npm run check`, `npm run build`, both browser checks | All pass | 87 passed, 0 failed, 0 skipped. Links, build and browser checks passed | Pass | tests/ |

Edits made in the earlier demo are kept in the browser but not loaded. The running server, live Crosswalk, real assistants, screen readers and other browsers were not tested. The older sample dashboard is unchanged. The setup functions in demo/staff.mjs are now used only by tests. Its storage key and questions are still needed.

Next step — decide whether to retire the sample dashboard at demo/sample.html, which still shows roles “played by” agents.

## 2026-12-22 · The sample dashboard is retired

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. This completes step 6 of docs/DELIVERY.md. Removed ten files that only the dashboard used from demo/: sample.html, board.mjs, chat.mjs, conversations.mjs, delegation.mjs, organization.mjs, data.mjs, model.mjs, life.mjs and assignments.mjs. A runnable copy with its tests is in archive/sample-dashboard.tar.gz, which is not published. demo/exports.mjs now holds only the replay's sample content and starter. Changed server/assets.mjs, tools/openstaff.mjs, tools/package-replay.mjs, tests and docs. Links to removed files in earlier entries here became plain text.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| Archive | Unpack elsewhere, run its tests, open it in Chrome | Works alone | 36 passed, page loaded without errors | Pass | archive/sample-dashboard.tar.gz |
| Old address | Local demo server, open /demo/sample.html and /demo/?view=chat | Opens the demo | As expected. A hosted copy returns not found for the first | Pass locally | tools/openstaff.mjs |
| Kept pages | Replay, its starter download, the offline replay and the personal task list in Chrome | Still work | As expected. Repackaging the replay gives the same content | Pass | tests/demo.test.mjs |
| Published files | `npm run build` | No dashboard, handbook fixtures or archive | 23 files, down from 37 | Pass | server/assets.mjs |
| Regression | `npm test`, `npm run check`, both browser checks at four widths | All pass | 55 passed, 0 failed, 0 skipped. The other 32 tests covered only the dashboard and are in the archive | Pass | tests/ |

demo/board.css still carries unused dashboard styles, because the replay and personal list share the file. Saved dashboard settings in the browser (`agent-board.setup.v1`) are left alone. The hosted build, personal server, live Crosswalk and real assistants were not tested.

Next step — try one setup sheet in a real assistant, which only the owner can do, then step 5 of docs/DELIVERY.md, keeping template questions in one place.

## 2026-12-22 · Easier setup

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. Step 5 of docs/DELIVERY.md, plus a simpler first run in both modes. Run `npm run dev -- --personal`. Added demo/templates.mjs and tests/templates.test.mjs. Changed demo/team-view.mjs, demo/team.mjs, demo/sheets.mjs, demo/workspace.mjs, demo/workspace.css, demo/index.html, server/assets.mjs, blueprints/ROLES.md, tests and docs.

Measured by script for Duet, Muse and a custom agent running six teammates in Life and Business, up to the last copied sheet.

| | Before | After |
|---|---|---|
| Clicks | 47 | 18 |
| Fields filled or changed | 18 | 5 |
| Written answers | 18 | 0 |
| Sheets to paste | 5 | 5 |

The six teammates' questions now wait for the assistant to ask them, so that effort moves to the chat and is not counted above. No person has timed either version.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| T10, T6, T7 | Chrome at 320, 390, 768 and 1280 px, synthetic data | One screen, resumes after reload, Health warning, open questions in the sheet | As expected, no page overflow or script errors | Pass for exercised paths | tests/team.browser.mjs |
| Templates | Compare app and docs, and the questions behind older saved answers | Identical | Identical | Pass | tests/templates.test.mjs |
| Escaping | A teammate name containing HTML | Shown as text | The Remove button inserted it as HTML. Fixed | Pass | tests/team.browser.mjs |
| Regression | `npm test`, `npm run check`, `npm run build`, both browser checks | All pass | 57 passed, 0 failed, 0 skipped. Links, build and browser checks passed | Pass | tests/ |

Removed from the screens: the “What is it?” question about each assistant, which nothing used, and Save draft, because blank answers are now allowed. Drafts saved earlier still open. No sheet has been tried in a real assistant, so whether one asks its open questions first is unknown.

Next step — let the owner save the setup to a file and load it in another browser, because each address and browser keeps its own copy.

## 2026-12-22 · Back up and move a setup

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. Step 7 of docs/DELIVERY.md, personal mode only. Run `npm run dev -- --personal`, then choose “Back up or move”. Added demo/setup-file.mjs and tests/setup-file.test.mjs. Changed demo/team-view.mjs, demo/workspace.css, server/assets.mjs, both browser checks and docs.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| T11 | Chrome at 320, 390, 768 and 1280 px, synthetic data. Save, then load in a page with empty storage | Same setup, sheets still marked as copied | Identical saved data | Pass | tests/team.browser.mjs |
| T11 | Load over another setup, cancel, save first, edit from another tab | Nothing replaced without the owner's choice | As expected | Pass | tests/team.browser.mjs |
| Bad files | 7 other files, 3 other versions, 20 kinds of damage, one oversized file | Refused, saved setup unchanged | Refused | Pass | tests/setup-file.test.mjs, tests/team.browser.mjs |
| Privacy | A planted unknown field in the setup | Left out of the file | Left out | Pass | tests/setup-file.test.mjs |
| Regression | `npm test`, `npm run check`, `npm run build`, both browser checks | All pass | 61 passed, 0 failed, 0 skipped. Links, build and browser checks passed | Pass | tests/ |

Not run: Safari, Firefox, a real phone, the personal server and the owner's own setup. The file is not encrypted. It always contains every area. Loading replaces and does not merge.

Next step — the owner pastes one setup sheet into Duet or Muse and notes whether it asks its open questions before taking work.

## 2026-12-22 · Your workspace is the default

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. `npm run dev` now opens the owner's workspace with all areas. `npm run dev -- --demo` opens the demo. `--personal` still works. Earlier entries describe the commands as they were then. Changed tools/openstaff.mjs, code comments and docs. Added tests/start.test.mjs.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| Default | Start the real server with no option and with `--personal`, request the page | Owner's workspace | As expected | Pass | tests/start.test.mjs |
| Demo | Start with `--demo`, request the page and both API routes | Demo page, API returns 404 | As expected | Pass | tests/start.test.mjs |
| Conflict | `--demo` with `--personal`, `--board` or `--snapshot` | Refuses to start | Refused | Pass | tests/start.test.mjs |
| Regression | `npm test`, `npm run check`, `npm run build`, both browser checks | All pass | 64 passed, 0 failed, 0 skipped. Links, build and browser checks passed | Pass | tests/ |

`npm run lan` follows the same default, so it now serves live tasks if a Crosswalk is configured. It still requires the LAN password and is unencrypted. Vercel deployments still show the demo unless `OPENSTAFF_MODE=personal` is set. Not run: the LAN server, a live Crosswalk read, a deployment.

Next step — decide how Work and Business should each connect to their own Crosswalk board.

## 2026-12-22 · A Crosswalk board for each area

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. Step 8 of docs/DELIVERY.md. Run `npm run dev`, then open Area settings. Added server/boards.mjs, api/boards.js and tests/boards.test.mjs. Changed the server and API routes, demo/team.mjs, demo/team-view.mjs, demo/crosswalk.mjs, demo/sheets.mjs, demo/setup-file.mjs, tests and docs. An existing `.env.local` keeps working unchanged.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| T12 | Chrome at 320, 390, 768 and 1280 px, two synthetic boards, one reply held back during a switch | Each area shows only its own tasks | As expected | Pass | tests/team.browser.mjs |
| T12 | Request unknown, misspelled, combined and keyless boards | Refused, nothing read | Refused | Pass | tests/boards.test.mjs |
| T12 | List boards with and without the site password | Names only, after sign-in | As expected | Pass | tests/boards.test.mjs |
| Sharing | Give two areas one board, on screen and in a setup file | Refused | Refused | Pass | tests/boards.test.mjs |
| Local server | Scratch copy with fake keys, requests that stay on the computer | Two names listed, 503 without a key, 404 for an unknown board | As expected | Pass | Manual run |
| Regression | `npm test`, `npm run check`, `npm run build`, both browser checks | All pass | 71 passed, 0 failed, 0 skipped. Links, build and browser checks passed | Pass | tests/ |

Not run: any live Crosswalk read, a Vercel deployment, the LAN server and the owner's own setup. OpenStaff cannot tell whether a key is read-only or limited to one board.

Next step — the owner adds a second board and key, chooses it for Business and confirms that each area shows the right tasks.

**Follow-up, same day.** One key can now cover every board. A numbered board uses `CROSSWALK_KEY` unless it has its own. Unlisted boards are still refused, even if the key could open them ([tests](tests/boards.test.mjs)). The 503 case in the table above now needs no key at all. All checks were rerun and pass. No live read has been made.

## 2026-12-22 · Create a board from an area

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. Step 9 of docs/DELIVERY.md, approved by the owner. This is the first change OpenStaff can make in Crosswalk. Added server/my-boards.mjs, demo/new-board.mjs and tests/my-boards.test.mjs. Changed tools/openstaff.mjs, server/local-config.mjs, demo/team-view.mjs, demo/crosswalk.mjs, tests and docs.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| T13 | Real local server in a scratch copy, fake Crosswalk. Create, list, read | One private board, then readable | As expected | Pass | tests/my-boards.test.mjs |
| T13 | Taken name, limited key, connection lost before and after creation, two requests at once | Nothing created twice or assumed | As expected | Pass | tests/my-boards.test.mjs |
| T13 | Other origins, bad names, unknown actions, extra fields | No Crosswalk call, or only the fixed private request | As expected | Pass | tests/my-boards.test.mjs |
| T13 | Chrome at 320, 390, 768 and 1280 px. Preview, errors, double submit, existing board, read-only key | One request, form kept on failure | As expected | Pass | tests/team.browser.mjs |
| Availability | `--demo` and `--board` sessions | Cannot create | 404 and 405 | Pass | tests/my-boards.test.mjs |
| Regression | `npm test`, `npm run check`, `npm run build`, both browser checks | All pass | 80 passed, 0 failed, 0 skipped. Links, build and browser checks passed | Pass | tests/ |

Unverified: no real board has been created or listed. Crosswalk's public docs name the fields of a board list but not its exact layout, so existing boards may not appear in the menu until that is confirmed. Creation does not depend on it. The LAN server was not started. Whether an “add only” key can create boards is not documented.

Next step — the owner creates the first real board for Business and confirms it appears in Crosswalk as private.

**Follow-up, same day.** The owner created the first real board from OpenStaff and reports that it worked. The implementing session did not see it. Listing existing boards is still unconfirmed.

## 2026-12-22 · Clearer assistant setup and wider panels

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. The owner found assistant setup odd and the panel too narrow. Assistants are now picked or added one at a time instead of typed as a list. Jobs are cards with their assistant beside them. One Assistants screen adds, renames, removes and describes them. Panels are up to 1024 px wide instead of 512 px, and keep their title, buttons and errors in view. Changed demo/team-view.mjs, demo/dialog.mjs, demo/workspace.css, both browser checks and docs. Saved data has the same format.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| T1, T6 | Chrome at 320, 390, 768 and 1280 px. Pick, add, repeat and unpick assistants, add listed and custom jobs | Right team, no duplicates, clear errors | As expected | Pass | tests/team.browser.mjs |
| Assistants | Add, rename, set separate chats, remove. Duplicate name | Saved at once, focus kept, duplicate refused | As expected | Pass | tests/team.browser.mjs |
| Layout | Every checked panel at the four widths | No overflow, buttons at the bottom edge | As expected after a fix for content showing below them | Pass | Both browser checks, screenshots |
| Effort | Three assistants, six teammates, two areas | Count recorded | 21 clicks, 5 fields, 0 answers. Before: 18 clicks, 5 fields | Measured | Scratch script |
| Regression | `npm test`, `npm run check`, `npm run build`, both browser checks | All pass | 80 passed, 0 failed, 0 skipped. Links, build and browser checks passed | Pass | tests/ |

Not run: Safari, Firefox, a real phone, a screen reader and the owner's own setup.

Next step — the owner reloads the page and reviews the Assistants screen with their own setup.

## 2026-12-22 · Each product's own word for a chat

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. Duet, Muse, Grok and Dot separate topics differently, so the app now says channel, side chat or Bot, and suggests whether the assistant can keep them apart. The owner confirms the answer. Privacy notes say what each product shares and also appear when an assistant gets a job in a second area. Changed demo/sheets.mjs, demo/team-view.mjs, tests and docs. Saved data and the text of setup sheets have the same format.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| T14 | Known, unknown and custom assistants. Labels, suggestions and notes | Suggested, never set. Sheet text unchanged | As expected | Pass | tests/sheets.test.mjs |
| T14 | Chrome at 320, 390, 768 and 1280 px. Split Muse, add a job in a second area | Side chats named by area and teammate, note shown | As expected | Pass | tests/team.browser.mjs |
| Regression | `npm test`, `npm run check`, `npm run build`, both browser checks | All pass | 83 passed, 0 failed. Links, build and browser checks passed | Pass | tests/ |

Unverified: product behavior comes from [published pages](docs/ARCHITECTURE.md#what-each-product-calls-it) and was not tested in an account. Meta's help page did not load in full. The suggestions carry the date they were checked and will go stale.

Next step — the owner pastes one setup sheet into a Duet channel and one into a Muse side chat, and confirms that each answers only as its own teammate.

**Follow-up, same day.** The original area can now be removed like any other, as long as one area stays. Changing another area's board no longer assumes it exists. All checks above were rerun and pass, with new cases in [the model tests](tests/team.test.mjs) and [the browser check](tests/team.browser.mjs).

## 2026-12-22 · Crosswalk setup steps in setup sheets

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. When an area has a board, each sheet now walks its chat through connecting to Crosswalk, taking its own name and number, reading the board's rules, describing its job, agreeing on checks and showing that it works. It then explains tasks, messages and owner decisions. Connection steps differ for Duet, Muse, Grok, Dot and Claude Code, with general steps for the rest. The sheet panel tells the owner how to connect first. Without a board, the sheet says the owner passes messages along. Changed demo/sheets.mjs, demo/team-view.mjs, tests, docs and the worked example. Saved data has the same format. Sheets copied earlier now show as needing another copy.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| T15 | Separate and shared chats, five products, a custom assistant, no board | One distinct name per chat, matching steps, none without a board | As expected | Pass | tests/sheets.test.mjs |
| T15 | Chrome at 320, 390, 768 and 1280 px. Open a sheet for an area with a board | Steps to connect shown, no overflow | As expected | Pass | tests/team.browser.mjs |
| Regression | `npm test`, `npm run check`, `npm run build`, both browser checks | All pass | 85 passed, 0 failed. Links, build and browser checks passed | Pass | tests/ |

Unverified: no assistant has followed a sheet yet. The steps come from Crosswalk's published pages and tool descriptions, read on December 22, 2026, and will go stale. Taking a separate number for a chat on a shared sign-in was not tried.

Next step — the owner pastes one sheet and confirms that the chat reports its own name, number and board.

## 2026-12-22 · Folders for Claude Code and Codex

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. Claude Code and Codex now keep one folder per teammate. Each sheet can be copied or downloaded as CLAUDE.md or AGENTS.md, with a suggested folder name. It tells the assistant to keep answers and Crosswalk details in openstaff-notes.md, because the file is read again every session. Codex also has its own Crosswalk connection steps. Changed demo/sheets.mjs, demo/team-view.mjs, tests and docs. Saved data has the same format.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| T16 | Two teammates on each product, split, one paused, a custom agent with the same name | Right file, folder and stop notice. No file wording in chat sheets | As expected | Pass | tests/sheets.test.mjs |
| T16 | Chrome at 320, 390, 768 and 1280 px. Split Claude Code and download a sheet | CLAUDE.md downloads and counts as copied, no overflow | As expected | Pass | tests/team.browser.mjs |
| Regression | `npm test`, `npm run check`, `npm run build`, both browser checks | All pass | 86 passed, 0 failed. Links, build and browser checks passed | Pass | tests/ |

Unverified: no sheet was run in Claude Code or Codex. File behavior comes from [published pages](docs/ARCHITECTURE.md#what-each-product-calls-it), and parts of the Codex pages were read as summaries.

Next step — the owner saves one sheet in a new folder, opens a session there and confirms that it answers only as that teammate.

## 2026-12-22 · A teammate can stay off its area's board

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. In an area with a board, the teammate form now asks whether that teammate uses it. If not, its sheet says not to use Crosswalk, and others are told the owner passes messages along. This suits an assistant that asks before every Crosswalk call. Saved data gains one optional field, `offBoard`. Older setups and files load unchanged. Changed demo/team.mjs, demo/setup-file.mjs, demo/sheets.mjs, demo/team-view.mjs, tests and docs.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| T17 | Turn it off and on, share a chat, save and load a file | No board details in its sheet. The choice survives and leaves nothing behind | As expected | Pass | tests/sheets.test.mjs |
| T17 | Chrome at 320, 390, 768 and 1280 px. Change it in the form | The sheet follows, no overflow | As expected | Pass | tests/team.browser.mjs |
| Regression | `npm test`, `npm run check`, `npm run build`, both browser checks | All pass | 87 passed, 0 failed. Links, build and browser checks passed | Pass | tests/ |

Unverified: the setting is an instruction. It does not remove an assistant's access to Crosswalk.

Next step — the owner pastes the changed sheets and confirms that a teammate set to stay off the board does not call Crosswalk.

## 2026-12-22 · A fuller board charter and clearer handovers

OpenStaff 0.1.0, standalone openstaff/ without Git metadata. New boards now start with a charter that lists what needs the owner's approval and how work moves. Setup sheets for areas with a board ask for acceptance before a handover counts, leave tasks meant for others alone, ask for a short note after each decision and for how a result is known, and end quiet checks. This follows a review of similar products, where Crosswalk's documentation showed that another agent can receive or claim a task its assignee hasn't checked for. Changed demo/new-board.mjs, demo/sheets.mjs, tests, demo/README.md and docs/COORDINATION.md. Saved data has the same format. Copied sheets for areas with a board now show as needing another copy. Sheets without a board are unchanged.

| Check ID | Input and command or interaction | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| T18 | Charter for a new board. Sheet with and without a board | Approval, acceptance and evidence rules present. None without a board | As expected | Pass | tests/my-boards.test.mjs, tests/sheets.test.mjs |
| T13, T15 | Chrome at 320, 390, 768 and 1280 px. Preview and create a board, open a sheet | Longer text readable, no sideways overflow | As expected. The charter is now long enough that the panel scrolls | Pass | tests/team.browser.mjs, screenshots of the create panel at 390 and 1280 px |
| Regression | `npm test`, `npm run check`, `npm run build`, both browser checks | All pass | 89 passed, 0 failed, 0 skipped. Links, build and browser checks passed | Pass | tests/ |

Unverified: the charter and sheets are instructions, and no assistant has followed them yet. The Crosswalk account settings and the limit on which agents can use a board come from its published reference and were not tried. No live board was read or changed. Boards created earlier keep their old charter.

Next step — the owner turns off task moving in Crosswalk, pastes one changed sheet into Duet and hands it a test task. It should post that it accepts before starting.
