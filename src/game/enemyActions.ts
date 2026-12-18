import { chooseEnemyTarget, consumeStun, receiveAttack, type BattleState } from "./combat";

/** Resolve the currently scheduled enemy action. Invalid turns and KO actors are rejected. */
export function resolveEnemyAction(state: BattleState): BattleState | null {
  if (state.turn !== "enemy" || state.activeSide !== "enemy") return null;

  const enemy = state.enemies[state.activeIndex];
  if (!enemy || enemy.hp <= 0) return null;

  const updated: BattleState = {
    ...state,
    allies: [...state.allies],
    enemies: [...state.enemies],
    log: [...state.log]
  };
  const stunned = consumeStun(enemy);
  if (stunned.stunned) {
    updated.enemies[state.activeIndex] = stunned.target;
    updated.log.unshift(enemy.name + " is Stunned and loses this action.");
    return updated;
  }

  const target = chooseEnemyTarget(updated.allies);
  const targetIndex = target ? updated.allies.findIndex((unit) => unit.id === target.id) : -1;
  if (targetIndex >= 0) {
    const hit = receiveAttack(updated.allies[targetIndex], enemy.attack);
    updated.allies[targetIndex] = hit.target;
    updated.log.unshift(enemy.name + " (SPD " + enemy.speed + ") targets " + updated.allies[targetIndex].name + " for " + hit.damage + " damage" + (hit.guarded ? " (Guarded)" : "") + ".");
  }
  return updated;
}
