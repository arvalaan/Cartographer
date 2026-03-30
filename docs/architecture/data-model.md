# Data Model

## Overview

The database schema is designed for SQLite with Drizzle ORM. Tables are normalized for clarity but kept simple for the MVP. The event queue table is the central mechanism driving all time-based game logic.

## Entity Relationship Diagram

```
players 1──N settlements 1──N buildings
   │                │
   │                ├──1 resources
   │                │
   │                ├──N settlers
   │                │
   │                └──N military_units
   │
   ├──N sessions
   │
   ├──N armies ────────N military_units
   │
   └──N notifications

game_events (independent, references entities by id)

world_config (singleton)
modified_tiles (sparse map data)
bandit_camps
battles
chat_messages
```

## Tables

### players

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| username | TEXT UNIQUE | Login name |
| password_hash | TEXT | bcrypt hash |
| progression_points | INTEGER | Persists across settlement lives |
| total_settlements | INTEGER | Lifetime count |
| total_battles_won | INTEGER | Lifetime count |
| created_at | INTEGER | Unix timestamp ms |

### sessions

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| player_id | INTEGER FK | References players |
| token | TEXT UNIQUE | Session token (stored in cookie) |
| expires_at | INTEGER | Unix timestamp ms |

### settlements

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| player_id | INTEGER FK | References players |
| name | TEXT | Settlement name |
| x | INTEGER | Map tile X |
| y | INTEGER | Map tile Y |
| status | TEXT | 'active', 'destroyed', 'abandoned' |
| founded_at | INTEGER | Unix timestamp ms |
| destroyed_at | INTEGER | Nullable |

### resources

One row per settlement. Updated by resource tick events.

| Column | Type | Description |
|--------|------|-------------|
| settlement_id | INTEGER PK FK | References settlements |
| wood | INTEGER | Raw wood |
| stone | INTEGER | Raw stone |
| food | INTEGER | Raw food / wheat |
| iron_ore | INTEGER | Raw iron ore |
| leather | INTEGER | Raw leather |
| planks | INTEGER | Crafted from wood |
| iron_bars | INTEGER | Crafted from iron ore |
| weapons | INTEGER | Crafted from iron bars |
| armor | INTEGER | Crafted from iron bars + leather |
| flour | INTEGER | Crafted from wheat |
| bread | INTEGER | Crafted from flour |
| storage_capacity | INTEGER | Max total resources |

### buildings

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| settlement_id | INTEGER FK | References settlements |
| type | TEXT | Building type enum |
| x | INTEGER | Tile X within territory |
| y | INTEGER | Tile Y within territory |
| status | TEXT | 'queued', 'building', 'complete', 'destroyed' |
| health | INTEGER | 0-100, damaged in attacks |
| started_at | INTEGER | Nullable, unix timestamp ms |
| completes_at | INTEGER | Nullable, unix timestamp ms |
| builder_settler_id | INTEGER FK | Nullable, references settlers |

### settlers

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| settlement_id | INTEGER FK | References settlements |
| name | TEXT | Settler name |
| age | INTEGER | 18-45 |
| health | INTEGER | 0-100 |
| morale | INTEGER | 0-100 |
| skill_farming | INTEGER | 1-5 |
| skill_woodcutting | INTEGER | 1-5 |
| skill_mining | INTEGER | 1-5 |
| skill_building | INTEGER | 1-5 |
| skill_fighting | INTEGER | 1-5 |
| task | TEXT | 'idle', 'gathering', 'crafting', 'building', 'garrisoned' |
| assigned_building_id | INTEGER FK | Nullable, references buildings |
| created_at | INTEGER | Unix timestamp ms |
| died_at | INTEGER | Nullable |

### military_units

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| settlement_id | INTEGER FK | References settlements |
| army_id | INTEGER FK | Nullable, references armies |
| type | TEXT | 'recruit', 'militia', 'soldier' |
| base_settler_id | INTEGER FK | References settlers (original settler) |
| fighting_skill | INTEGER | Copied from settler at enrollment |
| health | INTEGER | 0-100 |
| status | TEXT | 'stationed', 'training', 'traveling', 'fighting' |

### armies

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| player_id | INTEGER FK | References players |
| origin_settlement_id | INTEGER FK | References settlements |
| status | TEXT | 'stationed', 'traveling', 'fighting', 'returning' |
| x | INTEGER | Current map X |
| y | INTEGER | Current map Y |
| destination_x | INTEGER | Target X |
| destination_y | INTEGER | Target Y |
| departed_at | INTEGER | Nullable |
| arrives_at | INTEGER | Nullable |
| food_carried | INTEGER | Food supply for travel |

### game_events

The central event queue driving all time-based mechanics.

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| type | TEXT | Event type string |
| entity_id | TEXT | ID of related entity |
| player_id | INTEGER FK | Nullable, references players |
| scheduled_at | INTEGER | When to process (unix ms) |
| payload | TEXT | JSON blob with event data |
| processed | INTEGER | 0 or 1 |
| processed_at | INTEGER | Nullable |
| created_at | INTEGER | Unix timestamp ms |

**Index**: `(processed, scheduled_at)` for efficient tick queries.

### world_config

Singleton table storing world generation parameters.

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Always 1 |
| seed | TEXT | World generation seed |
| width | INTEGER | Map width in tiles |
| height | INTEGER | Map height in tiles |
| noise_scale | REAL | Noise scale parameter |
| octaves | INTEGER | FBM octaves |
| persistence | REAL | FBM persistence |
| lacunarity | REAL | FBM lacunarity |

### modified_tiles

Sparse storage for tiles that differ from procedural generation.

| Column | Type | Description |
|--------|------|-------------|
| x | INTEGER | Tile X (composite PK) |
| y | INTEGER | Tile Y (composite PK) |
| type | TEXT | 'settlement', 'bandit_camp' |
| owner_id | INTEGER | Nullable, references players |
| data | TEXT | JSON blob |

### bandit_camps

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| x | INTEGER | Map tile X |
| y | INTEGER | Map tile Y |
| unit_count | INTEGER | Current bandit count |
| strength_per_unit | INTEGER | Combat value per bandit |
| spawned_at | INTEGER | Unix timestamp ms |
| destroyed_at | INTEGER | Nullable |

### battles

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| attacker_army_id | INTEGER FK | References armies |
| defender_settlement_id | INTEGER FK | Nullable |
| defender_type | TEXT | 'settlement', 'bandit_camp' |
| status | TEXT | 'traveling', 'siege', 'resolved' |
| attack_power | REAL | Calculated total attack |
| defense_power | REAL | Calculated total defense |
| result | TEXT | Nullable, 'attacker_won', 'defender_won' |
| attacker_losses | INTEGER | Units lost |
| defender_losses | INTEGER | Units lost |
| loot | TEXT | JSON blob |
| started_at | INTEGER | Unix timestamp ms |
| resolved_at | INTEGER | Nullable |

### chat_messages

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| player_id | INTEGER FK | References players |
| message | TEXT | Chat text |
| created_at | INTEGER | Unix timestamp ms |

### notifications

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| player_id | INTEGER FK | References players |
| type | TEXT | Notification type |
| message | TEXT | Display text |
| data | TEXT | JSON blob |
| read | INTEGER | 0 or 1 |
| created_at | INTEGER | Unix timestamp ms |
