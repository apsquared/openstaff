# OpenStaff delivery plan

## Close the gap with the model

The docs define [assistants, teammates and areas](ARCHITECTURE.md). The [personal workspace and the demo](../demo/README.md) now use them. Work through these steps in order. None of them changes live access.

| Next step | What a person can do | Check before moving on |
|---|---|---|
| 1. Data model (done) | [team.mjs](../demo/team.mjs) holds assistants, teammates with one area and one assistant, and templates with stable IDs. | [T1–T4](../tests/ACCEPTANCE.md) at the model level. A conversion can be previewed, and accepting it writes `openstaff.team.v2` and leaves `openstaff.areas.v1` untouched. |
| 2. Setup sheets (done) | [sheets.mjs](../demo/sheets.mjs) writes one sheet per assistant per area and tracks which parts changed since they were copied. | T5 at the model level. Sheets cover every ready teammate and list no one from another area. |
| 3. First run and team view (done) | List assistants, add teammates, see what each runs on. Review and accept the conversion of a saved setup. | T4 on screen, T6 and T7. Keyboard and phone paths work. |
| 4. Move, pause and remove (done, except open work) | Move, pause or remove a teammate. Remove an assistant or area after seeing what it affects. | T3 and T8. The app reminds the owner about open work but cannot check it, because Crosswalk tasks are not linked to teammates. |
| 5. One set of templates (done) | Ten jobs and Custom come from [templates.mjs](../demo/templates.mjs). [Job templates](../blueprints/ROLES.md) repeats them for readers. | A test fails if the two differ. |
| 6. Demo (done) | See the new model in the example. [workspace.mjs](../demo/workspace.mjs) now holds only the simulated tasks. | T9 in the demo. Demo data stays fictional and separate. The older sample dashboard is [retired](../demo/README.md#team-replay). |
| 7. Back up and move (done) | [setup-file.mjs](../demo/setup-file.mjs) saves a personal setup to a file and loads it in another browser. | T11. Damaged files change nothing. |
| 8. A board for each area (done, not yet read live) | Choose a Crosswalk board per area. [boards.mjs](../server/boards.mjs) keeps the keys on the server. | T12 with synthetic boards, including late replies and missing access. The owner still has to confirm a live read of a second board. |
| 9. Create a board from an area (done, not yet used live) | Create or choose a board in Area settings, without visiting Crosswalk or editing a file. [my-boards.mjs](../server/my-boards.mjs) holds the only write. | T13 with a fake Crosswalk. The owner still has to confirm the first real one. |

**Converting a saved setup.** An agent with several roles becomes one teammate per role in each area. The old agent becomes the assistant they run on, because that is the only information available. An agent with a single role may already be a teammate named after its job, so ask which assistant runs it. “Not sure” leaves the teammate without an assistant until the owner picks one. The owner reviews and corrects everything before saving. A paused role stays paused and a draft stays a draft.

Do not infer a real assistant from a sample role, product name or shared login. Never automatically upload local tasks or copy sample data into an area.

## Original prototype milestones

M0–M3 below explain the earlier handbook and simulation. The dashboard they describe is retired. Their screen lists are historical scope. They do not prescribe personal navigation. Preserve the manual path and safety checks. M4 still governs live validation.

## M0 · Establish a safe baseline

Read the destination instructions, note current version and changed files, and inventory existing examples and tests. Follow [AGENTS.md](../AGENTS.md). Run the supplied checker. Capture the result before changing the kit. Choose the smallest local presentation stack. Prefer an existing frontend project. Otherwise plain HTML, CSS and ES modules served by a local static server are a sufficient default. Keep data local. Record the choice and its rationale.

**Exit** A newcomer can find the two entry points, the existing project still works, and the status report identifies gaps. No setup has touched a live account.

## M1 · Prove the portable starter

Follow the owner entry as an unfamiliar reader. Run the setup interview with invented answers. Produce an example organization, capability map, private record template, one completed plan and an open calendar decision. Reuse the role definitions and fixtures provided. Check the corrected plan independently by arithmetic. Perform a fresh-context resume when possible. Add an example showing the before/after diff for a rerun with a local edit. Document the exact files supplied to each session.

**Exit** Tests H1–H5 have recorded outcomes. A person can follow the example manually. Label missing external or second-host validation as pending. Continue with the demo without claiming those tests passed.

## M2 · Build the personal demo

Implement a working local experience and shared state following [the behavior contract](BEHAVIOR.md). Deliver Today, My Team, agent detail, a linked decision, role reassignment, handoff preview and a safe showcase preview. Use the full roster for the visual and a small subset for the detailed workflow. A clear reset restarts the fiction. Include the calendar failure and the missed pickup. Make every visible control functional or clearly marked unavailable. Give each visible feature a useful empty state.

**Exit** Reproduce tests D1–D7, P1 and V1–V3. Provide setup and reset steps, test output and desktop/mobile observations. A ten-second walkthrough should make sense without narration.

## M3 · Complete the prototype

Add My Life, Conversations, Work, Decisions, Memory, Agent Library and Settings with linked detail views. Add the dinner/social, household, career and business stories, weekly impact, interactive setup, accessible team replay, configurable showcase and three export sizes. Test all controls against shared state. Avoid duplicate task storage.

**Exit** All applicable tests in [the matrix](../tests/ACCEPTANCE.md) have evidence. Use a synthetic guided demonstration and a separate manual onboarding run. Keep an honest list of outstanding checks.

## M4 · Validate before connecting anything

Separate authorization required for a real pilot. Start read-only with one real process and an established task store. Measure ten preselected handoffs, separating acknowledgment from on-time completion. Include missed route, duplicate and blocked cases, and identify the recovery owner for each. Run a seven-day digest. Record pain the native tools missed. Target nine successful pickups and completions out of ten eligible routine cases. Report intentional failures separately with denominators and raw counts. If there are fewer than ten routine cases, extend the pilot before declaring the target met.

Promote to live automation only with scoped access, an expected-cost estimate, known failure handling, pause and revocation steps and actual observations. A beautiful public demo does not depend on live access. No additional service until a real limitation and removal path are documented.

## Later contributions

Port the 13 original examples incrementally. Add create-agent, diagnose-organization, evaluate-agent, curate-memory and review-outcomes skills. Invite community recipes. Prefer a written pattern and test over new dependencies. Preserve a manual substitute for every provider. Before release resolve licensing, inspect examples for private data and confirm external onboarding in under 15 minutes as a target, never as an unmeasured claim.
