# OpenStaff experience

**Personal workspace.** This page is the design target for [assistants, teammates and areas](ARCHITECTURE.md). Most of it is built. The [runtime guide](../demo/README.md) describes what works. The first screen should answer three questions at a glance. Where am I? Who is on my team? What needs attention?

## First run

1. **What assistants do you have?** Pick common names or add any other, including a custom agent. One is enough to continue. These are only labels. Nothing connects.
2. **Where do you want help first?** Offer Life, Work, Business or a custom name.
3. **Who do you want on the team?** Show templates and “Something else” on the same screen. Each job is a card. Tick one or several. A ticked card shows a choice of assistant, hidden when there is only one. Ask no setup questions here.
4. **Paste your setup sheets.** Show them together, one per assistant, each with a Copy button. Claude Code and Codex sheets can also be downloaded as the file their folder needs. Ask about separate chats here, only when teammates share an assistant. End with a sentence the owner can say to check that it worked.

The built version starts in Life and asks for the area name only when you add another area. For three assistants and six teammates in two areas this takes 21 clicks and 5 fields, down from 47 clicks, 18 fields and 18 written answers. Picking assistants one by one costs 3 clicks more than the earlier comma-separated box, and is easier to understand.

**Panels.** Give setup screens the width of the page, with jobs and assistants as cards in two columns, or one on a phone. Keep the title, the main button and any error in view while the rest scrolls. Say in one line what the main button will do, such as “3 new teammates on 2 assistants”.

Let the owner leave after any step and resume. Never ask for a provider before explaining that several teammates can share it.

## Open an area

Return to the last area used if it is still accessible. Otherwise offer the remaining areas. With one area, go straight there. When a connection is missing, explain how to connect the area's Crosswalk. Never fill an empty area with fictional work.

```text
Life ▾                                      Area settings

Team                                         Add teammate
Chief of staff   runs on Duet
Trainer          runs on Duet
Health           runs on Duet · setup unfinished
Calendar         runs on Muse

Setup sheets
Duet · 3 teammates                  Changed since copied
Muse · 1 teammate                               Up to date

Tasks                                  Crosswalk · Refresh
Plan three workouts                   Trainer · In progress
Decide whether to book                        Sam · Waiting
```

This is a fictional layout with future ownership data. Show only fields the source actually supplies. Distinguish an empty list from a failed read and show the last successful check. “Up to date” means the sheet has not changed since it was copied. It does not mean the assistant is following it.

Use the area name to switch. The team and tasks change together. A task opens in context with the next step, evidence and any decision.

## Watch the team work together

The root URL opens the current area. Keep Team beside one activity view with **Tasks** and **Conversations**. The latter shows recent Crosswalk briefs on request. Use recognizable portraits, the original author labels, timestamps when available and explicit reply links. A replay follows those same posts in order with pause, restart and a reduced-motion alternative. It never invents typing, activity, ownership or a reply. A quiet board stays quiet.

Keep the old local list and the replay at their own addresses outside the workspace navigation. Do not mix their data into conversations.

## Add a teammate

**Add teammates** opens the same screen as first run, without the jobs already on the team. The job is the name until the owner changes it. [Setup questions](../blueprints/ROLES.md) are optional in the app. The assistant asks the rest. Try one safe example before finishing. Show unfinished setup beside the teammate and resume it from there.

**A teammate's profile** shows its job, answers, limits, what it runs on and its open work. From there the owner can edit answers, move it to another assistant, pause it or remove it after handling open work.

**Moving a teammate** previews what stays (name, job, answers, limits, history) and what must be redone (access, chat, check-in and both setup sheets).

**Sharing an assistant** shows one line on privacy when a sensitive job such as Health joins others. “Duet channels share one memory.” For a product OpenStaff doesn't know, say that memory may be shared. Show the same line when an assistant gets a job in a second area. Offer a different assistant. Do not block the choice.

**Example.** Sam has Chief of staff on Duet and adds Trainer, also on Duet. The team now lists two teammates. Duet's Life sheet covers both and is marked as changed until Sam copies it again.

## Manage assistants

One screen, outside any area, to add, rename and remove them. Each change is saved as it is made. Each entry shows the teammates it runs in every area, whether it keeps separate chats (with a suggested answer for products OpenStaff knows), and what has been verified and when. Removing one lists its teammates first and offers another assistant or “Decide later”. Teammates left without one stay on the team, clearly marked. Show stop notices for old chats before removal, because they cannot be shown afterwards.

## Back up or move

One button at the foot of the page covers both saving and loading. A browser without a team also offers to load a file beside the first step. Show the teams in a file before using it, and make Cancel the default when it would replace a setup.

## Keep the main view small

| Earlier idea | Where it belongs |
|---|---|
| Today, overview, dashboard, My Life | The selected area |
| My Team, departments, agent library, roles | Teammates in this area |
| Assignments, local to-dos, Crosswalk tasks | Shared tasks come from this area's Crosswalk. Preserve old local items separately until the owner decides what to do with them. |
| Decisions, evidence, history | Inside the task that needs attention |
| Provider choices, “played by” | “Runs on” for each teammate, and the assistants list |
| Memory, permissions | The teammate or assistant concerned |
| Simulated chat, showcase and image exports | Retired with the sample dashboard |
| Replay | A separate example, reachable without personal data |

Keep actions and posting in the assistant’s own environment. Show only observed Crosswalk task data. Never suggest that saving a teammate, copying a sheet or refreshing a page starts an assistant.

## Interaction and accessibility

Keep the selected area and destination visible on phones. Use text alongside status colors, distinct teammate portraits, keyboard navigation, visible focus and announced loading or failure states. Test at 390×844, 768×1024 and 1440×900. Long names must wrap. At larger team sizes offer search before adding organizational levels. A paused teammate, unassigned task or disconnected area should show the next available action.

## Separate sample

Keep the [reader test](../tests/READER-TEST.md) and [existing replay](../demo/replay.html) accessible independently. Preserve controlled playback, reduced motion, synthetic labels and original portraits. Use approved synthetic fields throughout rendered text, metadata and accessibility labels. No personal records, identifiers, private transcripts, automatic posting or analytics. A downloaded starter carries no grants.

## Interactive demo walkthrough

The demo uses the same team screens as the personal workspace, with a fictional team and simulated tasks.

Open Life to see a proposed walking plan. Follow the conversation, ask for a change or approve the exact proposal. Approval closes only the demo task. The thread records the decision. No outside action follows. Tasks and Conversations are two views of the same work.

Each area has a local, simulated Crosswalk. Teammates that are ready can receive demo tasks. Choose one, and optionally another for a review. Label a review on the same assistant a self-check. Only teammates in that area can participate. Show who owns the task, who is being asked and what happens next. A missed pickup leaves responsibility with the existing owner until acceptance. Keep history visible after renaming, pausing or removing a teammate. A task whose owner was removed says so and waits for a new one.

Let people create an empty area, add a teammate, finish its setup, practice a handoff, return after reload and reset just the demo with confirmation. No demo setup grants live access.
