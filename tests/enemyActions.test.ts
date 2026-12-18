import test from "node:test";
import assert from "node:assert/strict";
import { applyStatus, createBattle, type BattleState } from "../src/game/combat";
import { resolveEnemyAction } from "../src/game/enemyActions";

function enemyTurn(state: BattleState): BattleState {
  return { ...state, turn: "enemy", activeSide: "enemy", activeIndex: 2 };
}

test("enemy action targets the weakest ally and applies Guard-aware damage", () => {
  const battle = createBattle();
  const target = { ...battle.allies[0], hp: 10, guarding: true };
  const state = enemyTurn({ ...battle, allies: [target, ...battle.allies.slice(1)] });
  const result = resolveEnemyAction(state);
  assert.ok(result);
  assert.equal(result.allies[0].hp, 7);
  assert.equal(result.allies[0].guarding, false);
  assert.match(result.log[0], /Ash Wisp .*targets Emberling for 3 damage \(Guarded\)/);
});

test("stunned enemy loses its action without attacking", () => {
  const battle = createBattle();
  const stunned = applyStatus(battle.enemies[2], { kind: "stun", turnsRemaining: 1, potency: 0 });
  const state = enemyTurn({ ...battle, enemies: [battle.enemies[0], battle.enemies[1], stunned] });
  const result = resolveEnemyAction(state);
  assert.ok(result);
  assert.deepEqual(result.allies, battle.allies);
  assert.equal(result.enemies[2].statuses.length, 0);
  assert.equal(result.log[0], "Ash Wisp is Stunned and loses this action.");
});

test("rejects non-enemy turns and knocked-out enemy actors", () => {
  const battle = createBattle();
  assert.equal(resolveEnemyAction(battle), null);
  const knockedOut = enemyTurn({ ...battle, enemies: battle.enemies.map((unit, index) => index === 2 ? { ...unit, hp: 0 } : unit) });
  assert.equal(resolveEnemyAction(knockedOut), null);
});
