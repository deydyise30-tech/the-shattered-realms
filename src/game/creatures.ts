/**
 * Creature catalogue and shared domain model.
 *
 * The six entries below are prototype fixtures copied from the v0.1 battle.
 * Their names, elements, rarities, roles and numbers are NOT locked game canon.
 * Replace fixture values only after checking the Master Reference decisions.
 */

export type CreatureRarity = "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | (string & {});
export type CreatureElement = string;

export type CreatureStats = {
  hp: number;
  attack: number;
  defense: number;
  speed: number;
};

export type AbilityStatusEffect = {
  kind: "burn" | "poison" | "stun";
  turnsRemaining: number;
  potency: number;
};

export type CreatureAbility = {
  id: string;
  name: string;
  description: string;
  kind: "active" | "passive";
  power: number;
  statusEffect?: AbilityStatusEffect;
};

export type CreatureDefinition = {
  id: string;
  name: string;
  epithet: string;
  role: string;
  element: CreatureElement;
  rarity: CreatureRarity;
  baseStats: CreatureStats;
  abilities: CreatureAbility[];
  artKey: string;
  isPlaceholder: boolean;
};

export const CREATURE_CATALOGUE_VERSION = 1;

const basicAbility = (name: string): CreatureAbility => ({
  id: "basic-strike",
  name,
  description: "A straightforward physical attack.",
  kind: "active",
  power: 0
});

export const CREATURES: readonly CreatureDefinition[] = [
  {
    id: "emberling",
    name: "Emberling",
    epithet: "Cinder Cub",
    role: "Striker",
    element: "Fire",
    rarity: "Common",
    baseStats: { hp: 42, attack: 10, defense: 4, speed: 8 },
    abilities: [basicAbility("Cinder Claw"), {
      id: "cinder-burst", name: "Cinder Burst",
      description: "A burst of ember energy.", kind: "active", power: 8
    }],
    artKey: "emberling",
    isPlaceholder: true
  },
  {
    id: "mossback",
    name: "Mossback",
    epithet: "Moss Guardian",
    role: "Guardian",
    element: "Nature",
    rarity: "Common",
    baseStats: { hp: 55, attack: 7, defense: 8, speed: 4 },
    abilities: [basicAbility("Root Bash"), {
      id: "bark-ward", name: "Bark Ward",
      description: "Braces behind a layer of living bark.", kind: "active", power: 8
    }],
    artKey: "mossback",
    isPlaceholder: true
  },
  {
    id: "voltkit",
    name: "Voltkit",
    epithet: "Spark Prowler",
    role: "Skirmisher",
    element: "Lightning",
    rarity: "Common",
    baseStats: { hp: 36, attack: 12, defense: 3, speed: 12 },
    abilities: [basicAbility("Spark Swipe"), {
      id: "static-pounce", name: "Static Pounce",
      description: "Pounces with a concentrated electric charge.", kind: "active", power: 8
    }],
    artKey: "voltkit",
    isPlaceholder: true
  },
  {
    id: "shade-mite",
    name: "Shade Mite",
    epithet: "Riftling",
    role: "Riftborn",
    element: "Shadow",
    rarity: "Common",
    baseStats: { hp: 32, attack: 7, defense: 3, speed: 7 },
    abilities: [basicAbility("Shadow Nip")],
    artKey: "shade-mite",
    isPlaceholder: true
  },
  {
    id: "thornling",
    name: "Thornling",
    epithet: "Riftling",
    role: "Riftborn",
    element: "Nature",
    rarity: "Common",
    baseStats: { hp: 40, attack: 8, defense: 5, speed: 5 },
    abilities: [basicAbility("Briar Jab")],
    artKey: "thornling",
    isPlaceholder: true
  },
  {
    id: "ash-wisp",
    name: "Ash Wisp",
    epithet: "Riftling",
    role: "Riftborn",
    element: "Fire",
    rarity: "Common",
    baseStats: { hp: 28, attack: 9, defense: 2, speed: 10 },
    abilities: [basicAbility("Ash Flick")],
    artKey: "ash-wisp",
    isPlaceholder: true
  }
];

const creatureById = new Map(CREATURES.map((creature) => [creature.id, creature]));

export function getCreatureDefinition(id: string): CreatureDefinition | undefined {
  return creatureById.get(id);
}

export function createCreatureStats(definition: CreatureDefinition): CreatureStats {
  return { ...definition.baseStats };
}
