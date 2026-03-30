import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { sql } from 'drizzle-orm';
import * as schema from './schema';

const sqlite = new Database('cartographer.db');

// Enable WAL mode for better concurrent read performance
sqlite.pragma('journal_mode = WAL');

export const db = drizzle(sqlite, { schema });
export { schema };

/**
 * Create all tables if they don't exist.
 * Uses raw SQL since Drizzle doesn't have a built-in "create if not exists" for all tables.
 */
export function initializeDatabase() {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS players (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      progression_points INTEGER NOT NULL DEFAULT 0,
      total_settlements INTEGER NOT NULL DEFAULT 0,
      total_battles_won INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      player_id INTEGER NOT NULL REFERENCES players(id),
      token TEXT NOT NULL UNIQUE,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settlements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      player_id INTEGER NOT NULL REFERENCES players(id),
      name TEXT NOT NULL,
      x INTEGER NOT NULL,
      y INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      founded_at INTEGER NOT NULL,
      destroyed_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS resources (
      settlement_id INTEGER PRIMARY KEY REFERENCES settlements(id),
      wood INTEGER NOT NULL DEFAULT 0,
      stone INTEGER NOT NULL DEFAULT 0,
      food INTEGER NOT NULL DEFAULT 0,
      iron_ore INTEGER NOT NULL DEFAULT 0,
      leather INTEGER NOT NULL DEFAULT 0,
      planks INTEGER NOT NULL DEFAULT 0,
      iron_bars INTEGER NOT NULL DEFAULT 0,
      weapons INTEGER NOT NULL DEFAULT 0,
      armor INTEGER NOT NULL DEFAULT 0,
      flour INTEGER NOT NULL DEFAULT 0,
      bread INTEGER NOT NULL DEFAULT 0,
      storage_capacity INTEGER NOT NULL DEFAULT 200
    );

    CREATE TABLE IF NOT EXISTS buildings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      settlement_id INTEGER NOT NULL REFERENCES settlements(id),
      type TEXT NOT NULL,
      x INTEGER NOT NULL,
      y INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'queued',
      health INTEGER NOT NULL DEFAULT 100,
      started_at INTEGER,
      completes_at INTEGER,
      builder_settler_id INTEGER
    );

    CREATE TABLE IF NOT EXISTS settlers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      settlement_id INTEGER NOT NULL REFERENCES settlements(id),
      name TEXT NOT NULL,
      age INTEGER NOT NULL,
      health INTEGER NOT NULL DEFAULT 100,
      morale INTEGER NOT NULL DEFAULT 50,
      skill_farming INTEGER NOT NULL DEFAULT 1,
      skill_woodcutting INTEGER NOT NULL DEFAULT 1,
      skill_mining INTEGER NOT NULL DEFAULT 1,
      skill_building INTEGER NOT NULL DEFAULT 1,
      skill_fighting INTEGER NOT NULL DEFAULT 1,
      task TEXT NOT NULL DEFAULT 'idle',
      assigned_building_id INTEGER,
      created_at INTEGER NOT NULL,
      died_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS military_units (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      settlement_id INTEGER NOT NULL REFERENCES settlements(id),
      army_id INTEGER,
      type TEXT NOT NULL DEFAULT 'recruit',
      base_settler_id INTEGER NOT NULL REFERENCES settlers(id),
      fighting_skill INTEGER NOT NULL,
      health INTEGER NOT NULL DEFAULT 100,
      status TEXT NOT NULL DEFAULT 'stationed'
    );

    CREATE TABLE IF NOT EXISTS armies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      player_id INTEGER NOT NULL REFERENCES players(id),
      origin_settlement_id INTEGER NOT NULL REFERENCES settlements(id),
      status TEXT NOT NULL DEFAULT 'stationed',
      x INTEGER NOT NULL,
      y INTEGER NOT NULL,
      destination_x INTEGER NOT NULL,
      destination_y INTEGER NOT NULL,
      departed_at INTEGER,
      arrives_at INTEGER,
      food_carried INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS game_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      player_id INTEGER,
      scheduled_at INTEGER NOT NULL,
      payload TEXT NOT NULL DEFAULT '{}',
      processed INTEGER NOT NULL DEFAULT 0,
      processed_at INTEGER,
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_game_events_pending
      ON game_events(processed, scheduled_at);

    CREATE TABLE IF NOT EXISTS world_config (
      id INTEGER PRIMARY KEY DEFAULT 1,
      seed TEXT NOT NULL,
      width INTEGER NOT NULL DEFAULT 500,
      height INTEGER NOT NULL DEFAULT 500,
      noise_scale REAL NOT NULL DEFAULT 50,
      octaves INTEGER NOT NULL DEFAULT 4,
      persistence REAL NOT NULL DEFAULT 0.5,
      lacunarity REAL NOT NULL DEFAULT 1.8
    );

    CREATE TABLE IF NOT EXISTS modified_tiles (
      x INTEGER NOT NULL,
      y INTEGER NOT NULL,
      type TEXT NOT NULL,
      owner_id INTEGER,
      data TEXT NOT NULL DEFAULT '{}',
      PRIMARY KEY (x, y)
    );

    CREATE TABLE IF NOT EXISTS bandit_camps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      x INTEGER NOT NULL,
      y INTEGER NOT NULL,
      unit_count INTEGER NOT NULL,
      strength_per_unit INTEGER NOT NULL DEFAULT 5,
      spawned_at INTEGER NOT NULL,
      destroyed_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS battles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      attacker_army_id INTEGER NOT NULL REFERENCES armies(id),
      defender_settlement_id INTEGER,
      defender_type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'traveling',
      attack_power REAL NOT NULL DEFAULT 0,
      defense_power REAL NOT NULL DEFAULT 0,
      result TEXT,
      attacker_losses INTEGER NOT NULL DEFAULT 0,
      defender_losses INTEGER NOT NULL DEFAULT 0,
      loot TEXT NOT NULL DEFAULT '{}',
      started_at INTEGER NOT NULL,
      resolved_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      player_id INTEGER NOT NULL REFERENCES players(id),
      message TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      player_id INTEGER NOT NULL REFERENCES players(id),
      type TEXT NOT NULL,
      message TEXT NOT NULL,
      data TEXT NOT NULL DEFAULT '{}',
      read INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );
  `);
}
