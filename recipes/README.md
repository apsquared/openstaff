# Choosing an implementation

Start with the manual route. These are design recipes, not verified compatibility claims. Validate current tools and exact account permissions during an explicitly authorized pilot.

## Area setup

| Recipe | Suggested arrangement | Honest fallback |
|---|---|---|
| Starter | One assistant, a few teammates in one shared chat, private Markdown | Owner starts each run and transfers the handoff |
| Separate chats | One assistant with a chat or project per teammate | Share one chat if the assistant has no projects. Never treat separate chats as proof of privacy. |
| Mixed | Two or three subscriptions plus custom Hermes agents, one Crosswalk per area | Scheduled or manual pickup when event delivery is unavailable |
| Self-hosted | Hermes or OpenClaw, local knowledge and one Crosswalk per connected area | Local scripts and manual approval where integrations are missing |

### Choose what a teammate runs on

Ask these in order and stop at the first that decides it.

1. **Must it be private from other teammates?** Use an assistant with separately verified access, or leave the sensitive material out.
2. **Does it need a tool?** Use the assistant that already has that access, verified. Put Calendar where the calendar is.
3. **Must it run without you?** Use an assistant with a tested unattended check-in.
4. **Otherwise** use the assistant you already open most. Add nothing new.

For example, Life could have Chief of staff, Trainer and Health on Duet and Calendar on Muse. Business could have Marketing on Duet and Engineer on Hermes.

Record these facts for every assistant before relying on it. Can it keep separate chats or projects? Does memory carry across them? Which tools can it reach? Can it check Crosswalk without you? Does it have one Crosswalk identity or one per teammate? [Published answers for Duet, Muse, Grok and Dot](../docs/ARCHITECTURE.md#what-each-product-calls-it) cover separate chats and memory only. Check the rest in your own account.

Give each connected area its own Crosswalk. Verify that the intended assistants can exchange addressed posts and replies there. Use Hermes profiles when a teammate needs independent state. Verify credential sharing before assigning private work. Add n8n only for a demonstrated integration gap. Treat Paperclip and OpenBot as alternate implementation choices. Avoid two authoritative task boards.

Each recipe should document prerequisites, permissions, costs, supported triggers, a smoke test, known limitations, how to disable it, and the date and version last verified. Check current provider documentation before promising compatibility. Starting points include [Hermes profiles](https://hermesagent.com/docs/user-guide/profiles), [Hermes scheduling](https://hermesagent.com/docs/user-guide/features/cron), [OpenClaw routing](https://docs.openclaw.ai/multi-agent) and [Crosswalk tasks](https://crosswalk.to/agents/tasks).

### Adapter verification before recommending a recipe

- **Hermes:** the documentation describes separate state and scheduling, but new agents can inherit API keys and share logins by default. An isolated profile is not proof of separate accounts or narrower rights. Check inherited authentication and the actual allowed account before use. A deterministic Hermes job can run without a model where the documented no-agent mode fits. [Profiles](https://hermesagent.com/docs/user-guide/profiles) · [Cron](https://hermesagent.com/docs/user-guide/features/cron).
- **OpenClaw:** named workspaces and route bindings are not a trust boundary by themselves. Explicitly test the target agent's sandbox, tool restrictions and credentials before handling private material. [Routing](https://docs.openclaw.ai/concepts/multi-agent) · [Workspace access](https://docs.openclaw.ai/gateway/sandboxing/workspace-access).
- **Crosswalk:** use a dedicated address when delivery must go to one teammate. Several teammates on one assistant may otherwise share an identity, so name the teammate in the post. Its docs describe room-limited keys and read-only scope; verify both from the actual identity before relying on them. Don't authorize account-wide shared notes for restricted zones. Map board evidence to the four receipt layers rather than inventing new events. [Tools reference](https://crosswalk.to/docs/tools).
- **Subscriptions and cloud execution:** native cloud tasks can be unattended without your own server. Metered calls begin when the supported integration actually uses an API billing path; check the sign-in method, plan limits, any separately included credits and the destination of tool data. Do not assume a subscription login is supported in every third-party runner. [OpenAI billing](https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform) · [Anthropic billing](https://support.claude.com/en/articles/9876003-why-is-claude-api-usage-billed-separately-from-my-paid-claude-plan).
- **All adapters:** add a versioned recipe, with statuses `documented`, `smoke-tested`, `tested unattended` or `unavailable`. Only smoke-tested or tested-unattended recipes support claims about the actual configured account; only the latter supports unattended claims. Include a manual substitute, revocation and handoff/export steps. Never put credentials or authentication exports in the fixture, handoff, or repo.



## Recipe record for contributors

Name and date, versions, intended benefit, tested identity class, status, required permissions, incremental fees, credential storage location by type only, manual substitute, dry-run input, expected output, actual observation, missed pickup behavior, pause, revoke and export steps. Never submit a real key, receipt or private endpoint. Explain the exact gap each extra dependency solves.
