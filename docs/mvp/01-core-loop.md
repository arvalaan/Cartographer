# Core Loop

## Overview

The core loop of Cartographer follows a cycle: **Flee -> Settle -> Build -> Defend -> Thrive (or Fall) -> Migrate**. Players begin as a band of settlers fleeing their homeland. They must find a suitable location, establish a settlement, grow their economy, and defend against threats. If the settlement is destroyed or becomes unsustainable, survivors carry forward accumulated knowledge and start anew elsewhere.

This cycle is the beating heart of the game. "Losing" is not a failure -- it is a chapter ending. The migration mechanic ensures that experienced players always have an advantage in their next settlement, creating a sense of long-term progression even through setbacks.

## The Cycle

### 1. Flee (Game Start / Restart)

When a player starts or restarts, they receive:
- **3-5 random settlers** with varied skills (see [Settlers](02-settlers.md))
- **Starting resources**: A small cache of food, wood, and stone (enough for ~2 basic buildings)
- **Progression bonuses** (on restart only): Based on accumulated progression points from previous settlements

The player is placed at the edge of the map and must choose a location to settle. The starting position should be near unclaimed, resource-rich land.

### 2. Settle

The player selects a tile to place their **Town Hall** -- the center of their settlement. Tile selection matters:
- Must be on grass or sand biome (not water or mountain peak)
- Nearby biomes determine available resources (see [Resources](03-resources.md))
- Distance from other players creates natural buffer zones

The Town Hall is placed instantly (the one free action) and defines the settlement's territory: a radius of tiles the player can build within.

### 3. Build

The player grows their settlement by:
- Constructing buildings for resource gathering and crafting (see [Buildings](05-buildings.md))
- Establishing production chains to create refined goods (see [Crafting Chains](04-crafting-chains.md))
- Building houses to increase population cap
- Erecting walls and defenses (see [Combat](07-combat.md))

All construction takes real time (see [Time Simulation](09-time-simulation.md)).

### 4. Defend

As settlements grow, they become targets:
- **Bandits** periodically raid nearby settlements (PvE)
- **Other players** may attack for resources or territory
- **Sieges** test the settlement's walls and garrison

Defense requires preparation: walls, trained soldiers, stockpiled food for sieges (see [Military](06-military.md), [Combat](07-combat.md)).

### 5. Thrive or Fall

**Thriving** means: sustainable food, growing population, strong military, active crafting chains, expanding territory.

**Falling** happens when:
- Settlement is conquered in a siege (walls breached, town hall destroyed)
- Starvation (food runs out, settlers die)
- Abandonment (all settlers die or flee)

### 6. Migrate (On Loss)

When a settlement falls:
- The player's settlement is destroyed and the tile is freed
- **Progression points** are awarded based on: settlement age, buildings constructed, battles won, resources produced
- Progression points unlock: bonus starting resources, extra starting settlers, skill bonuses for new settlers
- The player returns to the **Flee** phase with their new settlers

## Progression Points

Progression points are the permanent currency that persists across settlement lives.

| Action | Points |
|--------|--------|
| Each building constructed | 5 |
| Each crafting chain completed | 10 |
| Each battle won (PvE) | 3 |
| Each battle won (PvP) | 10 |
| Each full day survived | 2 |
| Settlement destroyed (attacker) | 25 |

### Progression Rewards

| Points Required | Reward |
|----------------|--------|
| 0 | 3 settlers, basic starting resources |
| 50 | +1 starting settler |
| 150 | +50% starting resources |
| 300 | +1 starting settler, settlers start with skill level 2 |
| 500 | +100% starting resources, +1 starting settler |

## Data Model

```
players:
  id
  username
  password_hash
  progression_points
  total_settlements_founded
  total_battles_won
  created_at

settlements:
  id
  player_id
  name
  x, y (tile coordinates)
  founded_at
  destroyed_at (null if active)
  status: 'active' | 'destroyed' | 'abandoned'
```

## Connections

- **Settlers** (02): Starting settlers are the player's initial workforce
- **Resources** (03): Starting resources determine early build options
- **Buildings** (05): Town Hall placement begins the settlement
- **Combat** (07): Siege/destruction triggers the migration mechanic
- **Multiplayer** (10): Other players are the primary threat driving the cycle
