# Contribute a useful pattern

Start with an outcome and a failure you can reproduce. Explain how an existing skill could cover it before introducing another teammate or template. Keep improvements small and portable.

- **Pattern** — problem, when to use, steps, failure recovery, example, measurable test and manual substitute.
- **Job template** — follow [the extension template](blueprints/ROLES.md#extension-template). Include setup questions, permitted inputs, a safe first task, a success check and one case the teammate declines. Keep teammate names and assistant settings out of it, so it works on any assistant.
- **Skill** — use a SKILL.md with name, description, inputs, steps, output, stop conditions and a repeat-run test.
- **Recipe** — follow [the recipe record](recipes/README.md). Distinguish documented from personally tested behavior.
- **UI change** — include the linked state transition, a keyboard path, a mobile check and a privacy check.
- **New executable** — document a repeated failure, alternatives attempted, smallest solution, maintenance owner, test and removal path.

Only fabricated examples belong in public contributions. Remove personal identifiers, real transcripts, hidden metadata, screenshots of live accounts, private URLs and credentials. Preserve existing regression cases. Record any untested claims. Check upstream license status with the maintainer before distribution.
