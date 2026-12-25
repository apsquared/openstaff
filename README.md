# OpenStaff

Turn the AI assistants you already have into a team for your life, work or business.

You may pay for two or three assistants and want ten specialists. OpenStaff separates the two.

- **Assistants** are what you have access to, such as Duet, Muse or a custom agent you run.
- **Teammates** are who you want on your team, such as Trainer, Health or Chief of staff. Each one runs on an assistant you choose.
- **Areas** keep things together, such as Life, Work or Business.

| Area | Teammate | Runs on |
|---|---|---|
| Life | Trainer | Duet |
| Life | Health | Duet |
| Life | Calendar | Muse |
| Business | Marketing | Duet |
| Business | Engineer | Custom Hermes agent |

**Setup takes two steps.** Name the assistants you use and choose the jobs you want each one to do. Then paste one setup sheet per area into each assistant. You don't have to answer any questions first. Each assistant asks for what it still needs. Teammates in different places coordinate through their area's Crosswalk, a shared board for tasks and messages. You can move Trainer to another assistant later without redefining it.

Separate teammates on one assistant are organized separately. They are not guaranteed to be private from each other. See [how that works](docs/ARCHITECTURE.md#separate-chats-or-one-shared-chat).

**Use it in the app** with `npm run dev`, or [by hand](START-HERE.md). One workspace holds all your areas, such as Life, Work and Business. The [guide](demo/README.md#your-workspace) covers the screens.

**The demo is isolated.** Run `npm run dev -- --demo` to explore a fictional team in Life and Work, with sample conversations and tasks. No existing Crosswalk or personal setup is loaded.

**In your workspace** you can [read tasks](demo/README.md#a-crosswalk-board-for-each-area) and [replay recent conversations](demo/README.md#conversations) from each area's own Crosswalk board, [try the manual method](START-HERE.md) or explore a separate simulation. The [workspace](demo/README.md) opens your last area and prepares instructions locally. Assistants handle messaging and execution outside OpenStaff.

| I want to… | Start here |
|---|---|
| Run the app or the demo | [Local instructions](demo/README.md) |
| Deploy OpenStaff with Node.js 26 | [Vercel setup](demo/README.md#deploy-to-vercel) |
| Understand assistants, teammates and areas | [Architecture](docs/ARCHITECTURE.md) |
| Build the product | [Coding agent kickoff](BOOTSTRAP.md) |
| Try the method with an assistant or by hand | [Start here](START-HERE.md) |
| See the first manual setup | [Worked setup](examples/starter/README.md) |
| Review implementation and test evidence | [Build status](BUILD-STATUS.md) |
| Understand the product commitments | [Constitution](CONSTITUTION.md) |
| Implement without disturbing an existing repo | [Contributor instructions](AGENTS.md) |
| Plan the work | [Milestones](docs/DELIVERY.md) and [acceptance tests](tests/ACCEPTANCE.md) |
| Design the interactive experience | [Experience brief](docs/EXPERIENCE.md) and [behavior model](docs/BEHAVIOR.md) |
| Coordinate from native chats or the board | [Communication and shared work](docs/COORDINATION.md) and [member skill](skills/organization-member/SKILL.md) |
| Learn the method | [Operating patterns](docs/OPERATING-PATTERNS.md) and [recipes](recipes/README.md) |
| Choose a teammate | [Job templates](blueprints/ROLES.md) and [contribution guide](CONTRIBUTING.md) |

The simplest test is a weekly plan. An assistant catches a slot that is five minutes too short. Another assistant resumes with the corrected plan and knows it has no permission to book anything. The same method applies to a dinner, a site change or an annual household task.

Run `npm run check` from the kit root for offline fixture and document checks. No software is required to read the example. A passing check does not certify a provider, human usability or a live transfer.

**Publication status.** The proposed project is intended for open source. Verify upstream licensing and obtain the maintainer's license decision before distribution. This kit does not select a license or grant rights to third-party material.
