# World Map

## Overview

The world map is a shared, persistent, procedurally generated landscape that all players inhabit simultaneously. It uses the existing Simplex noise generation system to create a deterministic world from a single seed. The map contains varied biomes that determine available resources, creating strategic value in settlement placement.

## Map Generation

### Existing Foundation

The codebase already implements:
- **Simplex noise** with seeded PRNG (alea) for deterministic generation
- **Fractional Brownian Motion (FBM)** for natural-looking terrain
- **Domain warping** for more organic shapes
- **4 biomes** based on elevation thresholds

### Biomes (Current)

| Biome | Elevation Range | Resources Available |
|-------|----------------|-------------------|
| **Water** | < 0.20 | None (impassable) |
| **Sand** | 0.20 - 0.25 | Leather (border areas) |
| **Grass** | 0.25 - 0.70 | Wood, Food, Leather |
| **Mountain** | 0.70 - 1.00 | Stone, Iron Ore |

### Planned Additions (MVP)

Add sub-biomes using additional noise layers for resource variety:

| Sub-biome | Parent | Elevation + Noise | Resources |
|-----------|--------|-------------------|-----------|
| **Deep Water** | Water | < 0.10 | None (impassable) |
| **Shallow Water** | Water | 0.10 - 0.20 | None (impassable, future: fishing) |
| **Beach** | Sand | 0.20 - 0.25 | Leather |
| **Plains** | Grass | 0.25 - 0.40 | Food (best), Leather |
| **Forest** | Grass | 0.40 - 0.55 (+ tree noise) | Wood (best), Food |
| **Hills** | Grass | 0.55 - 0.70 | Stone (some), Food |
| **Low Mountain** | Mountain | 0.70 - 0.85 | Stone (best) |
| **High Mountain** | Mountain | 0.85 - 1.00 | Iron Ore (best) |

A second noise layer (different seed offset) determines tree density in the grass biome, distinguishing plains from forest.

## Map Structure

### Grid
- **Square tiles** with integer [x, y] coordinates
- **Map size**: 500 x 500 tiles for MVP (250,000 total tiles)
- **Tile size** on canvas: 4px (existing, may adjust)

### Coordinate System
- Origin [0, 0] at top-left
- X increases rightward, Y increases downward
- Consistent between server (authoritative) and client (rendering)

### Tile Data

Most tiles are computed on-the-fly from the world seed. Only **modified tiles** are stored in the database.

**Computed from seed** (not stored):
- Elevation, biome, sub-biome, resource potential

**Stored in database** (only when modified):
- Settlements placed on the tile
- Bandit camps
- Armies currently on the tile
- Resource depletion (if implemented)

## Server-Side Map

The server uses the same noise generation code (extracted to shared package) to:
1. **Validate** settlement placement (correct biome?)
2. **Validate** building placement (correct sub-biome for resource buildings?)
3. **Calculate** travel distances between points
4. **Determine** resource availability and gathering bonuses

The world seed and generation parameters are stored once. Any tile's properties can be recomputed deterministically.

## Client-Side Map

The client:
1. **Renders** terrain using the existing canvas-based noise generation
2. **Overlays** game objects received from the server: settlements, armies, bandit camps
3. **Supports** WASD/mouse navigation (already implemented)
4. **Shows** only what the player can see (fog of war)

## Fog of War

Players can only see a limited area around their settlement and armies.

| Source | Vision Radius |
|--------|--------------|
| Settlement (Town Hall) | 8 tiles |
| Watchtower | +5 tiles (added to settlement radius) |
| Army (traveling) | 3 tiles |

- Tiles outside vision range are **fogged**: terrain is visible (player can see the map) but game objects (other settlements, armies) are hidden
- Fog updates when the player polls for game state

## Travel

Movement across the map follows simple rules:
- **Speed**: 1 tile per 2 minutes (all armies move at same speed)
- **Distance**: Manhattan distance (|dx| + |dy|) for MVP. Diagonal movement costs same as two cardinal moves.
- **Water**: Impassable. Armies must path around water bodies.
- **Mountains**: Passable but slow (1 tile per 4 minutes through mountain tiles)
- **Pathfinding**: Straight-line with water avoidance (simple BFS/A* on server)

### Travel Time Examples
- 5 tiles away on grass: 10 minutes
- 10 tiles through mountains: 40 minutes
- 20 tiles mixed terrain: ~45-60 minutes

## Settlement Placement Rules

- Must be on grass or sand biome
- Must be at least **10 tiles** from any other settlement
- Must not be on water or mountain peak
- Player chooses location; server validates

## Data Model

```
world_config:
  seed
  width: 500
  height: 500
  noise_scale
  octaves
  persistence
  lacunarity
  (all generation parameters, set once at world creation)

modified_tiles:
  x, y (composite primary key)
  type: 'settlement' | 'bandit_camp' | 'army'
  owner_id (nullable)
  data (JSON -- settlement_id, army_id, etc.)
```

## Connections

- **Resources** (03): Biomes determine resource availability per tile
- **Buildings** (05): Building placement depends on biome tiles
- **Military** (06): Armies travel across the map with distance-based timing
- **Combat** (07): Bandit camps spawn on map tiles
- **Multiplayer** (10): All players share the same map
- **Time Simulation** (09): Travel events use map distance for timing
