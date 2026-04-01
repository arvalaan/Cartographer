import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

// === Players ===

export const players = sqliteTable('players', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  username: text('username').notNull().unique(),
  password_hash: text('password_hash').notNull(),
  progression_points: integer('progression_points').notNull().default(0),
  total_settlements: integer('total_settlements').notNull().default(0),
  total_battles_won: integer('total_battles_won').notNull().default(0),
  created_at: integer('created_at').notNull(),
});

export const sessions = sqliteTable('sessions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  player_id: integer('player_id')
    .notNull()
    .references(() => players.id),
  token: text('token').notNull().unique(),
  expires_at: integer('expires_at').notNull(),
});

// === Settlements ===

export const settlements = sqliteTable('settlements', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  player_id: integer('player_id')
    .notNull()
    .references(() => players.id),
  name: text('name').notNull(),
  x: integer('x').notNull(),
  y: integer('y').notNull(),
  status: text('status', { enum: ['active', 'destroyed', 'abandoned'] })
    .notNull()
    .default('active'),
  founded_at: integer('founded_at').notNull(),
  destroyed_at: integer('destroyed_at'),
});

// === Resources ===

export const resources = sqliteTable('resources', {
  settlement_id: integer('settlement_id')
    .primaryKey()
    .references(() => settlements.id),
  wood: integer('wood').notNull().default(0),
  stone: integer('stone').notNull().default(0),
  food: integer('food').notNull().default(0),
  iron_ore: integer('iron_ore').notNull().default(0),
  leather: integer('leather').notNull().default(0),
  planks: integer('planks').notNull().default(0),
  iron_bars: integer('iron_bars').notNull().default(0),
  weapons: integer('weapons').notNull().default(0),
  armor: integer('armor').notNull().default(0),
  flour: integer('flour').notNull().default(0),
  bread: integer('bread').notNull().default(0),
  storage_capacity: integer('storage_capacity').notNull().default(200),
});

// === Buildings ===

export const buildings = sqliteTable('buildings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  settlement_id: integer('settlement_id')
    .notNull()
    .references(() => settlements.id),
  type: text('type').notNull(),
  x: integer('x').notNull(),
  y: integer('y').notNull(),
  status: text('status', { enum: ['queued', 'building', 'complete', 'destroyed'] })
    .notNull()
    .default('queued'),
  health: integer('health').notNull().default(100),
  started_at: integer('started_at'),
  completes_at: integer('completes_at'),
  builder_settler_id: integer('builder_settler_id'),
});

// === Settlers ===

export const settlers = sqliteTable('settlers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  settlement_id: integer('settlement_id')
    .notNull()
    .references(() => settlements.id),
  name: text('name').notNull(),
  age: integer('age').notNull(),
  health: integer('health').notNull().default(100),
  morale: integer('morale').notNull().default(50),
  skill_farming: integer('skill_farming').notNull().default(1),
  skill_woodcutting: integer('skill_woodcutting').notNull().default(1),
  skill_mining: integer('skill_mining').notNull().default(1),
  skill_building: integer('skill_building').notNull().default(1),
  skill_fighting: integer('skill_fighting').notNull().default(1),
  task: text('task', { enum: ['idle', 'gathering', 'crafting', 'building', 'garrisoned'] })
    .notNull()
    .default('idle'),
  assigned_building_id: integer('assigned_building_id'),
  created_at: integer('created_at').notNull(),
  died_at: integer('died_at'),
});

// === Military Units ===

export const militaryUnits = sqliteTable('military_units', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  settlement_id: integer('settlement_id')
    .notNull()
    .references(() => settlements.id),
  army_id: integer('army_id'),
  type: text('type', { enum: ['recruit', 'militia', 'soldier'] })
    .notNull()
    .default('recruit'),
  base_settler_id: integer('base_settler_id')
    .notNull()
    .references(() => settlers.id),
  fighting_skill: integer('fighting_skill').notNull(),
  health: integer('health').notNull().default(100),
  status: text('status', { enum: ['stationed', 'training', 'traveling', 'fighting'] })
    .notNull()
    .default('stationed'),
});

// === Armies ===

export const armies = sqliteTable('armies', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  player_id: integer('player_id')
    .notNull()
    .references(() => players.id),
  origin_settlement_id: integer('origin_settlement_id')
    .notNull()
    .references(() => settlements.id),
  status: text('status', { enum: ['stationed', 'traveling', 'fighting', 'returning'] })
    .notNull()
    .default('stationed'),
  x: integer('x').notNull(),
  y: integer('y').notNull(),
  destination_x: integer('destination_x').notNull(),
  destination_y: integer('destination_y').notNull(),
  departed_at: integer('departed_at'),
  arrives_at: integer('arrives_at'),
  food_carried: integer('food_carried').notNull().default(0),
});

// === Game Events ===

export const gameEvents = sqliteTable('game_events', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  type: text('type').notNull(),
  entity_id: text('entity_id').notNull(),
  player_id: integer('player_id'),
  scheduled_at: integer('scheduled_at').notNull(),
  payload: text('payload').notNull().default('{}'),
  processed: integer('processed', { mode: 'boolean' }).notNull().default(false),
  processed_at: integer('processed_at'),
  created_at: integer('created_at').notNull(),
});

// === World Config ===

export const worldConfig = sqliteTable('world_config', {
  id: integer('id').primaryKey().default(1),
  seed: text('seed').notNull(),
  width: integer('width').notNull().default(500),
  height: integer('height').notNull().default(500),
  noise_scale: real('noise_scale').notNull().default(50),
  octaves: integer('octaves').notNull().default(4),
  persistence: real('persistence').notNull().default(0.5),
  lacunarity: real('lacunarity').notNull().default(1.8),
});

// === Modified Tiles ===

export const modifiedTiles = sqliteTable('modified_tiles', {
  x: integer('x').notNull(),
  y: integer('y').notNull(),
  type: text('type').notNull(),
  owner_id: integer('owner_id'),
  data: text('data').notNull().default('{}'),
});

// === Bandit Camps ===

export const banditCamps = sqliteTable('bandit_camps', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  x: integer('x').notNull(),
  y: integer('y').notNull(),
  unit_count: integer('unit_count').notNull(),
  strength_per_unit: integer('strength_per_unit').notNull().default(5),
  spawned_at: integer('spawned_at').notNull(),
  destroyed_at: integer('destroyed_at'),
});

// === Battles ===

export const battles = sqliteTable('battles', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  attacker_army_id: integer('attacker_army_id')
    .notNull()
    .references(() => armies.id),
  defender_settlement_id: integer('defender_settlement_id'),
  defender_type: text('defender_type', { enum: ['settlement', 'bandit_camp'] }).notNull(),
  status: text('status', { enum: ['traveling', 'siege', 'resolved'] })
    .notNull()
    .default('traveling'),
  attack_power: real('attack_power').notNull().default(0),
  defense_power: real('defense_power').notNull().default(0),
  result: text('result', { enum: ['attacker_won', 'defender_won'] }),
  attacker_losses: integer('attacker_losses').notNull().default(0),
  defender_losses: integer('defender_losses').notNull().default(0),
  loot: text('loot').notNull().default('{}'),
  started_at: integer('started_at').notNull(),
  resolved_at: integer('resolved_at'),
});

// === Chat Messages ===

export const chatMessages = sqliteTable('chat_messages', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  player_id: integer('player_id')
    .notNull()
    .references(() => players.id),
  message: text('message').notNull(),
  created_at: integer('created_at').notNull(),
});

// === Notifications ===

export const notifications = sqliteTable('notifications', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  player_id: integer('player_id')
    .notNull()
    .references(() => players.id),
  type: text('type').notNull(),
  message: text('message').notNull(),
  data: text('data').notNull().default('{}'),
  read: integer('read', { mode: 'boolean' }).notNull().default(false),
  created_at: integer('created_at').notNull(),
});
