import {
  applyDamage,
  applyStatus,
  consumeStun,
  type BattleState,
  type Combatant
} from "./combat";
import type { CreatureAbility } from "./creatures";

export type PlayerAction = "strike" | "skill" | "guard";

export type PlayerActionValidation =
  | { valid: true; actor: Combatant; target?: Combatant; ability?: CreatureAbility }
  | { valid: false; reason: "battle-not-active" | "actor-unavailable" | "target-unavailable" | "ability-unavailable" };

export type PlayerActionResult =
  | { accepted: true; state: BattleState }
  | { accepted: false; reason: Exclude<PlayerActionValidation, { valid: true }>["reason"] };

/** Check that a player action is legal for the current battle state. */
export function validatePlayerAction(
  state: BattleState,
  action: PlayerAction,
  targetId?: string
): PlayerActionValidation {
  if (state.turn !== "player" || state.activeSide !== "ally") {
    return { valid: false, reason: "battle-not-active" };
  }

  const actor = state.allies[state.activeIndex];
  if (!actor || actor.hp <= 0) {
    return { valid: false, reason: "actor-unavailable" };
  }

  if (action === "guard") return { valid: true, actor };

  const target = state.enemies.find((enemy) => enemy.id === targetId && enemy.hp > 0);
  if (!target) return { valid: false, reason: "target-unavailable" };

  if (action === "strike") return { valid: true, actor, target };

  const ability = actor.abilities.find((candidate) => candidate.kind === "active" && candidate.id !== "basic-strike");
  if (!ability) return { valid: false, reason: "ability-unavailable" };
  return { valid: true, actor, target, ability };
}

/** Resolve a validated player action without advancing the initiative queue. */
export function resolvePlayerAction(
  state: BattleState,
  action: PlayerAction,
  targetId?: string
): PlayerActionResult {
  const validation = validatePlayerAction(state, action, targetId);
  if (!validation.valid) return { accepted: false, reason: validation.reason };

  const next: BattleState = {
    ...state,
    allies: [...state.allies],
    enemies: [...state.enemies],
    log: [...state.log]
  };
  const actor = next.allies[state.activeIndex];
  const stun = consumeStun(actor);

  if (stun.stunned) {
    next.allies[state.activeIndex] = stun.target;
    next.log.unshift(actor.name + " is Stunned and loses this action.");
    return { accepted: true, state: next };
  }

  if (action === "guard") {
    next.allies[state.activeIndex] = { ...actor, guarding: true };
    next.log.unshift(actor.name + " braces. Defense is reinforced against the next hit.");
    return { accepted: true, state: next };
  }

  const target = validation.target!;
  const targetIndex = next.enemies.findIndex((enemy) => enemy.id === target.id);
  const power = action === "skill" ? validation.ability!.power : 0;
  const damage = actor.attack + power;
  next.enemies[targetIndex] = applyDamage(next.enemies[targetIndex], damage);
  next.log.unshift(actor.name + (action === "skill" ? " uses " + validation.ability!.name : " strikes") + " " + target.name + " for " + damage + " damage.");

  const statusEffect = action === "skill" ? validation.ability?.statusEffect : undefined;
  if (statusEffect && next.enemies[targetIndex].hp > 0) {
    next.enemies[targetIndex] = applyStatus(next.enemies[targetIndex], statusEffect);
    next.log.unshift(target.name + " is afflicted with " + statusEffect.kind.toUpperCase() + ".");
  }

  return { accepted: true, state: next };
}
