import { CREATURES, createCreatureStats, type CreatureAbility, type CreatureDefinition } from "./creatures";
import { buildInitiative, type InitiativeActor, type InitiativeSide } from "./initiative";

export type StatusKind = "burn" | "poison" | "stun";

export type StatusEffect = {
  kind: StatusKind;
  turnsRemaining: number;
  potency: number;
};

export type Combatant = {
  id: string;
  creatureId: string;
  name: string;
  role: string;
  element: string;
  rarity: string;
  level: number;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  speed: number;
  abilities: CreatureAbility[];
  statuses: StatusEffect[];
  guarding: boolean;
  color: number;
};

export type BattleState = {
  allies: Combatant[];
  enemies: Combatant[];
  activeAlly: number;
  activeSide: InitiativeSide;
  activeIndex: number;
  initiative: InitiativeActor[];
  initiativeIndex: number;
  turn: "player" | "enemy" | "victory" | "defeat";
  round: number;
  log: string[];
  guardNext?: boolean;
};

const DISPLAY_COLORS: Record<string, number> = {
  emberling: 0xf28c45,
  mossback: 0x78ad78,
  voltkit: 0xe9cf63,
  "shade-mite": 0x9a83c9,
  thornling: 0x79a58a,
  "ash-wisp": 0xc47d70
};

function createCombatant(definition: CreatureDefinition): Combatant {
  const stats = createCreatureStats(definition);
  return {
    id: definition.id,
    creatureId: definition.id,
    name: definition.name,
    role: definition.epithet,
    element: definition.element,
    rarity: definition.rarity,
    level: 1,
    hp: stats.hp,
    maxHp: stats.hp,
    attack: stats.attack,
    defense: stats.defense,
    speed: stats.speed,
    abilities: definition.abilities,
    statuses: [],
    guarding: false,
    color: DISPLAY_COLORS[definition.id] ?? 0x9caeae
  };
}

export function createBattle(): BattleState {
  const byId = (id: string) => {
    const definition = CREATURES.find((creature) => creature.id === id);
    if (!definition) throw new Error(`Missing creature definition: ${id}`);
    return createCombatant(definition);
  };

  const allies = [byId("emberling"), byId("mossback"), byId("voltkit")];
  const enemies = [byId("shade-mite"), byId("thornling"), byId("ash-wisp")];
  const initiative = buildInitiative(allies, enemies);
  const first = initiative[0];
  return {
    allies,
    enemies,
    activeAlly: first.side === "ally" ? first.index : allies.findIndex((unit) => unit.hp > 0),
    activeSide: first.side,
    activeIndex: first.index,
    initiative,
    initiativeIndex: 0,
    turn: first.side === "ally" ? "player" : "enemy",
    round: 1,
    log: ["A rift encounter begins. All six combatants act by Speed."]
  };
}

export function living(list: Combatant[]) {
  return list.filter((unit) => unit.hp > 0);
}

export function resolveBattle(state: BattleState): BattleState {
  if (living(state.enemies).length === 0) return { ...state, turn: "victory" };
  if (living(state.allies).length === 0) return { ...state, turn: "defeat" };
  return state;
}

export function applyDamage(target: Combatant, amount: number): Combatant {
  return { ...target, hp: Math.max(0, target.hp - amount) };
}

/** Physical damage is reduced by half the target's Defense, rounded down. */
export function calculateIncomingDamage(attack: number, defense: number, guarding = false): number {
  const defended = Math.max(1, attack - Math.floor(defense / 2));
  return guarding ? Math.max(1, Math.floor(defended / 2)) : defended;
}

/** Apply a hit and consume Guard only when the guarded combatant is struck. */
export function receiveAttack(target: Combatant, attack: number): { target: Combatant; damage: number; guarded: boolean } {
  const guarded = target.guarding;
  const damage = calculateIncomingDamage(attack, target.defense, guarded);
  return { target: { ...applyDamage(target, damage), guarding: false }, damage, guarded };
}


/**
 * Rotate through living allies by Speed (highest first). If the current
 * actor has been knocked out, the fastest remaining ally takes over.
 */
export function chooseNextAllyIndex(allies: Combatant[], currentIndex: number): number {
  const order = allies
    .map((unit, index) => ({ unit, index }))
    .filter(({ unit }) => unit.hp > 0)
    .sort((a, b) => b.unit.speed - a.unit.speed || a.index - b.index);

  if (order.length === 0) return -1;
  const currentOrderIndex = order.findIndex(({ index }) => index === currentIndex);
  return order[(currentOrderIndex + 1) % order.length].index;
}

/**
 * Enemy AI target selection: prioritize the ally closest to being knocked out.
 * Ties are broken by lower remaining HP, then higher attack (greater threat).
 */
export function chooseEnemyTarget(allies: Combatant[]): Combatant | null {
  return living(allies).sort((a, b) => {
    const healthRatio = a.hp / a.maxHp - b.hp / b.maxHp;
    if (healthRatio !== 0) return healthRatio;
    if (a.hp !== b.hp) return a.hp - b.hp;
    return b.attack - a.attack;
  })[0] ?? null;
}

/**
 * Select the fastest living enemy as the acting unit; Attack breaks Speed ties.
 */
export function chooseEnemyActor(enemies: Combatant[]): Combatant | null {
  return living(enemies).sort((a, b) => b.speed - a.speed || b.attack - a.attack)[0] ?? null;
}


/** Add or refresh a status. Reapplying keeps the longer duration and stronger potency. */
export function applyStatus(target: Combatant, effect: StatusEffect): Combatant {
  const existing = target.statuses.find((status) => status.kind === effect.kind);
  const statuses = existing
    ? target.statuses.map((status) => status.kind === effect.kind
      ? { ...status, turnsRemaining: Math.max(status.turnsRemaining, effect.turnsRemaining), potency: Math.max(status.potency, effect.potency) }
      : status)
    : [...target.statuses, { ...effect }];
  return { ...target, statuses };
}

/** Consume one Stun when its owner attempts an action. Returns whether the action is blocked. */
export function consumeStun(target: Combatant): { target: Combatant; stunned: boolean } {
  const stun = target.statuses.find((status) => status.kind === "stun");
  if (!stun) return { target, stunned: false };
  const statuses = target.statuses
    .map((status) => status.kind === "stun" ? { ...status, turnsRemaining: status.turnsRemaining - 1 } : status)
    .filter((status) => status.turnsRemaining > 0);
  return { target: { ...target, statuses }, stunned: true };
}

/**
 * Resolve Burn and Poison once at the end of each battle exchange.
 * Stun duration is consumed only when its owner attempts an action.
 * Damage-over-time effects stop immediately when the target is knocked out.
 */
export function tickStatusEffects(target: Combatant): { target: Combatant; messages: string[] } {
  if (target.hp <= 0 || target.statuses.length === 0) return { target, messages: [] };

  let updated = { ...target };
  const messages: string[] = [];
  const remainingStatuses: StatusEffect[] = [];

  for (const status of target.statuses) {
    if (status.kind === "stun") {
      remainingStatuses.push(status);
      continue;
    }

    if (updated.hp > 0) {
      const damage = Math.min(updated.hp, Math.max(1, status.potency));
      updated = applyDamage(updated, damage);
      messages.push(target.name + " takes " + damage + " " + status.kind + " damage.");
    }

    if (updated.hp > 0 && status.turnsRemaining > 1) {
      remainingStatuses.push({ ...status, turnsRemaining: status.turnsRemaining - 1 });
    }
  }

  updated.statuses = updated.hp > 0 ? remainingStatuses : [];
  return { target: updated, messages };
}
