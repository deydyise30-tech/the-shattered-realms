import type { Combatant } from "./combat";

export type InitiativeSide = "ally" | "enemy";

export type InitiativeActor = {
  side: InitiativeSide;
  index: number;
  id: string;
  speed: number;
};

export function buildInitiative(allies: Combatant[], enemies: Combatant[]): InitiativeActor[] {
  return [
    ...allies.map((unit, index) => ({ side: "ally" as const, index, id: unit.id, speed: unit.speed })),
    ...enemies.map((unit, index) => ({ side: "enemy" as const, index, id: unit.id, speed: unit.speed }))
  ]
    .filter((actor) => (actor.side === "ally" ? allies[actor.index].hp : enemies[actor.index].hp) > 0)
    .sort((a, b) => b.speed - a.speed || (a.side === b.side ? a.index - b.index : a.side === "ally" ? -1 : 1));
}

/** Find the next living actor after the current queue position, wrapping to a new round. */
export function findNextInitiative(
  order: InitiativeActor[],
  currentIndex: number,
  allies: Combatant[],
  enemies: Combatant[]
): { actor: InitiativeActor; index: number; newRound: boolean } | null {
  if (order.length === 0) return null;
  for (let step = 1; step <= order.length; step += 1) {
    const index = (currentIndex + step) % order.length;
    const actor = order[index];
    const roster = actor.side === "ally" ? allies : enemies;
    if (roster[actor.index]?.hp > 0) {
      return { actor, index, newRound: index <= currentIndex };
    }
  }
  return null;
}
