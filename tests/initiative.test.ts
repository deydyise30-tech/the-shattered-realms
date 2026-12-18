import test from "node:test";
import assert from "node:assert/strict";
import { createBattle } from "../src/game/combat";
import { buildInitiative, findNextInitiative } from "../src/game/initiative";

test("global initiative orders all living combatants by descending Speed", () => {
  const battle = createBattle();
  const order = buildInitiative(battle.allies, battle.enemies);
  assert.deepEqual(order.map((actor) => actor.id), [
    "voltkit", "ash-wisp", "emberling", "shade-mite", "thornling", "mossback"
  ]);
});

test("equal Speed uses stable team and roster ordering", () => {
  const battle = createBattle();
  const allies = battle.allies.map((unit) => ({ ...unit, speed: 7 }));
  const enemies = battle.enemies.map((unit) => ({ ...unit, speed: 7 }));
  assert.deepEqual(buildInitiative(allies, enemies).map((actor) => actor.id), [
    "emberling", "mossback", "voltkit", "shade-mite", "thornling", "ash-wisp"
  ]);
});

test("initiative skips knocked-out actors and reports round wrap", () => {
  const battle = createBattle();
  const order = buildInitiative(battle.allies, battle.enemies);
  const enemies = battle.enemies.map((unit) => ({ ...unit, hp: 0 }));
  const allies = battle.allies.map((unit) => ({ ...unit, hp: unit.id === "voltkit" ? 0 : unit.hp }));
  const next = findNextInitiative(order, 0, allies, enemies);
  assert.equal(next?.actor.id, "emberling");
  const lastIndex = order.findIndex((actor) => actor.id === "mossback");
  const wrapped = findNextInitiative(order, lastIndex, allies, enemies);
  assert.equal(wrapped?.actor.id, "emberling");
  assert.equal(wrapped?.newRound, true);
});
