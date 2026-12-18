export type Combatant = {
  id: string;
  name: string;
  role: string;
  hp: number;
  maxHp: number;
  attack: number;
  color: number;
};

export type BattleState = {
  allies: Combatant[];
  enemies: Combatant[];
  activeAlly: number;
  turn: "player" | "enemy" | "victory" | "defeat";
  round: number;
  log: string[];
  guardNext?: boolean;
};

export function createBattle(): BattleState {
  return {
    allies: [
      { id: "emberling", name: "Emberling", role: "Cinder Cub", hp: 42, maxHp: 42, attack: 10, color: 0xf28c45 },
      { id: "mossback", name: "Mossback", role: "Moss Guardian", hp: 55, maxHp: 55, attack: 7, color: 0x78ad78 },
      { id: "voltkit", name: "Voltkit", role: "Spark Prowler", hp: 36, maxHp: 36, attack: 12, color: 0xe9cf63 }
    ],
    enemies: [
      { id: "shade-mite", name: "Shade Mite", role: "Riftling", hp: 32, maxHp: 32, attack: 7, color: 0x9a83c9 },
      { id: "thornling", name: "Thornling", role: "Riftling", hp: 40, maxHp: 40, attack: 8, color: 0x79a58a },
      { id: "ash-wisp", name: "Ash Wisp", role: "Riftling", hp: 28, maxHp: 28, attack: 9, color: 0xc47d70 }
    ],
    activeAlly: 0,
    turn: "player",
    round: 1,
    log: ["A rift encounter begins. Choose an action."]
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