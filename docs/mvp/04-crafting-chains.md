# Crafting Chains

## Overview

Crafting chains are the economic backbone of Cartographer, directly inspired by Knights and Merchants. Raw resources must be refined through a series of production buildings before they become useful goods or military equipment. Each step in the chain requires a building, a worker, and time.

The depth of these chains creates meaningful decisions: do you prioritize bread production to keep morale high, or rush iron bars to equip your first soldiers?

## Production Chains

### Wood Chain

```
Wood (Woodcutter) -> Planks (Sawmill)
```

- **Woodcutter's Hut**: 1 settler gathers wood from nearby forest tiles
- **Sawmill**: 1 settler converts wood into planks
- **Conversion**: 3 Wood -> 2 Planks (takes 10 minutes)
- **Use**: Planks are used for building construction (houses, workshops)

### Stone Chain

```
Stone (Quarry) -> [used directly in construction]
```

- **Quarry**: 1 settler gathers stone from mountain tiles
- Stone is used directly -- no refinement needed
- **Use**: Walls, Town Hall upgrades, fortifications

### Iron Chain

```
Iron Ore (Mine) -> Iron Bars (Smelter) -> Weapons OR Armor (Blacksmith)
```

- **Iron Mine**: 1 settler extracts iron ore from high-mountain tiles
- **Smelter**: 1 settler converts ore into bars
  - **Conversion**: 2 Iron Ore -> 1 Iron Bar (takes 15 minutes)
- **Blacksmith** produces either:
  - **Weapon (Sword)**: 2 Iron Bars -> 1 Weapon (takes 20 minutes)
  - **Armor**: 2 Iron Bars + 1 Leather -> 1 Armor (takes 25 minutes)

### Food Chain

```
Wheat (Farm) -> Flour (Mill) -> Bread (Bakery)
```

- **Farm**: 1-2 settlers produce wheat (raw food)
  - Raw wheat can be consumed directly (1 wheat = 1 food unit)
- **Mill**: 1 settler grinds wheat into flour
  - **Conversion**: 3 Wheat -> 2 Flour (takes 8 minutes)
- **Bakery**: 1 settler bakes flour into bread
  - **Conversion**: 2 Flour -> 3 Bread (takes 12 minutes)
  - **Bread value**: 1 Bread = 3 food units + morale bonus

### Leather Chain

```
Leather (Tannery) -> [used in Armor crafting at Blacksmith]
```

- **Tannery**: 1 settler produces leather from nearby grassland/sand tiles
- Leather is combined with iron bars at the Blacksmith to make armor

### Military Equipment Chain

```
Idle Settler -> Recruit (Barracks enrollment)
Recruit + Weapon -> Militia (Barracks training)
Militia + Armor -> Soldier (Barracks training)
```

- Recruiting an idle settler costs: 10 Food (signing bonus)
- Training Militia: Recruit + 1 Weapon, takes 30 minutes
- Upgrading to Soldier: Militia + 1 Armor, takes 45 minutes

See [Military](06-military.md) for full details.

## Production Building Summary

| Building | Input | Output | Rate | Workers |
|----------|-------|--------|------|---------|
| Woodcutter | (tile) | Wood | 10+/hr | 1 |
| Quarry | (tile) | Stone | 6+/hr | 1 |
| Farm | (tile) | Wheat/Food | 8+/hr | 1-2 |
| Iron Mine | (tile) | Iron Ore | 4+/hr | 1 |
| Tannery | (tile) | Leather | 5+/hr | 1 |
| Sawmill | 3 Wood | 2 Planks | per 10 min | 1 |
| Smelter | 2 Iron Ore | 1 Iron Bar | per 15 min | 1 |
| Blacksmith | varies | Weapon or Armor | per 20-25 min | 1 |
| Mill | 3 Wheat | 2 Flour | per 8 min | 1 |
| Bakery | 2 Flour | 3 Bread | per 12 min | 1 |
| Barracks | Recruit + gear | Militia/Soldier | per 30-45 min | 1-2 |

## Production Queue

Each production building maintains a **queue**:
- Player sets the desired product (for buildings that produce multiple items, like the Blacksmith)
- Production repeats automatically while inputs are available
- If inputs run out, production pauses and resumes when inputs arrive
- Queue can be paused manually by the player

## Worker Skill Impact

The worker's relevant skill affects production speed:
- **Speed multiplier**: 0.8 + (skill_level * 0.1)
- Skill 1: 0.9x speed (slower)
- Skill 3: 1.1x speed (slightly faster)
- Skill 5: 1.3x speed (significantly faster)

## Data Model

```
production_queues:
  id
  building_id
  recipe_type: 'planks' | 'iron_bars' | 'weapon' | 'armor' | 'flour' | 'bread' | 'militia' | 'soldier'
  status: 'active' | 'paused' | 'waiting_input'
  current_batch_started_at (nullable)
  current_batch_completes_at (nullable)
```

## Connections

- **Resources** (03): Raw resources are inputs, crafted resources are outputs
- **Buildings** (05): Each production step requires a specific building
- **Settlers** (02): Workers must be assigned to each building
- **Military** (06): Weapons and armor are the final output of the iron chain
- **Time Simulation** (09): All production uses the event queue for timing
