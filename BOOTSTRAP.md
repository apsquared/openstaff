# OpenStaff implementation handoff

Read [AGENTS.md](AGENTS.md), the [constitution](CONSTITUTION.md), [architecture](docs/ARCHITECTURE.md) and [delivery plan](docs/DELIVERY.md) before editing. Check the latest [status entry](BUILD-STATUS.md) and the actual checkout. The docs define a model of assistants, teammates and areas. The personal workspace uses it. The demo still uses areas, agents and roles. [Runtime today](docs/ARCHITECTURE.md#runtime-today) lists the gaps. Preserve working behavior and saved setups while closing them.

For a documentation review, resolve open product decisions before writing code. For an implementation request, choose the next agreed step and its [acceptance cases](tests/ACCEPTANCE.md). Use the existing Node.js stack and local fixtures. Inspect tests first. Run `npm run check`, `npm test` and, for runtime changes, `npm run build`. Test keyboard and phone paths for UI changes.

Keep the manual starter, sample and personal data separate. No production reads, messages, calendar changes, scheduling, paid agents, external publication or destructive migrations during development. Preserve existing work and settings. Identify which results are observed, simulated or still untested. Record the next step with the [status template](tests/STATUS-TEMPLATE.md).
