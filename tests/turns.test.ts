import test from "node:test";
import assert from "node:assert/strict";
import { applyStatus, createBattle } from "../src/game/combat";
import { advanceBattle } from "../src/game/turns";

test("advanceBattle selects the next living actor without mutating the previous battle", () => {
  const battle = createBattle();
  const next = advanceBattle(battle);

  assert.equal(next.activeSide, "enemy");
  assert.equal(next.activeIndex, 2);
  assert.equal(next.turn, "enemy");
  assert.equal(battle.activeIndex, 2);
  assert.equal(battle.initiativeIndex, 0);
});

test("round wrap increments the round, ticks statuses, and resets initiative by Speed", () => {
  const battle = createBattle();
  const lastActorIndex = battle.initiative.length - 1;
  const poisonedAlly = applyStatus(battle.allies[0], { kind: "poison", turnsRemaining: 2, potency: 2 });
  const burnedEnemy = applyStatus(battle.enemies[0], { kind: "burn", turnsRemaining: 1, potency: 3 });
  const atRoundEnd = {
    ...battle,
    initiativeIndex: lastActorIndex,
    allies: battle.allies.map((ally, index) => index === 0 ? poisonedAlly : ally),
    enemies: battle.enemies.map((enemy, index) => index === 0 ? burnedEnemy : enemy)
  };

  const next = advanceBattle(atRoundEnd);
  assert.equal(next.round, 2);
  assert.equal(next.activeSide, "ally");
  assert.equal(next.activeIndex, 2);
  assert.equal(next.initiativeIndex, 0);
  assert.equal(next.allies[0].hp, poisonedAlly.hp - 2);
  assert.equal(next.allies[0].statuses[0]?.turnsRemaining, 1);
  assert.equal(next.enemies[0].hp, burnedEnemy.hp - 3);
  assert.equal(next.enemies[0].statuses.length, 0);
  assert.ok(next.log.includes("ROUND 2 begins. Initiative resets by Speed."));
});

test("round start skips a fastest actor knocked out by status damage", () => {
  const battle = createBattle();
  const poisonedVoltkit = applyStatus({ ...battle.allies[2], hp: 1 }, {
    kind: "poison",
    turnsRemaining: 1,
    potency: 1
  });
  const atRoundEnd = {
    ...battle,
    initiativeIndex: battle.initiative.length - 1,
    allies: battle.allies.map((ally, index) => index === 2 ? poisonedVoltkit : ally)
  };

  const next = advanceBattle(atRoundEnd);
  assert.equal(next.round, 2);
  assert.equal(next.allies[2].hp, 0);
  assert.equal(next.activeSide, "enemy");
  assert.equal(next.activeIndex, 2);
  assert.equal(next.initiativeIndex, 0);
  assert.equal(next.initiative.some((actor) => actor.id === "voltkit"), false);
});

test("round status damage resolves battle before assigning a defeated actor", () => {
  const battle = createBattle();
  const finalEnemy = applyStatus({ ...battle.enemies[0], hp: 1 }, {
    kind: "burn",
    turnsRemaining: 1,
    potency: 1
  });
  const atRoundEnd = {
    ...battle,
    initiativeIndex: battle.initiative.length - 1,
    enemies: battle.enemies.map((enemy, index) => index === 0 ? finalEnemy : { ...enemy, hp: 0 })
  };

  const result = advanceBattle(atRoundEnd);
  assert.equal(result.turn, "victory");
  assert.equal(result.enemies[0].hp, 0);
});
