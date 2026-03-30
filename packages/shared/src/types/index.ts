// Player types
export type Player = {
  id: number;
  username: string;
  progression_points: number;
  total_settlements: number;
  total_battles_won: number;
  created_at: number;
};

// Settlement types
export type SettlementStatus = 'active' | 'destroyed' | 'abandoned';

export type Settlement = {
  id: number;
  player_id: number;
  name: string;
  x: number;
  y: number;
  status: SettlementStatus;
  founded_at: number;
  destroyed_at: number | null;
};

// Resource types
export type Resources = {
  settlement_id: number;
  wood: number;
  stone: number;
  food: number;
  iron_ore: number;
  leather: number;
  planks: number;
  iron_bars: number;
  weapons: number;
  armor: number;
  flour: number;
  bread: number;
  storage_capacity: number;
};

// Building types
export type BuildingType =
  | 'town_hall'
  | 'house'
  | 'warehouse'
  | 'woodcutter'
  | 'quarry'
  | 'farm'
  | 'iron_mine'
  | 'tannery'
  | 'sawmill'
  | 'smelter'
  | 'blacksmith'
  | 'mill'
  | 'bakery'
  | 'barracks'
  | 'wall'
  | 'gate'
  | 'watchtower';

export type BuildingStatus = 'queued' | 'building' | 'complete' | 'destroyed';

export type Building = {
  id: number;
  settlement_id: number;
  type: BuildingType;
  x: number;
  y: number;
  status: BuildingStatus;
  health: number;
  started_at: number | null;
  completes_at: number | null;
  builder_settler_id: number | null;
};

// Settler types
export type SettlerTask = 'idle' | 'gathering' | 'crafting' | 'building' | 'garrisoned';

export type Settler = {
  id: number;
  settlement_id: number;
  name: string;
  age: number;
  health: number;
  morale: number;
  skill_farming: number;
  skill_woodcutting: number;
  skill_mining: number;
  skill_building: number;
  skill_fighting: number;
  task: SettlerTask;
  assigned_building_id: number | null;
  created_at: number;
  died_at: number | null;
};

// Military types
export type MilitaryUnitType = 'recruit' | 'militia' | 'soldier';
export type MilitaryUnitStatus = 'stationed' | 'training' | 'traveling' | 'fighting';

export type MilitaryUnit = {
  id: number;
  settlement_id: number;
  army_id: number | null;
  type: MilitaryUnitType;
  base_settler_id: number;
  fighting_skill: number;
  health: number;
  status: MilitaryUnitStatus;
};

// Army types
export type ArmyStatus = 'stationed' | 'traveling' | 'fighting' | 'returning';

export type Army = {
  id: number;
  player_id: number;
  origin_settlement_id: number;
  status: ArmyStatus;
  x: number;
  y: number;
  destination_x: number;
  destination_y: number;
  departed_at: number | null;
  arrives_at: number | null;
  food_carried: number;
};

// Game event types
export type GameEventType =
  | 'building_complete'
  | 'resource_tick'
  | 'food_consumption'
  | 'production_complete'
  | 'training_complete'
  | 'army_arrives'
  | 'army_returns'
  | 'combat_resolve'
  | 'siege_tick'
  | 'bandit_spawn'
  | 'bandit_raid'
  | 'bandit_growth'
  | 'settler_migration';

export type GameEvent = {
  id: number;
  type: GameEventType;
  entity_id: string;
  player_id: number | null;
  scheduled_at: number;
  payload: string;
  processed: boolean;
  processed_at: number | null;
  created_at: number;
};

// World types
export type WorldConfig = {
  seed: string;
  width: number;
  height: number;
  noise_scale: number;
  octaves: number;
  persistence: number;
  lacunarity: number;
};

// Battle types
export type BattleResult = 'attacker_won' | 'defender_won';
export type BattleStatus = 'traveling' | 'siege' | 'resolved';

export type Battle = {
  id: number;
  attacker_army_id: number;
  defender_settlement_id: number | null;
  defender_type: 'settlement' | 'bandit_camp';
  status: BattleStatus;
  attack_power: number;
  defense_power: number;
  result: BattleResult | null;
  attacker_losses: number;
  defender_losses: number;
  loot: string;
  started_at: number;
  resolved_at: number | null;
};

// API response types
export type GameState = {
  player: Player;
  settlement: Settlement | null;
  resources: Resources | null;
  buildings: Building[];
  settlers: Settler[];
  military_units: MilitaryUnit[];
  armies: Army[];
  visible_objects: VisibleObject[];
  notifications: Notification[];
  pending_events: PendingEvent[];
};

export type VisibleObject = {
  type: 'settlement' | 'army' | 'bandit_camp';
  x: number;
  y: number;
  owner?: string;
  name?: string;
};

export type Notification = {
  id: number;
  type: string;
  message: string;
  read: boolean;
  created_at: number;
};

export type PendingEvent = {
  type: string;
  entity_id: string;
  completes_at: number;
  description: string;
};
