// Game balance constants
// All times are in milliseconds

// === Time Scales ===
export const RESOURCE_TICK_INTERVAL = 60_000; // 60 seconds
export const FOOD_CONSUMPTION_INTERVAL = 60_000; // 60 seconds
export const FOOD_PER_SETTLER_PER_TICK = 1;
export const SETTLER_MIGRATION_INTERVAL = 2 * 60 * 60_000; // 2 hours
export const BANDIT_SPAWN_INTERVAL = 3 * 60 * 60_000; // 3 hours
export const BANDIT_GROWTH_INTERVAL = 2 * 60 * 60_000; // 2 hours
export const BANDIT_RAID_CHECK_INTERVAL = 60 * 60_000; // 1 hour
export const SIEGE_TICK_INTERVAL = 60 * 60_000; // 1 hour

// === Travel ===
export const TRAVEL_TIME_PER_TILE_GRASS = 2 * 60_000; // 2 minutes
export const TRAVEL_TIME_PER_TILE_MOUNTAIN = 4 * 60_000; // 4 minutes

// === Building Times (ms) ===
export const BUILD_TIMES: Record<string, number> = {
  house: 15 * 60_000,
  warehouse: 20 * 60_000,
  woodcutter: 10 * 60_000,
  quarry: 12 * 60_000,
  farm: 10 * 60_000,
  iron_mine: 20 * 60_000,
  tannery: 12 * 60_000,
  sawmill: 15 * 60_000,
  smelter: 20 * 60_000,
  blacksmith: 25 * 60_000,
  mill: 15 * 60_000,
  bakery: 15 * 60_000,
  barracks: 30 * 60_000,
  wall: 20 * 60_000,
  gate: 30 * 60_000,
  watchtower: 20 * 60_000,
};

// === Building Costs ===
export const BUILD_COSTS: Record<string, Record<string, number>> = {
  house: { planks: 20, stone: 10 },
  warehouse: { planks: 30, stone: 20 },
  woodcutter: { wood: 10, stone: 5 },
  quarry: { wood: 15 },
  farm: { wood: 15, stone: 5 },
  iron_mine: { wood: 20, stone: 15 },
  tannery: { wood: 15, stone: 10 },
  sawmill: { wood: 20, stone: 10 },
  smelter: { stone: 25, wood: 15 },
  blacksmith: { planks: 20, stone: 25 },
  mill: { planks: 20, stone: 10 },
  bakery: { planks: 15, stone: 10 },
  barracks: { planks: 30, stone: 20 },
  wall: { stone: 30, planks: 10 },
  gate: { stone: 40, planks: 20, iron_bars: 5 },
  watchtower: { stone: 25, planks: 15 },
};

// === Crafting ===
export const CRAFTING_RECIPES: Record<
  string,
  { inputs: Record<string, number>; outputs: Record<string, number>; time: number }
> = {
  planks: { inputs: { wood: 3 }, outputs: { planks: 2 }, time: 10 * 60_000 },
  iron_bars: { inputs: { iron_ore: 2 }, outputs: { iron_bars: 1 }, time: 15 * 60_000 },
  weapons: { inputs: { iron_bars: 2 }, outputs: { weapons: 1 }, time: 20 * 60_000 },
  armor: { inputs: { iron_bars: 2, leather: 1 }, outputs: { armor: 1 }, time: 25 * 60_000 },
  flour: { inputs: { food: 3 }, outputs: { flour: 2 }, time: 8 * 60_000 },
  bread: { inputs: { flour: 2 }, outputs: { bread: 3 }, time: 12 * 60_000 },
};

// === Gathering Rates (per hour at skill 1) ===
export const GATHERING_RATES: Record<string, { base: number; per_skill: number }> = {
  wood: { base: 10, per_skill: 3 },
  stone: { base: 6, per_skill: 2 },
  food: { base: 8, per_skill: 2 },
  iron_ore: { base: 4, per_skill: 1 },
  leather: { base: 5, per_skill: 1.5 },
};

// === Military ===
export const RECRUIT_COST = { food: 10 };
export const MILITIA_TRAINING_TIME = 30 * 60_000; // 30 minutes
export const SOLDIER_TRAINING_TIME = 45 * 60_000; // 45 minutes

export const UNIT_STATS = {
  recruit: { attack: 1, defense: 1, skill_bonus: 0.5, food_per_hour: 1 },
  militia: { attack: 5, defense: 3, skill_bonus: 1, food_per_hour: 1.5 },
  soldier: { attack: 6, defense: 8, skill_bonus: 1.5, food_per_hour: 2 },
};

// === Combat ===
export const WALL_PASSIVE_MULTIPLIER = 1.5;
export const WALL_GARRISONED_MULTIPLIER = 3.0;
export const BEHIND_WALLS_MULTIPLIER = 1.5;
export const UNITS_PER_WALL_SEGMENT = 2;

// === Settlement ===
export const BASE_STORAGE_CAPACITY = 200;
export const WAREHOUSE_STORAGE_BONUS = 500;
export const HOUSE_CAPACITY = 4;
export const SETTLEMENT_TERRITORY_RADIUS = 5;
export const MIN_SETTLEMENT_DISTANCE = 10;
export const BASE_VISION_RADIUS = 8;
export const WATCHTOWER_VISION_BONUS = 5;
export const NEW_SETTLEMENT_IMMUNITY_MS = 2 * 60 * 60_000; // 2 hours

// === Starting Resources ===
export const STARTING_RESOURCES = {
  wood: 50,
  stone: 30,
  food: 100,
  iron_ore: 0,
  leather: 0,
  planks: 0,
  iron_bars: 0,
  weapons: 0,
  armor: 0,
  flour: 0,
  bread: 0,
};

export const BASE_STARTING_SETTLERS = 3;
export const MAX_STARTING_SETTLERS = 5;

// === Bandits ===
export const MAX_BANDIT_CAMPS = 10;
export const BANDIT_CAMP_MIN_UNITS = 3;
export const BANDIT_CAMP_MAX_UNITS = 15;
export const BANDIT_CAMP_INITIAL_UNITS = 5;
export const BANDIT_RAID_CHANCE = 0.1; // 10%
export const BANDIT_RAID_RANGE = 10; // tiles
export const BANDIT_RAID_MIN_UNITS = 2;
export const BANDIT_RAID_MAX_UNITS = 5;
export const BANDIT_LOOT_MIN = 20;
export const BANDIT_LOOT_MAX = 50;
