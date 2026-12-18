import test from "node:test";
import assert from "node:assert/strict";
import {
  applyDamage,
  calculateIncomingDamage,
  applyStatus,
  chooseEnemyActor,
  chooseEnemyTarget,
  chooseNextAllyIndex,
  consumeStun,
  createBattle,
  receiveAttack,
  resolveBattle,
  tickStatusEffects
} from "../src/game/combat";

test("damage cannot reduce HP below zero", () => {
  const battle = createBattle();
  const result = applyDamage(battle.allies[0], 999);
  assert.equal(result.hp, 0);
});

test("battle resolves victory and defeat when a side has no living units", () => {
  const battle = createBattle();
  const noEnemies = { ...battle, enemies: battle.enemies.map((unit) => ({ ...unit, hp: 0 })) };
  const noAllies = { ...battle, allies: battle.allies.map((unit) => ({ ...unit, hp: 0 })) };
  assert.equal(resolveBattle(noEnemies).turn, "victory");
  assert.equal(resolveBattle(noAllies).turn, "defeat");
});

test("ally rotation follows descending Speed and skips knocked-out allies", () => {
  const battle = createBattle();
  assert.equal(battle.activeAlly, 2); // Voltkit
  assert.equal(chooseNextAllyIndex(battle.allies, 2), 0); // Emberling
  assert.equal(chooseNextAllyIndex(battle.allies, 0), 1); // Mossback

  const allies = battle.allies.map((unit, index) =>
    index === 2 ? { ...unit, hp: 0 } : unit
  );
  assert.equal(chooseNextAllyIndex(allies, 2), 0);
});

test("enemy actor selection chooses the fastest living enemy", () => {
  const battle = createBattle();
  assert.equal(chooseEnemyActor(battle.enemies)?.id, "ash-wisp");
  const enemies = battle.enemies.map((unit) =>
    unit.id === "ash-wisp" ? { ...unit, hp: 0 } : unit
  );
  assert.equal(chooseEnemyActor(enemies)?.id, "shade-mite");
});

test("enemy target selection prioritizes the lowest HP ratio", () => {
  const battle = createBattle();
  const allies = battle.allies.map((unit, index) =>
    index === 0 ? { ...unit, hp: 10 } : unit
  );
  assert.equal(chooseEnemyTarget(allies)?.id, "emberling");
  assert.equal(chooseEnemyTarget(allies.map((unit) => ({ ...unit, hp: 0 }))), null);
});

test("reapplying a status keeps the longer duration and stronger potency", () => {
  const battle = createBattle();
  const target = applyStatus(battle.allies[0], { kind: "burn", turnsRemaining: 2, potency: 3 });
  const refreshed = applyStatus(target, { kind: "burn", turnsRemaining: 1, potency: 5 });
  assert.deepEqual(refreshed.statuses, [{ kind: "burn", turnsRemaining: 2, potency: 5 }]);
});

test("Stun blocks one attempted action and is not decremented by exchange ticks", () => {
  const battle = createBattle();
  const stunned = applyStatus(battle.allies[0], { kind: "stun", turnsRemaining: 2, potency: 0 });
  const ticked = tickStatusEffects(stunned).target;
  assert.equal(ticked.statuses[0]?.turnsRemaining, 2);

  const firstAttempt = consumeStun(ticked);
  assert.equal(firstAttempt.stunned, true);
  assert.equal(firstAttempt.target.statuses[0]?.turnsRemaining, 1);
  const secondAttempt = consumeStun(firstAttempt.target);
  assert.equal(secondAttempt.stunned, true);
  assert.equal(secondAttempt.target.statuses.length, 0);
  assert.equal(consumeStun(secondAttempt.target).stunned, false);
});

test("Burn and Poison tick once per exchange and stop immediately at knockout", () => {
  const battle = createBattle();
  const target = applyStatus(
    applyStatus({ ...battle.allies[0], hp: 4 }, { kind: "burn", turnsRemaining: 3, potency: 3 }),
    { kind: "poison", turnsRemaining: 3, potency: 4 }
  );
  const result = tickStatusEffects(target);
  assert.equal(result.target.hp, 0);
  assert.equal(result.messages.length, 2);
  assert.equal(result.messages[0], "Emberling takes 3 burn damage.");
  assert.equal(result.messages[1], "Emberling takes 1 poison damage.");
  assert.equal(result.target.statuses.length, 0);
});

test("living damage-over-time statuses decrement once per exchange", () => {
  const battle = createBattle();
  const target = applyStatus(battle.allies[0], { kind: "poison", turnsRemaining: 2, potency: 1 });
  const result = tickStatusEffects(target);
  assert.equal(result.target.hp, target.hp - 1);
  assert.equal(result.target.statuses[0]?.turnsRemaining, 1);
  assert.equal(tickStatusEffects(result.target).target.statuses.length, 0);
});

test("Defense reduces incoming physical damage with a minimum of one", () => {
  assert.equal(calculateIncomingDamage(10, 4), 8);
  assert.equal(calculateIncomingDamage(3, 20), 1);
});

test("Guard protects only its owner and is consumed by the next hit", () => {
  const battle = createBattle();
  const guarded = { ...battle.allies[0], guarding: true };
  const hit = receiveAttack(guarded, 10);
  assert.equal(hit.guarded, true);
  assert.equal(hit.damage, 4); // (10 - floor(4 / 2)) / 2
  assert.equal(hit.target.hp, guarded.hp - 4);
  assert.equal(hit.target.guarding, false);

  const unguarded = receiveAttack(battle.allies[0], 10);
  assert.equal(unguarded.guarded, false);
  assert.equal(unguarded.damage, 8);
});
