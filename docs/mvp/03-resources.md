# Resources

## Overview

Resources are the foundation of the settlement economy. There are 5 raw resources gathered from the world, each tied to specific biomes. Raw resources feed into crafting chains to produce refined goods and military equipment.

## Raw Resources

| Resource | Gathered From | Biome | Building |
|----------|--------------|-------|----------|
| **Wood** | Forests | Grass (elevation 0.25-0.5) | Woodcutter's Hut |
| **Stone** | Quarries | Mountain (elevation 0.7-0.85) | Quarry |
| **Food** | Fields/Animals | Grass (elevation 0.3-0.6) | Farm |
| **Iron Ore** | Deep rock | Mountain (elevation 0.85+) | Iron Mine |
| **Leather** | Animals | Grass/Sand border (elevation 0.25-0.35) | Tannery |

### Gathering Rates

Base gathering rate per settler per hour (modified by skill level):

| Resource | Base Rate | Per Skill Level |
|----------|-----------|-----------------|
| Wood | 10 units/hr | +3 units/hr |
| Stone | 6 units/hr | +2 units/hr |
| Food | 8 units/hr | +2 units/hr |
| Iron Ore | 4 units/hr | +1 unit/hr |
| Leather | 5 units/hr | +1.5 units/hr |

**Example**: A settler with Woodcutting skill 3 gathers 10 + (3 * 3) = 19 wood/hr.

### Biome Availability

Resource buildings can only be placed on tiles with the correct biome. The settlement's territory radius determines which biomes are accessible. This makes **settlement placement strategic** -- settling near mountains gives access to stone and iron but less food.

**Resource density**: Tiles closer to the biome center (e.g., deep forest, high mountain) provide a 1.5x gathering bonus. Tiles at the biome edge provide base rate.

## Crafted Resources

Produced from raw resources in production buildings (see [Crafting Chains](04-crafting-chains.md)).

| Resource | Inputs | Building |
|----------|--------|----------|
| **Planks** | Wood | Sawmill |
| **Iron Bars** | Iron Ore | Smelter |
| **Weapons** (Sword) | Iron Bars | Blacksmith |
| **Armor** | Iron Bars + Leather | Blacksmith |

### Food Chain

Food has its own production chain for higher-quality food:

| Product | Inputs | Building |
|---------|--------|----------|
| **Wheat** | (raw, from Farm) | Farm |
| **Flour** | Wheat | Mill |
| **Bread** | Flour | Bakery |

Raw food (wheat) satisfies hunger at 1:1 ratio. Bread satisfies hunger at 1:3 ratio (1 bread = 3 food units) and gives a morale bonus. This incentivizes building the full food chain.

## Storage

All resources are stored in the settlement's shared stockpile.

- **Base storage**: 200 units total (Town Hall provides this)
- **Warehouse**: +500 units per warehouse built
- If storage is full, excess production is **lost**
- Each resource type shares the same pool (no per-type limits in MVP)

## Resource Costs

Resources are spent on:
- **Building construction** (see [Buildings](05-buildings.md))
- **Settler food consumption** (1 food/hr per settler, see [Settlers](02-settlers.md))
- **Military training** (recruiting costs food, equipping costs weapons/armor)
- **Crafting** (raw resources consumed to produce refined resources)

## Data Model

```
resources:
  settlement_id (primary key)
  wood
  stone
  food
  iron_ore
  leather
  planks
  iron_bars
  weapons
  armor
  flour
  bread
  storage_capacity
```

## Connections

- **Settlers** (02): Settlers gather resources; skill level affects rate
- **Crafting Chains** (04): Raw resources are inputs for production chains
- **Buildings** (05): Buildings cost resources to construct and produce resources
- **Military** (06): Equipment and food required for military
- **World Map** (08): Biomes determine which resources are available nearby
