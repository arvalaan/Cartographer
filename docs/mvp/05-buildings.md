# Buildings

## Overview

Buildings are the physical infrastructure of a settlement. They provide housing, resource gathering, production, storage, training, and defense. Every building costs resources to construct, takes time to build, and requires settlers to operate.

Buildings can only be placed within the settlement's territory radius (centered on the Town Hall). Resource buildings must be placed on appropriate biome tiles.

## Building List

### Core

| Building | Cost | Build Time | Workers | Description |
|----------|------|------------|---------|-------------|
| **Town Hall** | Free (placed on settle) | Instant | 0 | Settlement center. Defines territory. Provides 200 base storage. |
| **House** | 20 Planks, 10 Stone | 15 min | 0 | Houses 4 settlers. Required to grow population. |
| **Warehouse** | 30 Planks, 20 Stone | 20 min | 0 | +500 storage capacity. |

### Resource Gathering

| Building | Cost | Build Time | Workers | Biome Requirement |
|----------|------|------------|---------|-------------------|
| **Woodcutter's Hut** | 10 Wood, 5 Stone | 10 min | 1 | Grass (forest elevation) |
| **Quarry** | 15 Wood | 12 min | 1 | Mountain (low) |
| **Farm** | 15 Wood, 5 Stone | 10 min | 1-2 | Grass |
| **Iron Mine** | 20 Wood, 15 Stone | 20 min | 1 | Mountain (high) |
| **Tannery** | 15 Wood, 10 Stone | 12 min | 1 | Grass/Sand border |

### Production

| Building | Cost | Build Time | Workers | Produces |
|----------|------|------------|---------|----------|
| **Sawmill** | 20 Wood, 10 Stone | 15 min | 1 | Planks from Wood |
| **Smelter** | 25 Stone, 15 Wood | 20 min | 1 | Iron Bars from Iron Ore |
| **Blacksmith** | 20 Planks, 25 Stone | 25 min | 1 | Weapons / Armor |
| **Mill** | 20 Planks, 10 Stone | 15 min | 1 | Flour from Wheat |
| **Bakery** | 15 Planks, 10 Stone | 15 min | 1 | Bread from Flour |

### Military

| Building | Cost | Build Time | Workers | Description |
|----------|------|------------|---------|-------------|
| **Barracks** | 30 Planks, 20 Stone | 30 min | 1-2 | Trains recruits into militia/soldiers |

### Defense

| Building | Cost | Build Time | Workers | Description |
|----------|------|------------|---------|-------------|
| **Wall Segment** | 30 Stone, 10 Planks | 20 min | 0 (builders to construct) | Blocks passage. Multiplies defender strength. |
| **Gate** | 40 Stone, 20 Planks, 5 Iron Bars | 30 min | 0 | Passage through walls. Weak point in defense. |
| **Watchtower** | 25 Stone, 15 Planks | 20 min | 1 | Extends fog of war visibility radius. |

## Territory

The settlement's territory is a circular radius around the Town Hall:
- **Base radius**: 5 tiles
- Each constructed building extends the effective territory slightly (not in MVP -- fixed radius)
- Buildings must be placed within this radius
- Resource buildings must be on tiles with the matching biome

## Construction

### Process
1. Player selects a building to construct and a valid tile
2. Server validates: resources available, tile is valid, within territory
3. Resources are deducted immediately
4. A `building_construction` event is scheduled (see [Time Simulation](09-time-simulation.md))
5. An idle settler with the highest Building skill is automatically assigned as builder
6. When the event fires, the building is marked as complete

### Construction Speed
- Base time is listed in the table above
- Modified by the builder's Building skill: time = base_time / (0.8 + skill * 0.1)
- Multiple builders on the same building do NOT speed it up (MVP simplification)

### Building Queue
- Only one building can be under construction at a time (per builder)
- Players can queue up to 3 buildings -- the next starts when the current finishes

## Upgrades

In the MVP, buildings do not have upgrade levels. Each building type can be built multiple times (e.g., 3 farms, 2 houses). Post-MVP will add building levels for increased efficiency.

## Destruction

Buildings can be destroyed by:
- **Siege** -- Attackers breach walls and destroy buildings
- **Player choice** -- Demolish a building (returns 50% of resources)

When the Town Hall is destroyed, the settlement is considered fallen (see [Core Loop](01-core-loop.md)).

## Data Model

```
buildings:
  id
  settlement_id
  type: 'town_hall' | 'house' | 'warehouse' | 'woodcutter' | 'quarry' | 'farm' |
        'iron_mine' | 'tannery' | 'sawmill' | 'smelter' | 'blacksmith' |
        'mill' | 'bakery' | 'barracks' | 'wall' | 'gate' | 'watchtower'
  x, y (tile within settlement territory)
  status: 'queued' | 'building' | 'complete' | 'destroyed'
  health: 100 (damaged during attacks)
  started_at
  completes_at
  builder_settler_id (nullable)
```

## Connections

- **Resources** (03): Buildings cost resources and produce resources
- **Settlers** (02): Settlers construct and operate buildings
- **Crafting Chains** (04): Production buildings are part of crafting chains
- **Military** (06): Barracks trains military units
- **Combat** (07): Walls and gates provide defensive bonuses
- **World Map** (08): Building placement depends on biome tiles
