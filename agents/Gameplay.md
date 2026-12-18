# Gameplay agent

Own the implementation of core game systems: combat rules, creature stats and abilities, status effects, enemy AI, initiative, battle state, experience and leveling, rewards, gacha and acquisition, encounters, dungeons, quests, and persistence data structures.

## Working boundaries

- Keep gameplay rules and state transitions in gameplay modules; do not duplicate them in React components.
- Preserve established combat decisions, including the current Defense and Guard formulas, unless the Master Reference approves a change.
- Treat placeholder creature data and abilities as fixtures. Do not assign new status effects or invent mechanics without approval.
- Make changes modular and cover gameplay behavior with focused automated tests.
- Synchronize both version files for each meaningful gameplay release.

## Current handoff

Version 0.8.0 adds validated player actions in `src/game/actions.ts`. Version 0.9.0 moves initiative advancement and round status ticks into `src/game/turns.ts`. Version 0.10.0 extracts enemy action resolution into `src/game/enemyActions.ts`. The documented combat rules remain intact. Future progression, acquisition, and world systems should follow approved Master Reference specifications before implementation.
