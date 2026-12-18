import test from "node:test";
import assert from "node:assert/strict";
import { resolvePlayerAction, validatePlayerAction } from "../src/game/actions";
import { applyStatus, createBattle } from "../src/game/combat";

test("Strike resolves against a living enemy and leaves the input state unchanged", () => {
  const battle = createBattle();
  const target = battle.enemies[0];
  const result = resolvePlayerAction(battle, "strike", target.id);

  assert.equal(result.accepted, true);
  if (!result.accepted) return;
  assert.equal(result.state.enemies[0].hp, target.hp - battle.allies[battle.activeIndex].attack);
  assert.equal(battle.enemies[0].hp, target.hp);
});

test("Strike and skill reject missing or knocked-out targets", () => {
  const battle = createBattle();
  assert.deepEqual(validatePlayerAction(battle, "strike"), { valid: false, reason: "target-unavailable" });
  assert.deepEqual(validatePlayerAction(battle, "skill", "unknown-target"), { valid: false, reason: "target-unavailable" });

  const defeatedTarget = { ...battle, enemies: battle.enemies.map((enemy, index) => index === 0 ? { ...enemy, hp: 0 } : enemy) };
  assert.deepEqual(validatePlayerAction(defeatedTarget, "strike", battle.enemies[0].id), { valid: false, reason: "target-unavailable" });
});

test("Actions reject enemy turns and unavailable active actors", () => {
  const battle = createBattle();
  assert.deepEqual(validatePlayerAction({ ...battle, turn: "enemy", activeSide: "enemy" }, "guard"), {
    valid: false,
    reason: "battle-not-active"
  });
  assert.deepEqual(validatePlayerAction({ ...battle, allies: battle.allies.map((ally, index) => index === battle.activeIndex ? { ...ally, hp: 0 } : ally) }, "guard"), {
    valid: false,
    reason: "actor-unavailable"
  });
});

test("Guard is legal without a target and sets Guard only on the active ally", () => {
  const battle = createBattle();
  const result = resolvePlayerAction(battle, "guard");

  assert.equal(result.accepted, true);
  if (!result.accepted) return;
  assert.equal(result.state.allies[battle.activeIndex].guarding, true);
  assert.equal(result.state.allies.some((ally, index) => index !== battle.activeIndex && ally.guarding), false);
});

test("Skill applies its configured power and status without affecting a defeated target", () => {
  const battle = createBattle();
  const actorIndex = battle.activeIndex;
  const actor = {
    ...battle.allies[actorIndex],
    abilities: battle.allies[actorIndex].abilities.map((ability, index) => index === 1
      ? { ...ability, statusEffect: { kind: "burn" as const, turnsRemaining: 2, potency: 3 } }
      : ability)
  };
  const ready = { ...battle, allies: battle.allies.map((ally, index) => index === actorIndex ? actor : ally) };
  const target = ready.enemies[0];
  const result = resolvePlayerAction(ready, "skill", target.id);

  assert.equal(result.accepted, true);
  if (!result.accepted) return;
  assert.equal(result.state.enemies[0].hp, target.hp - actor.attack - actor.abilities[1].power);
  assert.deepEqual(result.state.enemies[0].statuses, [{ kind: "burn", turnsRemaining: 2, potency: 3 }]);

  const nearlyDefeated = { ...ready, enemies: ready.enemies.map((enemy, index) => index === 0 ? { ...enemy, hp: 1 } : enemy) };
  const lethal = resolvePlayerAction(nearlyDefeated, "skill", target.id);
  assert.equal(lethal.accepted, true);
  if (lethal.accepted) {
    assert.equal(lethal.state.enemies[0].hp, 0);
    assert.equal(lethal.state.enemies[0].statuses.length, 0);
  }
});

test("A stunned active ally spends the action and consumes one Stun turn", () => {
  const battle = createBattle();
  const actorIndex = battle.activeIndex;
  const stunned = applyStatus(battle.allies[actorIndex], { kind: "stun", turnsRemaining: 2, potency: 0 });
  const state = { ...battle, allies: battle.allies.map((ally, index) => index === actorIndex ? stunned : ally) };
  const result = resolvePlayerAction(state, "guard");

  assert.equal(result.accepted, true);
  if (!result.accepted) return;
  assert.equal(result.state.allies[actorIndex].statuses[0]?.turnsRemaining, 1);
  assert.equal(result.state.allies[actorIndex].guarding, false);
  assert.match(result.state.log[0], /is Stunned and loses this action/);
});

test("Skill rejects an actor without a special active ability", () => {
  const battle = createBattle();
  const actorIndex = battle.activeIndex;
  const actor = { ...battle.allies[actorIndex], abilities: battle.allies[actorIndex].abilities.slice(0, 1) };
  const state = { ...battle, allies: battle.allies.map((ally, index) => index === actorIndex ? actor : ally) };
  assert.deepEqual(validatePlayerAction(state, "skill", battle.enemies[0].id), { valid: false, reason: "ability-unavailable" });
});
