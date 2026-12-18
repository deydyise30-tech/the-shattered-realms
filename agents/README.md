# The Shattered Realms workstreams

These role guides define reusable responsibilities for parallel, task-scoped agents. They do not replace the project handoff, Master Reference, or the designated department workspaces.

## Shared operating rules

- Inspect the current `main` branch and existing implementation before proposing or editing changes.
- Preserve established systems and keep work incremental. Do not recreate the project or add dependencies without a clear need.
- Gameplay and mechanics decisions must follow the Master Reference. Treat undocumented mechanics as proposals until approved.
- Do not establish lore, creature canon, or visual canon independently. Mark unapproved content as a proposal or placeholder.
- Keep each assignment within its department. Coordinate interfaces with other workstreams instead of duplicating their logic or ownership.
- For meaningful gameplay changes, update `package.json` and `src/version.ts` together, add or update relevant automated tests, and report actual test/build results.
- Respect the designated department workspaces. Integrate across them only when the task requires it.
- Report findings, files changed, verification performed, and blockers. Never claim an unverified result.

## Roles

- [Gameplay](Gameplay.md)
- [World & Game Design](World-Game-Design.md)
- [Dashboard & UI](Dashboard-UI.md)
- [Assets & Creatures](Assets-Creatures.md)
