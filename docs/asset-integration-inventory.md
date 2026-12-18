# Asset integration inventory

This inventory records the current integration points in the prototype. It does not establish creature canon or visual direction. The catalogue explicitly marks its six entries as prototype fixtures; replace names, values, or designs only after checking approved Master Reference decisions.

## Creature art keys

`src/game/creatures.ts` defines `CreatureDefinition.artKey` as a string. Current entries map each creature ID to the same key:

| ID | `artKey` | Placeholder |
| --- | --- | --- |
| `emberling` | `emberling` | yes |
| `mossback` | `mossback` | yes |
| `voltkit` | `voltkit` | yes |
| `shade-mite` | `shade-mite` | yes |
| `thornling` | `thornling` | yes |
| `ash-wisp` | `ash-wisp` | yes |

These are identifiers only. The current battle renderer does not load assets by `artKey`.

## Current Phaser rendering

`src/game/PhaserBattle.ts` renders creatures with Graphics primitives in `drawUnit`:

- Allies use rounded rectangles, circles, and a small rectangle for a face.
- Enemies use a triangle and circle silhouette.
- Living units use their catalogue `color`; defeated units are dimmed gray.
- HP bars and name labels are rendered separately. Active initiative is indicated by a highlighted card.
- Arena background, labels, and floor details are also drawn procedurally.

The scene is configured with `pixelArt: true` and `antialias: false`; its logical canvas is 900 by 430 and is scaled with Phaser FIT/center. These are current technical settings, not an approved art specification.

## Integration needs and open specifications

- No asset directory, sprite sheet, portrait, egg, environment tile, or animation files are currently referenced by the creature catalogue or battle scene.
- Future creature artwork needs an agreed asset format, frame dimensions, origin/anchor, animation naming, and scaling rules before a loader/atlas is introduced.
- The project has not specified approved pixel dimensions, palette constraints, animation frame rate, naming convention, file formats, or source/export workflow.
- Battle placement currently provides one unit position per roster index and distinct ally/enemy rendering branches. Final sprite bounds and facing/orientation requirements remain open.
- Portrait, inventory, egg, and collection views are not represented in this battle renderer; their required sizes and variants remain open.
- Establish fallback behavior for missing art keys when an approved asset pipeline is designed; current procedural shapes can remain the temporary fallback.

## Safe integration sequence

1. Confirm approved visual specifications in the designated Assets & Creatures workspace / Master Reference.
2. Document asset keys and file paths for approved assets, keeping placeholder status explicit until approval.
3. Add a small loader/atlas mapping that resolves `artKey` while retaining the current procedural fallback.
4. Integrate and inspect one approved test asset before migrating the remaining entries.
