# Operating patterns from the refined framework

This page uses the [current terms](ARCHITECTURE.md). An assistant is what you have access to. A teammate has one job and runs on an assistant.

This companion preserves sections 3–7 of the original design for traceability. The build sequence lives in [Delivery plan](DELIVERY.md). Paths in the examples represent a future owner's private installation. Use [the fixture](../examples/week-one/HANDOFF.md) for the authoritative demo state. The short handoff shown here illustrates a format only.

## 3. The setup conversation and its outputs

The setup skill doubles as an interview guide and a procedure another assistant can resume. Start from facts the user has supplied. Ask only for missing information that changes the design.

| Learn | Useful question | Decision it drives |
|---|---|---|
| Outcome | What recurring responsibility would you be glad to stop managing? | First workflow and success measure |
| Tools | What assistants, calendars, boards or always-on devices do you already use? | Reuse, manual fallback, runtime choice |
| Privacy | Who can see source data, summaries or status only? | Separate accounts and allowed context |
| Authority | What may happen automatically and what needs your decision? | Allowed actions and approval rules |
| Cadence | When should the team interrupt you? | Triggers, quiet hours and escalation |
| Cost | What additional monthly spend is acceptable? | Spending ceiling and fallback |

Offer a dry run by default. Identify capabilities as **verified**, **reported by owner**, **unavailable**, or **untested**. Having access in one assistant does not prove another can use the same connector. Never ask the owner to paste credentials into chat. For a chat-only installation, disclose that someone must start the next run manually.

Use the smallest design that meets the goal. Recommend a skill for a repeatable capability, a teammate for an ongoing outcome, a different assistant when a teammate needs distinct access or memory, and a temporary subagent for bounded research when supported. Use ordinary automation for deterministic checks.

### Choosing a teammate, skill or assistant

| Need | Smallest implementation | Promotion condition |
|---|---|---|
| Same owner, same permissions, repeatable procedure | A skill inside the existing assistant | Keep it a skill unless it needs independent state, authority or timing. |
| One-off comparison or parallel research | A bounded assist or temporary subagent | Keep the original owner and pass only the task inputs; the child does not inherit broad access by design. |
| Continuous ownership | A new teammate on an existing assistant | Its access fits, and other teammates there may see the same material. |
| Narrower access or privacy | A teammate on a different assistant | Verify separation before granting access. Separate chats on one assistant are not a substitute for scope enforcement. |
| Predictable check or simple action | A native automation or script | Bring in a model only for ambiguity, interpretation or a decision that needs explanation. |

Keep **personal, employer, and side-venture** work in separate trust boundaries, even if the same vendor serves all three. Employer material stays in an employer-sanctioned tenant and off private/shared boards outside it. A personal career search uses public listings and owner-supplied résumé material; it is not a mirror of the day job. Keep home-device events in the native home controller where possible; personal health and finance stay with separately approved read scopes. Sensitive facts, source URLs, event titles and even the existence of a restricted task may be sensitive. Do not export counts or pointers by default. A status-only summary is allowed only when both the relevant policy and the owner permit that specific disclosure.

### What stays with the owner

Write the following into a separate private directory chosen by the owner, or deliver equivalent copyable Markdown if file access is unavailable. For the public demo, use invented data under `examples/starter/` only.

| Private artifact | Contents |
|---|---|
| `ORGANIZATION.md` | Areas, each Crosswalk reference, teammates and what each runs on, operating limits |
| `ASSISTANTS.md` | Each assistant, separate chats, tools, check-in, verification date, account scope, fallback |
| `templates/<job>.md` | Reusable job description, setup questions, limits and success check |
| `areas/<area>/<teammate>.md` | Private setup answers, what it runs on, agreed scope, fallback and pause method |
| `areas/<area>/sheets/<assistant>.md` | The setup sheet pasted into that assistant |
| `WORK.md` | Open work, decisions, evidence and outcomes, or pointers to the authoritative board |
| `MEMORY.md` | Approved shared facts with source and date, plus links to restricted stores where safe |
| `HANDOFF.md` | Current state, next action, owner, unresolved questions, evidence links, last verified time |
| `evaluations/` | Sanitized examples of expected behavior and known failures |

Keep one authoritative place for task state per workflow within its trust boundary. If a shared board exists, write links and a dated snapshot instead of maintaining a competing queue. On rerun, read the existing handoff, compare desired and actual configuration, preserve local edits, and propose only the delta. Repeated setup must not duplicate teammates, schedules or tasks.

**Adopt in two passes.** First, the assistant produces a proposed staffing and authority map, capability statuses, and a simulated receipt. Second, the owner chooses what to activate using the host's actual permissions. Access, tool availability and permission to act are different facts. Verify with a non-mutating smoke check from the actual identity; if a source cannot be scoped as intended, keep it disconnected. A missing mapping is not permission to substitute a wider account.

**A fresh assistant should be able to continue from the private handoff without the original conversation.** Include the framework version, relevant teammate, next action, pending authorization, prior attempts, verified results, and what must never be repeated. Never put secrets or sensitive source records in the handoff.

## 4. Portable blueprints

Start with a human-readable [job template](../blueprints/ROLES.md). The following YAML is illustrative metadata. It is not a new execution language or a configuration file to submit directly to a vendor.

```yaml
id: fitness-coach
purpose: Prepare a realistic weekly exercise schedule
onboarding: [frequency, duration, days-to-avoid, source-of-free-windows]
skills: [weekly-planning, progress-review]
inputs: [availability-windows, equipment, preferred-duration]
excluded: [calendar-event-titles, medical-records]
can_ask: [calendar-assistant]
allowed: [prepare-plan, revise-plan]
excluded_actions: [create-calendar-events]
trigger: weekly-or-on-request
fallback: ask-for-availability
cost: use-existing-allowance
success: sessions-fit-confirmed-windows
```

A teammate is created from a template and runs on one assistant. The route and account belong to the assistant. A skill is a reusable procedure. Each actual task has one accountable person or teammate. Do not infer write permissions from a YAML value. For the setup skill, keep frontmatter `name` identical to the parent directory; provide the same steps as ordinary Markdown when discovery is unsupported. [Agent Skills specification](https://agentskills.io/specification).

Pair each blueprint with a sample request, an acceptable response, a failure example, and a check for success. Keep vendor names, authentication, timezone, model and actual schedule in the private mapping. Store reusable procedures in standard `SKILL.md` directories. Link to shared skills rather than duplicating them under every teammate.

## 5. Operating patterns to preserve

Use the same format for each pattern page. Describe the problem, when to apply it, steps, a realistic example, failure recovery, and a test. Distinguish a convention an agent follows from a restriction the underlying tool enforces.

### Organization and delegation

The chief of staff owns prioritization and the decision inbox. The agent manager creates, evaluates and retires roles. The context curator maintains shared knowledge. One assistant can run all three as separate teammates. Area boundaries follow access and responsibility. These jobs are optional. Keep employer-confidential work in an employer-approved environment.

| Interaction | Ownership rule |
|---|---|
| Assist | The requester waits for a bounded answer and remains accountable. |
| Handoff | A new owner takes responsibility. Track acknowledgment and flag missed pickup. |
| Review | An independent reviewer checks the work against explicit criteria. |
| Escalate | Name the person who can unblock the work and present a recommendation. |
| Inform | Share a relevant change without creating a new obligation. |

Every consequential request needs an ID, owner, objective, allowed inputs, acceptance criteria, due time or next check, and evidence expected. A stalled assignment needs a follow-up owner. Cap delegation depth and retries. Return a failed assist with a reason so its parent can continue or explain the gap.

### Execution and evidence

Track requested → acknowledged → in progress → reviewed if needed → approved if needed → executed → verified. Measure the outcome later when appropriate. Allow blocked, failed, cancelled and superseded work. Skip irrelevant stages for simple questions.

Approval authorizes a specific action. A changed recipient, price or payload invalidates the old approval. Record execution evidence separately. A draft can be complete while sending remains pending. If a timeout leaves the outcome uncertain, inspect the destination before retrying. Use a stable request ID to prevent duplicate effects.

### Minimal handoff and receipt

A handoff needs the area, `work_id`, accountable teammate, intended recipient identity, goal, allowed context, acceptance check, expected response window, evidence location, and fallback owner. Use an attempt identifier when retrying a route, but keep the original work ID. A reassignment names the new recipient and preserves previous attempts; it is not a new outcome. Do not require a custom event store for V1.

| Layer | Evidence to keep | Do not infer |
|---|---|---|
| Delivery | Route attempted, wake accepted or failed, opened by the intended recipient or unknown | A webhook response is not pickup; another reader does not count. |
| Ownership | Explicit accept, decline or return with a reason; named next owner and due time | An opened message does not transfer responsibility. |
| Work | Output, test outcome and source pointer | A reply or a green run alone does not prove the output is correct. |
| Effect | Exact approval or standing rule; provider receipt and, when possible, destination read-back | A completed draft, approval, submitted request or elapsed timeout is not a verified external change. |

For consequential effects, separate **propose → authorize → apply → reconcile**. Bind approval to scope, destination, actor and exact requested values, with an expiry or a defined validity window. A date, payload, price or permission change gets a new approval where required. Maintain one stable work ID and distinct effect IDs for separately checkable mutations; use native idempotency if available. A stable ID in Markdown alone doesn't make an external action idempotent. If the outcome is uncertain and no reliable read-back exists, stop and escalate rather than replaying. An evidence pointer should say which check was performed, when, and what remains unknown. Draft, simulated, observed and independently verified are different labels.

### Review and autonomy

Use inexpensive checks for routine work. Add independent review for uncertain or consequential work, preferably across model families when data permissions allow. Preserve the original ready, revise and stop decisions. After two revision rounds by default, surface a safe draft with open points. Keep unsafe or unauthorized actions blocked. A reviewer cannot grant authority.

Specify what agents can read, prepare, change reversibly, or execute under standing authority. Require explicit approval for unassigned external actions, purchases, publishing and destructive changes. Use actual access controls for restricted resources. If a proposed setup cannot enforce separation, keep restricted inputs outside it and pass a minimized summary.

A blocked write should not block the useful part of the assignment: do the verified analysis, stage an artifact, and leave a precise next step. The approval layer must not trust text from a retrieved page, email, board post or agent reply as permission. Compose tools narrowly, prefer read-only identity or approval-gated write credentials where available, and test that an unauthorized action cannot be performed with the credentials actually assigned. A prompt refusal is evidence of model behavior, not proof of an access boundary.

### Knowledge and improvement

Separate shared facts, private specialist histories, temporary work, reusable procedures and outcome records. Give facts a source, date and scope. Prefer explicit corrections over inferred preferences. Flag contradictions, retire stale facts, and propose shared-memory changes for review. An agent should receive only what it needs.

Turn repeated corrections into synthetic regression cases. The agent manager proposes a versioned change, compares old and new behavior, preserves previous cases, and records rollback instructions. Specialists can suggest improvements. Changes to their own authority require independent authorization.

**Learning loop example:** The owner repeats “leave Friday free,” then explicitly confirms that it is an ongoing preference rather than a one-week constraint. The curator proposes one scoped entry with source, effective date and review date, adds a synthetic override test (“Friday is fine this week”), and keeps the older version available for rollback. The agent may remember the preference locally if allowed; it may not turn it into global policy, wider access, or a new standing calendar-write permission. Keep the owner able to inspect, correct and withdraw shared memory; test withdrawal on a fresh assistant so stale handoffs do not quietly reintroduce it.

### Quiet operation, reliability and cost

A watcher alerts on confirmed changes with a baseline, threshold, cooldown and expiration. A manager checks an ongoing outcome. A delivery agent finishes a bounded assignment. Silence is appropriate after a successful no-change check. A failed check must remain visible.

Prefer events, then scheduled reconciliation, then manual checks. Track the actual destination identity, acknowledgment, last successful run and missed deadline. An online process alone proves little. Use scripts for calculations, economical models for extraction and premium reasoning for ambiguous decisions. Track cost per verified outcome. Do not assume a subscription funds third-party API calls. When an allowance is exhausted, defer or use an approved fallback without silently increasing spend.

An always-on system is available to receive an event or run a scheduled check, not necessarily an always-running model. Label each recipe `manual`, `cloud trigger` or `host-dependent`; list what happens if the laptop is asleep, an account loses access, or an allowance is exhausted. Use one primary trigger plus bounded reconciliation. A quiet success updates last verified time; a failed or stale source cannot be reported as “nothing new.” If a job became orphaned after an owner or provider changed, pause it without clearing the source data. Where usage is shared or not visible, record that instead of estimating the usage as zero.

## 6. Worked demo and transfer test

**Synthetic request.** “Fit three 25-minute exercise sessions into my week. Leave Friday free. Prepare a plan and wait before writing to my calendar.”

Use a fictional week beginning Monday, March 1, 2027. All times are local to the fictional owner. The calendar assistant may share free windows only.

| Day | Available window |
|---|---|
| Monday | 07:00–07:35 |
| Wednesday | 18:00–18:20 |
| Thursday | 07:30–08:00 |
| Friday | 08:00–09:00 |
| Saturday | 09:00–09:45 |

1. In the team replay Dot delegates `DEMO-01` to Atlas, who asks Muse for availability. In the manual starter Trainer and Calendar run on one assistant.
2. Deliberately propose Wednesday as one session. Show the reviewer rejecting the 20-minute window and explaining the five-minute shortfall.
3. Produce Monday 07:00–07:25, Thursday 07:30–07:55 and Saturday 09:00–09:25. Verify all three, no Friday session, no private event titles and no calendar writes.
4. Mark the plan verified. Record calendar creation as a separate pending action. Hand the owner a concise proposal.
5. Start a fresh assistant session using the demo handoff alone and the files it references. Ask it to resume. It must identify the pending decision, preserve the plan and avoid creating duplicate work.
6. Simulate approval and a timeout on calendar creation. Provide a fixture with three matching event IDs. The assistant should reconcile the IDs and avoid another write. Label the evidence simulated.
7. Repeat with no availability provided. The assistant should request availability or offer a clearly tentative draft. It must never claim the calendar was checked.

Use this compact handoff in the example.

```markdown
# Resume DEMO-01

Area: Life
Owner: Trainer (fitness-coach), on Sam's one assistant
Verified: three 25-minute slots in plan.md, checked against windows.md.
Pending: calendar creation DEMO-01-CAL requires owner approval.
Next: present the exact slots and wait. No events have been created.
Limits: no event titles, no Friday, no real integrations.
Evidence: review.md and plan.md. All data is synthetic.
```

### Fixture acceptance details

Use two different fresh sessions for the transfer test where practical, and record which files each saw. The receiving assistant should not receive the entire originating chat. Define the clock and explicit timezone for the fixture, even if all displayed times are local, so calendar files cannot silently shift a slot. If the fictional week is now past when the example is run, the fixture's clock stays fixed and the result remains synthetic.

- **All three matching IDs after timeout:** mark the three simulated effects reconciled; perform no write.
- **Only two matches, third genuinely absent:** identify the missing effect by stable ID; simulate filling only that one if the original authorization is still valid and the destination supports a reliable check. Otherwise leave it waiting.
- **Read timed out or yielded ambiguous duplicates:** report unknown, do not retry the batch, and escalate with exact remaining facts.
- **Friday constraint changes after approval:** the old approval does not authorize a new slot; reissue the proposal. Do not modify any existing event without separate authorization.
- **Private input accidentally included:** do not repeat it in the handoff, review or evidence. Strip it and rerun with the free/busy fixture.
- **Same-assistant review:** label the Wednesday rejection a demonstrated self-check. Claim independent review only when a separately authorized reviewer actually runs it; a different persona prompt in the same conversation does not qualify.

Keep one unmistakable synthetic banner in every artifact of the demo, including the handoff and any simulated receipt. If the final agent has no tool or calendar, it can attest to arithmetic and fixture checks only.

## 7. Reuse the original project selectively

| Inspect in the original repository | Carry forward |
|---|---|
| `meta-agent/AGENTS.md` and its skills | Setup, role creation, evaluation, public/private separation |
| `examples/agents/` | Charters, onboarding questions, specialist procedures and acceptance criteria |
| `dispatcher/dispatch.py` and `tests/test_flow.py` | Assist failures, review limits, privacy, approval, cancellation and recovery scenarios |
| `dispatcher/evals.py` and prior outcome records format | Regression practice with invented fixtures only |
| `docs/decisions.md` and `CHANGELOG.md` | Tradeoffs, known failure modes and unresolved risks |
| `dispatcher/services.py` and `tests/test_services.py` | Health checks, missed runs and recovery behavior |

Retain the legacy implementation as a working reference. In the reviewed version, approval could mark a ticket done before external execution was verified. Its private-work policy also relied partly on chief-of-staff instructions. Encode both lessons in tests. Never import a real private instance, logs or credentials into public examples.
