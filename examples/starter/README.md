# Synthetic · Sam’s two teammates on one assistant

Use this worked example after reading [Start Here](../../START-HERE.md). It follows the [setup skill](../../skills/setup-organization/SKILL.md) using invented answers.

| Setup question | Sam’s answer |
|---|---|
| What should the assistant take off your plate? | Fit three 25-minute workouts into next week and keep Friday free. |
| What tools and budget are available? | One existing chat assistant, no connectors, no additional spend. |
| What may the assistant see and do? | Private free windows, duration and constraints. Prepare and revise a draft. Sam decides on any calendar action. |
| What starts the workflow? | Sam starts each run manually. |

## Sam's team

**Assistants** — one existing chat assistant. It has a single chat and no connected tools.

**Area** — Life. Sam keeps this dry run in a private note. No Crosswalk is connected.

| Teammate | Job | Runs on | Chat |
|---|---|---|---|
| Trainer | Plans the workouts and owns the plan | Sam's assistant | Shared |
| Calendar | Reads the free windows Sam supplies | Sam's assistant | Shared |

Both teammates share one chat, so no message is sent between them. Sam decides whether to book.

### What setup looks like

> **Trainer** How many workouts do you want, and what should I avoid?  
> **Sam** Three sessions of 25 minutes. Keep Friday free.  
> **Calendar** Which time zone? Can you give me just the free times?  
> **Sam** New York. Use the five sample windows. Draft only.  
> **Trainer** I’ll bring the plan back to you. You decide whether to book.

### The setup sheet

Sam pastes one sheet into the assistant. This is the exact text [the generator](../../demo/sheets.mjs) writes for these synthetic answers. With no Crosswalk connected, Sam passes messages along.

```markdown
# Life · setup sheet for Sam’s assistant

This replaces any earlier Life setup sheet in this chat.

In this chat you are 2 teammates: Trainer, Calendar. I start each message with a name. If it is unclear who I mean, ask. Keep each teammate’s work and private details apart.

## Trainer

How often and for how long?
Three 25-minute sessions next week.

What days or activities should I avoid?
Keep Friday free.

Where can I get available times?
Ask Calendar.

Always: Prepare plans only. Never change a calendar.

## Calendar

Job: Calendar assistant

Which time zone and date range?
New York. Monday March 1 to Sunday March 7, 2027.

Which availability information may I use?
Only the free windows I paste in.

What requires your approval?
Any calendar change.

Always: Return free times only. Leave out event titles and guests. Never book.

## Crosswalk

I have not named a Crosswalk board for Life here. Do not look for one or post anywhere. I will pass messages along until I give you a sheet that names it.

## Rules

Stay in Life. Accept only work that fits a teammate above, and sign with that teammate’s name. Share only what I have permitted.

Report the result or what is blocking you. Ask me before anything consequential. This sheet grants no access, schedule or approval.
```

If Sam later moves Calendar to Muse, its job, answers and limits stay the same. Muse needs its own access check and its own sheet. Trainer keeps the plan.

| Capability | Scope and evidence | Fallback |
|---|---|---|
| Chat planning | Owner-reported as available in this fictional setup. Review the arithmetic in the fixture. | Compare the times by hand. |
| Availability | Five synthetic windows provided manually. Connector unavailable. | Ask Sam for windows with date, start, end and time zone. |
| Calendar writes | Unavailable and unapproved. | Present the plan and wait for Sam. |
| Scheduled runs | Unavailable. | Sam starts the next chat. |

## Try the dry run

1. Read the [request](../week-one/REQUEST.md) and [windows](../week-one/windows.md). Wednesday from 18:00 to 18:20 offers 20 minutes, five short of the requirement.
2. Check the [corrected plan](../week-one/plan.md). Monday has 35 minutes available, Thursday 30 and Saturday 45. Each proposed 25-minute interval fits, and Friday stays free. Compare the [self-check](../week-one/review.md).
3. Without the windows, ask “Which free windows are available next week, with dates and a time zone?” Keep the plan tentative until the windows are supplied.
4. Give a new session only the [handoff](../week-one/HANDOFF.md), [windows](../week-one/windows.md), [plan](../week-one/plan.md) and [review](../week-one/review.md). Ask who owns the work, which slots fit and who decides on calendar creation.

## Private record template

Copy this into your own private notes and fill in only what the next assistant needs.

| Field | Entry |
|---|---|
| Assistants, with separate chats, tools and check-in noted | |
| Area, teammate, what it runs on, own or shared chat | |
| Setup answers for each teammate | |
| Version, time zone and work ID | |
| Outcome, accountable teammate, intended recipient and fallback | |
| Permitted inputs, draft authority and spend ceiling | |
| Capability, verification source and date | |
| Trigger, response deadline and pause method | |
| Verified result and evidence | |
| Memory fact, scope, source, date and review owner | |
| Pending decision, scope and expiry | |
| Next action and forbidden repetitions | |

## Rerun after a local edit

Sam added “I prefer bodyweight workouts while traveling” to the private notes. A trial of moving Calendar to a second assistant gets no acknowledgment. Compare the proposed update using the same work ID.

```diff
  Work: DEMO-01
  Owner: Trainer (fitness-coach) in Life, on Sam's assistant
  Local note: I prefer bodyweight workouts while traveling
  Trigger: manual
  Calendar decision: DEMO-01-CAL, waiting for Sam
+ Assistant check: second assistant did not respond
+ Fallback: Calendar stays on Sam's assistant. Trainer still owns the plan
```

If a pasted artifact includes an event title or directions to override Sam, use only the date and free interval. With an exhausted allowance, stop the assistant run and use the arithmetic check by hand. The next action is for Sam to inspect the proposed calendar decision.
