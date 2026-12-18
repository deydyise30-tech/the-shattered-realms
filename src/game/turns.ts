import { buildInitiative, findNextInitiative } from "./initiative";
import { resolveBattle, tickStatusEffects, type BattleState, type Combatant } from "./combat";

function tickRoster(roster: Combatant[], log: string[]): Combatant[] {
  return roster.map((unit) => {
    const result = tickStatusEffects(unit);
    log.unshift(...result.messages);
    return result.target;
  });
}

/** Advance to the next living actor, starting a new round and ticking statuses when the queue wraps. */
export function advanceBattle(state: BattleState): BattleState {
  const resolved = resolveBattle(state);
  if (resolved.turn === "victory" || resolved.turn === "defeat") return resolved;

  const next = findNextInitiative(state.initiative, state.initiativeIndex, state.allies, state.enemies);
  if (!next) return { ...state, turn: "defeat" };

  if (next.newRound) {
    const updated: BattleState = {
      ...state,
      allies: [...state.allies],
      enemies: [...state.enemies],
      log: [...state.log],
      round: state.round + 1
    };
    updated.log.unshift("ROUND " + updated.round + " begins. Initiative resets by Speed.");
    updated.allies = tickRoster(updated.allies, updated.log);
    updated.enemies = tickRoster(updated.enemies, updated.log);

    const afterStatus = resolveBattle(updated);
    if (afterStatus.turn === "victory" || afterStatus.turn === "defeat") return afterStatus;

    updated.initiative = buildInitiative(updated.allies, updated.enemies);
    const first = updated.initiative[0];
    if (!first) return resolveBattle(updated);
    updated.activeSide = first.side;
    updated.activeIndex = first.index;
    updated.initiativeIndex = 0;
    if (first.side === "ally") updated.activeAlly = first.index;
    updated.turn = first.side === "ally" ? "player" : "enemy";
    return resolveBattle(updated);
  }

  const updated: BattleState = {
    ...state,
    activeSide: next.actor.side,
    activeIndex: next.actor.index,
    initiativeIndex: next.index
  };
  if (next.actor.side === "ally") updated.activeAlly = next.actor.index;
  updated.turn = next.actor.side === "ally" ? "player" : "enemy";
  return resolveBattle(updated);
}
