# OpenStaff behavior contract

The [architecture](ARCHITECTURE.md) defines the model. These records describe intended behavior without prescribing a database. Only Assistant, Teammate and Area organize the team. The personal workspace implements part of this. See [runtime today](ARCHITECTURE.md#runtime-today).

## Concepts and IDs

| Record | Essential fields |
|---|---|
| Assistant | Stable ID, editable name, subscription or custom, separate chats (yes, no or unknown), reachable tools, check-in method, verification date |
| Area | Stable ID, editable name, its own Crosswalk reference and connection status |
| Teammate | Stable ID, editable name, area ID, assistant ID, job template or custom job, answers, limits, own or shared chat, status, fallback |
| Job template | Stable ID, responsibility, setup questions, defaults, limits and success check |
| Route | Assistant ID, area ID, verified Crosswalk identity, access scope and last check |
| Setup sheet | Assistant ID, area ID, one part per chat, and the text last copied for each part |
| Task | Area and source task ID, objective, one accountable teammate or person, status, next check and evidence |
| Message | Area’s Crosswalk, sender and the teammate they act for, optional intended teammate, permitted content, thread and optional task reference |
| Attempt | work ID, attempt ID, intended recipient, delivery, acknowledgment, pickup deadline, outcome |
| Decision | ID, work ID, proposed actor, destination, exact values, revision, expiration, state, evidence |
| Effect | ID per intended change, linked approval, attempt, provider reference, confirmation or uncertainty |
| Memory | ID, fact or inference, scope, source, timestamp, reviewer, version, supersession or withdrawal |
| Event | unique ID, simulated time, participants, work ID, event type, allowed summary and source pointer |

For the synthetic prototype keep mutations local and resettable. A page change must preserve state. Reload may reset if disclosed. Separate current state from replay cursor. Treat input as text and keep the demo free of external requests. Derive the inbox, profile counts, map activity, weekly outcomes and conversations from the same records. Do not manufacture events for inactive teammates.

## State transitions

| Trigger | Required behavior |
|---|---|
| App opened | Restore the last area used only if access is still valid. Otherwise offer available areas. |
| Teammate asks another | In a shared chat, continue there without a message. Otherwise use the area's Crosswalk, verify the recipient's assistant and keep the reply in the same thread. |
| Area switched | Clear the previous area's data, selections and drafts from view. Ignore late responses. No fallback to a different board. |
| Assistant or teammate renamed | Preserve identity, setup, routes and history. Never address a recipient by name alone. |
| Teammate added | Hand unanswered template questions to the assistant, which asks before taking work. Keep answers saved here. Mark the affected setup sheet out of date. |
| Same template added again in an area | Do not offer it twice. A second one is a custom job with a different name. |
| Setup finished | Show the reviewed scope and what is unverified. Leave unavailable actions disabled. Completion cannot grant access. |
| Setup saved to a file | Say what it contains and that it is readable. Leave out tasks and connections. Never upload it. |
| Setup loaded from a file | Refuse a damaged or unknown file whole. Preview it, say what it replaces and offer to save that first. Grant no access. |
| Board chosen or changed for an area | Offer only boards the server lists and no other area uses. Clear the old tasks. Mark copied sheets as out of date, because they name the board. |
| Board created for an area | Show the name, privacy and text first. Create it only on the owner's click and only on their own computer. Confirm it exists before connecting it. If unsure, say so and never create a second one by itself. |
| Board missing from the server | Say so in that area. Show no tasks and never use another board. |
| Setup sheet copied | Record the copied text so later changes can be shown. Never claim that the assistant received or followed it. |
| Teammate paused or removed | Stop new requests for it. Preserve history. Resolve or hand over open work before removal. Others on the same assistant continue. Remind the owner to update the assistant itself. |
| Teammate moved to another assistant | Keep its ID, name, answers, limits, tasks and history. Invalidate unverified access and approvals bound to the old assistant. Mark both setup sheets out of date. |
| Work transferred to another teammate | Set up the receiver separately. Preserve attribution and require acceptance of outstanding tasks. |
| Assistant removed or unavailable | List every teammate that runs on it. Keep them and their work. Mark them as needing an assistant and use each fallback. |
| Assist sent | Requester owns the outcome. On failure return a reason and a manual path. |
| Handoff proposed | Log attempt. Sender remains responsible until the intended receiver accepts. A generic acknowledgment from another reader does not count. |
| Deadline missed | Display stalled, last route, fallback owner and next check. Reassign with new attempt ID and same work ID. |
| Reviewer requests revision | Return a concrete correction. After bounded revisions deliver a safe draft with open points or stop unsafe work. |
| Approval pending | Show exact scope. Decline ends the proposal. Snooze changes visibility and reminder, never expiry. |
| Approved | Record authorization only. Lock against double submission. Editing payload, actor, destination or an expired approval requires a new decision. |
| Effect submitted | Enter executing. On timeout enter unknown and read back before retrying. |
| Reconciled | Require exact matching IDs and values. Only verified effects contribute to completion. Preserve attempts and times. |
| Memory withdrawn | Remove from active recommendations, invalidate stale summaries and prevent importing withdrawn values from older handoffs. |

## Scenarios beyond the starter

- **SOC-02** Scout asks for free windows, proposes two dinner times and hands back a shortlist. It is complete as a proposal. No invitations are sent. A later recipient edit invalidates any draft approval.
- **VIS-03 → ENG-07** Beacon identifies a broken pricing link. Forge's old route fails pickup. Show Beacon as fallback. A corrected route accepts, a local check passes, and a simulated release still needs the owner. Separate published-page verification from a later traffic measurement.
- **HOME-04** Jarvis checks a synthetic household sensor. No change produces no interruption. A failed check is visible. Two confirmations above the fictional threshold produce one alert during the cooldown.
- **CAREER-05** Mentor proposes a networking reminder using the owner's stated goal. Deny a request for an employer document. Offer a private reminder with no external messages.
- **MEM-06** A one-week Friday constraint becomes a proposed preference. The owner confirms it for workouts only. A one-week exception does not delete the standing preference. Withdrawal changes the next recommendation and survives fresh resume.

## Avoid deceptive shortcuts

No review between teammates on the same assistant proves independence. No task-card animation confirms execution. No delivery signal proves ownership. No shared label or separate chat proves privacy. No retry creates a second success. No budget absence implies unlimited funds. Respect these distinctions in copy, data, tests and handoffs.
