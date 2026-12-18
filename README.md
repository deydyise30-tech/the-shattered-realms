# The Shattered Realms

A browser-based, pixel-art creature-collecting RPG.

## Version 0.1 — Combat Prototype

The first playable milestone is a 3v3 turn-based encounter built with **Phaser 3**, **TypeScript**, **React**, and **Vite**.

### Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Create a production build:

```bash
npm run build
npm run preview
```

## Current prototype

- Three allied creatures versus three riftborn opponents.
- Turn-based Strike, Special, and Guard actions.
- Health tracking, enemy responses, battle log, victory/defeat states, and restart.
- Phaser-rendered battle arena with a React command interface.

Creature names, roles, and battlefield visuals are temporary prototype placeholders. Established game-world and creature references will be integrated as their designs are finalized.

## Source layout

- `src/game/combat.ts` — combat state and battle rules
- `src/game/PhaserBattle.ts` — Phaser battle scene and rendering
- `src/App.tsx` — React battle interface and player actions
- `src/styles.css` — responsive interface styling
