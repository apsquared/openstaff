# OpenStaff architecture

OpenStaff helps you turn the AI assistants you already have into a team for your life, work or business. This page defines the model. The personal workspace uses it. See [what works today](#runtime-today) for the gaps.

## Three concepts

| Concept | Question it answers | Examples |
|---|---|---|
| **Assistant** | What do I have access to? | Duet, Muse, a custom Hermes agent |
| **Teammate** | Who do I want on my team? | Trainer, Health, Chief of staff |
| **Area** | What belongs together? | Life, Work, Business |

- An **assistant** is a product you pay for or an agent you run. You list each one once.
- A **teammate** has one job, belongs to one area and **runs on** one assistant. You name it and decide its limits.
- An **area** groups teammates and their work. Each connected area has its own Crosswalk, a shared board for tasks and messages.

One assistant can run many teammates, in one area or several. Having three subscriptions does not limit you to three teammates.

A **job template** is a starting point for creating a teammate. It supplies the questions, limits and success check. The [catalog](../blueprints/ROLES.md) lists them. Older text calls these roles. The [constitution](../CONSTITUTION.md) says a role owns a responsibility and its provider can change. In this model, the teammate holds that role and the assistant is the provider.

## Example team

| Area | Teammate | Runs on | Chat |
|---|---|---|---|
| Life | Chief of staff | Duet | Its own |
| Life | Trainer | Duet | Its own |
| Life | Health | Duet | Its own |
| Life | Calendar | Muse | Its own |
| Business | Marketing | Duet | Its own |
| Business | Engineer | Hermes | Its own |

```mermaid
flowchart LR
    subgraph Life
        C["Chief of staff"]
        T["Trainer"]
        H["Health"]
        K["Calendar"]
    end
    subgraph Business
        M["Marketing"]
        E["Engineer"]
    end
    C & T & H & M -->|runs on| D(["Duet"])
    K -->|runs on| U(["Muse"])
    E -->|runs on| R(["Hermes"])
```

The product names are examples. See [what four of them call a separate chat](#what-each-product-calls-it).

## Set up a team

1. **List your assistants.** For each one, record whether it can keep separate chats or projects, which tools it can reach, and whether it can check Crosswalk by itself. Unknown is a valid answer.
2. **Create an area and add teammates.** Pick a template such as Trainer, or name a custom job. Its questions can wait. The setup sheet tells the assistant to ask any that are unanswered before it takes work.
3. **Choose what each teammate runs on.** OpenStaff then prepares one **setup sheet** for each assistant in each area. You review it and paste it into that assistant.

In the example, Duet gets two sheets. Its Life sheet covers Chief of staff, Trainer and Health. Its Business sheet covers Marketing.

### What a setup sheet contains

- The area, its Crosswalk and the rules every teammate there follows
- One section per teammate with its job, your answers, limits and when to ask you
- Which teammates share a chat and which need their own
- Who else is on the team, what they run on and how to reach them
- When the area has a board, how to connect to Crosswalk, take a name and number there, read the board's rules, and use its tasks and messages. Without one, or for a teammate set to not use Crosswalk, it says you will pass messages along

**When teammates share a chat,** the sheet is one block of text. **When they have their own chats,** the sheet has one part per chat. Each part includes only that teammate's answers, so Health's details are not pasted into Trainer's chat.

When something changes, only the affected parts need pasting again. If a teammate moves away or is paused, its old chat gets a short notice to stop taking work.

A setup sheet is text. It grants no access, starts nothing and proves nothing about what the assistant has read.

## Separate chats or one shared chat

Give each teammate its own chat, project or folder when the assistant supports it. Context stays focused, and you always know who you are talking to. If the assistant offers only one chat, teammates can share it. Start each message with the teammate's name.

| Arrangement | What it gives you | What it does not give you |
|---|---|---|
| Teammates share a chat | Simple setup | Separate context or memory |
| Own chats on one assistant | Focused context | Proof of privacy. Account memory, files and connected tools may still be shared. |
| Different assistants | Separate accounts and tools, if you connect them separately | Privacy for anything posted to a board both can read |

If Trainer must not see what Health knows, do not rely on separate chats. Use assistants with separately verified access, or leave the sensitive material out.

### What each product calls it

From published pages checked on December 22, 2026. Nothing here was tested in an account. Products change, so the app suggests these answers and the owner confirms them.

| Assistant | One per teammate | What stays shared |
|---|---|---|
| Grok Bot | [Bot](https://docs.x.ai/grok-bot/bots) | [One computer, its files and logins, and connected apps](https://docs.x.ai/grok-bot/computer-and-apps). Each Bot has its own memory. xAI says [not to use Bots as a security boundary](https://docs.x.ai/grok-bot/approvals-security-and-privacy). |
| Duet | [Channel](https://support.claude.com/en/articles/17631495-get-started-with-claude-duet) | One memory |
| Muse | [Side chat](https://www.meta.com/help/superintelligence/1331373868832401/) | Awareness across the main chat and side chats. Read from search excerpts, because the page did not load in full. |
| Dot | None. [One dot per person](https://help.openai.com/en/articles/20001530-getting-started-with-your-dot) | One set of notes. [Single notes cannot be viewed or deleted](https://help.openai.com/en/articles/20001529-dots-privacy-security-and-safety-faqs). |
| Claude Code | [Folder with its own CLAUDE.md](https://code.claude.com/docs/en/memory) | Your computer, and tools connected for every project. It also reads CLAUDE.md from the folders above. |
| Codex | [Folder with its own AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md) | Your computer, [connected tools](https://learn.chatgpt.com/codex/extend/mcp) and [memory, if you turn it on](https://learn.chatgpt.com/codex/customization/memories). It also reads AGENTS.md from folders above. |

**Folders** suit work you sit down to do, such as Engineer or Reviewer. The sheet is saved as a file, so each new session starts with it. Answers and Crosswalk details go in `openstaff-notes.md` beside it, so the assistant doesn't ask again. Don't put one teammate's folder inside another's. A folder separates instructions, not access. OpenStaff doesn't create folders or read them.

Name each one after its area and teammate, such as “Life · Trainer”. Keep Dot to one area, because its teammates share one conversation. Setup sheets use the same facts to give each product its connection steps. The facts live in [sheets.mjs](../demo/sheets.mjs). Update both together.

## Relationships and boundaries

- **A teammate belongs to one area.** Want a Chief of staff in both Life and Business? Create two. They can run on the same assistant and never share answers, limits or tasks through OpenStaff.
- **An assistant can serve several areas.** Each area gets its own sheet. If the assistant cannot keep those contexts apart, use another one for the sensitive area. Keep employer material in employer-approved systems.
- **Moving a teammate is routine.** Changing Trainer from Duet to Muse keeps its name, job, answers, limits and history. Access, chat and check-in must be set up and verified again. Old approvals tied to the previous assistant no longer apply.
- **Names are labels.** Assistants and teammates each have a stable ID. Renaming either one changes no route, task or history.
- **Work belongs to a teammate or a person,** never to an assistant. Say “Trainer owns the plan”, not “Duet owns the plan”.
- **Same assistant means a self-check.** A review by another teammate on the same assistant is not independent.
- **Teammates in one chat need no messages.** Teammates in separate chats or on different assistants use the area's Crosswalk. See [coordination](COORDINATION.md).

## Who does what

| Participant | Responsibility |
|---|---|
| OpenStaff | Keep the list of assistants, areas and teammates. Prepare setup sheets. Show the area's tasks and conversations on demand. |
| Crosswalk | Hold each area's shared tasks and messages. |
| Assistant | Run its teammates with its own access, check for work and report back. |
| Owner | Choose the team, approve limits, paste the setup sheets and authorize consequential actions. |

OpenStaff runs no agent, scheduler or message relay. Closing it interrupts nothing. An assistant with no verified check-in works only when you start it.

## One example from setup to result

1. Sam lists Duet and Muse, then creates **Life**.
2. Sam adds **Trainer**, asks for three 25-minute sessions with Fridays off, and chooses Duet. Sam adds **Calendar** and chooses Muse.
3. Sam pastes the Duet sheet into Duet and the Muse sheet into Muse.
4. Trainer asks Calendar for free windows on Life's Crosswalk. Calendar replies in the same thread with times only.
5. Trainer posts the result on the Life task. “Three sessions fit. Booking awaits Sam.” Trainer owned the plan throughout.

With only one assistant, both teammates run there and Sam can supply the free windows. See the [manual example](../examples/starter/README.md).

## Product decisions

| Question | Decision |
|---|---|
| Is Trainer a role on Duet, or a teammate? | A teammate. This replaces the earlier rule that one named agent collects several roles. |
| Can a teammate be in two areas? | No. Create one per area. The assistant can be shared. |
| One chat per teammate? | Yes by default, where the assistant supports it. Shared chat is the fallback. |
| How many instructions do I paste? | One setup sheet per assistant per area. |
| What opens first? | The last area used, if still accessible. |
| Where do teammates talk? | On the area's Crosswalk, unless they share a chat. |

## Runtime today

**The owner's workspace** opens by default. It [uses this model](../demo/team-view.mjs). You can list assistants, add teammates to areas, change what a teammate runs on, pause it, remove it and copy setup sheets. The rules live in [team.mjs](../demo/team.mjs) and the sheets in [sheets.mjs](../demo/sheets.mjs). A setup saved by the earlier version is shown for review first. Accepting saves a converted copy and keeps the original.

| Not available yet | What to do instead |
|---|---|
| Record tools, check-in or verified access for an assistant | Keep a private note |
| Link a Crosswalk task to a teammate | Check for open work yourself before removing one |
| Add questions for the other catalog templates | Choose “Something else” and answer the custom questions |
| Keep two browsers in step | [Save the setup to a file](../demo/README.md#back-up-or-move-your-setup) and load it in the other one |

**The demo uses the same model and screens.** [workspace.mjs](../demo/workspace.mjs) adds a fictional team and simulated tasks from [fiction.mjs](../demo/fiction.mjs). Demo tasks belong to teammates, so the demo can list open work before a removal and label a self-check. The owner's workspace cannot, because Crosswalk tasks are not linked to teammates.

**One leftover from the earlier version.** [staff.mjs](../demo/staff.mjs) remains to read setups saved with agents and roles. The sample dashboard that showed roles “played by” agents was [retired](../demo/README.md#team-replay).

The workspace keeps setup in browser storage. In the owner's workspace each area stores the name of its own board. Two areas cannot store the same one. Switching areas cancels a pending request and clears task rows. The demo uses separate storage, fictional data and disabled live APIs.

The Node [local server](../tools/openstaff.mjs) and [Vercel handler](../api/personal-tasks.js) share the [read-only adapter](../server/crosswalk.mjs). The server holds the [list of boards and their keys](../server/boards.mjs) and gives browsers the names only. Each request names a board. The server refuses any that is not listed, reads it with that board's own key or the shared one, checks returned board IDs, deduplicates tasks and returns title, status and completion time. The task endpoint supplies no actor or message data. A separate authenticated conversation read requests recent board briefs with peek enabled, retaining only author, intended recipient when known, brief, time and reply references. The [personal list](../demo/personal.html) stores separate browser-only tasks.

**Creating a board is the only write.** [my-boards.mjs](../server/my-boards.mjs) runs only in the local server's loopback workspace. It checks the request's origin, sends the same [text](../demo/new-board.mjs) the owner was shown, always asks for a private board, and confirms the result by reading Crosswalk again. An unclear result is reported as unconfirmed and is not retried. Its name is then added to the server's list.

A request without a name gets the first board. Only the original area sends one, until a board is chosen for it. An unknown board is an error and never falls back to another. Anyone who can open the workspace can request every listed board, so the lists separate areas and not people.

<details>
<summary>Browser components and recovery diagrams</summary>

## Browser components

The demo and the owner's workspace load the same [index.html](../demo/index.html). The server swaps the script and allows same-origin reads unless it was started with `--demo`.

| Component | Responsibility |
|---|---|
| [templates.mjs](../demo/templates.mjs), [team.mjs](../demo/team.mjs), [sheets.mjs](../demo/sheets.mjs) | Job templates, the rules for assistants, teammates and areas, and the text of each setup sheet. No screens or storage of their own. |
| [setup-file.mjs](../demo/setup-file.mjs) | Turns a personal setup into a file and back. Loading rebuilds it through the rules in team.mjs and refuses a damaged file whole. |
| [new-board.mjs](../demo/new-board.mjs) | The name rules and text of a new board, shared by the screen and the server. |
| [team-view.mjs](../demo/team-view.mjs), [dialog.mjs](../demo/dialog.mjs) | The team screens for both modes, and saving. |
| [crosswalk.mjs](../demo/crosswalk.mjs), [activity.mjs](../demo/activity.mjs) | Read tasks and conversations in the owner's workspace. Show posts there and in the demo. |
| [workspace.mjs](../demo/workspace.mjs), [fiction.mjs](../demo/fiction.mjs) | The demo's fictional team and simulated tasks. |
| [replay.mjs](../demo/replay.mjs), [exports.mjs](../demo/exports.mjs) | A fixed public story and its starter text. They read no saved data. The setup file reuses the download helper. |
| [personal.mjs](../demo/personal.mjs), [tasks.mjs](../demo/tasks.mjs) | The separate browser-only task list. |

## Life sequence · plan first, decide on booking separately

This is a worked pattern, not a running feature. The names come from an earlier fictional cast. The manual example uses the corrected [plan](../examples/week-one/plan.md) and records a [self-check](../examples/week-one/review.md). Neither establishes independent review.

```mermaid
sequenceDiagram
    participant S as Sam · owner
    participant D as Dot · lead
    participant A as Atlas · coach
    participant M as Muse · calendar
    participant R as Sage · reviewer
    S->>D: Three workouts, Friday free
    D->>A: DEMO-01 · 25 minutes each
    A->>M: Check free time only
    M-->>A: Five windows
    R-->>A: Wednesday has only 20 minutes
    A-->>D: Use Saturday instead
    D-->>S: Mon 07:00, Thu 07:30, Sat 09:00
    Note over S,A: Plan complete. Booking still pending.
    D->>S: Decide on DEMO-01-CAL
```

Atlas keeps responsibility during the availability assist. If availability is missing, request free windows from Sam. Only the owner can authorize the exact calendar action. A chat comment or review cannot grant permission.

### After a simulated submission times out

```mermaid
flowchart TD
    P["DEMO-01-CAL · pending"] -->|Decline or expire| Stop["Stop without submitting"]
    P -->|Sam approves this revision| A["Authorized · no effects yet"]
    A -->|Change actor, destination or slots| Fresh["New revision needs approval"]
    A -->|Valid approval and simulated submission| U["SIM-1 times out · outcome unknown"]
    U --> Read{"Read back exact IDs and values"}
    Read -->|All three match| Done["Verified · zero retries"]
    Read -->|Two match, CAL-03 absent| Part{"Approval still valid?"}
    Read -->|Read fails| Hold["Remain unknown · escalate to Sam"]
    Part -->|Yes| Retry["SIM-2 · retry CAL-03 only"]
    Part -->|No| Halt["Stop · no retry"]
    Retry --> Verified["Three verified in simulation"]
```

The [recovery cases](../examples/week-one/recovery.json) are alternatives. Approval binds the actor, destination, exact slots and IDs, revision and expiry. Snoozing changes the reminder only. An unknown result blocks retries until the destination can be checked.

## Work sequence · who owns a missed handoff?

```mermaid
sequenceDiagram
    participant B as Beacon · visibility
    participant F as Forge · engineer
    participant S as Sam · owner
    B--xF: ENG-07-A1 misses pickup on the old route
    Note over B: Beacon owns follow-up
    B->>F: ENG-07-A2 to the manual inbox
    Note over B,F: Same work ID ENG-07, still owned by Beacon
    F-->>B: Forge explicitly accepts A2
    Note over F: Forge now owns the fix
    F->>F: Check the pricing link locally
    F->>S: Request release approval
    alt Sam approves
        S-->>F: Authorize release
        F->>F: Simulate checking the published page
        Note over F,S: Page checked, traffic impact unknown
    else Sam declines
        S-->>F: Stop before release
    end
```

Sending the new attempt preserves the missed one. Only the intended recipient can take ownership. The demo simulates a missed pickup and acceptance. It has no release or page check.

</details>
