# Military

## Overview

The military system transforms settlers into fighting forces. It follows the Knights and Merchants philosophy: a soldier is not conjured from thin air but built through a chain of recruitment, equipment, and training. Military units defend the settlement and project power across the map.

## Unit Types

### Recruit

- **Source**: Any idle settler enrolled at the Barracks
- **Cost**: 10 Food (signing bonus, deducted from stockpile)
- **Time**: Instant enrollment
- **Combat value**: Attack 1, Defense 1 (essentially unarmed)
- **Note**: The settler is permanently converted -- they can no longer do civilian work

### Militia

- **Source**: Recruit + 1 Weapon (Sword from Blacksmith)
- **Training time**: 30 minutes at Barracks
- **Combat value**: Attack 5 + Fighting skill, Defense 3 + Fighting skill
- **Role**: Basic fighting force, can attack and defend

### Soldier

- **Source**: Militia + 1 Armor (from Blacksmith)
- **Training time**: 45 minutes at Barracks
- **Combat value**: Attack 6 + Fighting skill, Defense 8 + Fighting skill
- **Role**: Superior defender, essential for wall garrison

## Training Pipeline

```
Idle Settler
  │ (enroll at Barracks, costs 10 Food)
  ▼
Recruit (Attack 1, Defense 1)
  │ (equip Weapon, 30 min training)
  ▼
Militia (Attack 5+skill, Defense 3+skill)
  │ (equip Armor, 45 min training)
  ▼
Soldier (Attack 6+skill, Defense 8+skill)
```

The Barracks can train one unit at a time (2 with a second worker assigned). Training queues up to 5 units.

## Armies

Military units can be organized into **armies** for offensive operations.

### Formation
- Select 1 or more military units (militia/soldiers) from the settlement
- Form them into an army with a destination
- Minimum army size: 1 unit
- Maximum army size: 20 units (MVP limit)

### Movement
- Armies travel across the map at a fixed speed: **1 tile per 2 minutes**
- Travel time = distance in tiles * 2 minutes (Manhattan distance for MVP)
- During travel, the army is visible on the map to nearby players
- Armies carry food: **1 food per unit per hour of travel** (deducted from settlement stockpile at departure)

### States
- **Stationed**: At home settlement, ready to garrison or deploy
- **Traveling**: Moving across the map toward a destination
- **Fighting**: Engaged in combat at destination
- **Returning**: Coming back to home settlement after combat

## Garrison

Military units can be **garrisoned** on wall segments for defense:
- Each wall segment supports 2 garrisoned units
- Garrisoned soldiers gain a **2x defense multiplier** (see [Combat](07-combat.md))
- Garrisoned units cannot be deployed offensively until ungarrisoned
- Gates require 1 unit to operate (open/close)

## Upkeep

Military units consume food even when idle:
- **Recruit**: 1 food/hr (same as civilian)
- **Militia**: 1.5 food/hr
- **Soldier**: 2 food/hr

If food runs out, military units desert: lose 1 military unit per hour of starvation (starting with the lowest-level unit).

## Data Model

```
military_units:
  id
  settlement_id
  army_id (nullable, null if stationed)
  type: 'recruit' | 'militia' | 'soldier'
  base_settler_id (reference to original settler)
  fighting_skill (copied from settler at enrollment)
  health: 100
  status: 'stationed' | 'training' | 'traveling' | 'fighting'

armies:
  id
  player_id
  origin_settlement_id
  status: 'stationed' | 'traveling' | 'fighting' | 'returning'
  x, y (current position)
  destination_x, destination_y
  departed_at
  arrives_at
  food_carried
```

## Connections

- **Settlers** (02): Idle settlers become recruits (permanent conversion)
- **Crafting Chains** (04): Weapons and armor are required for training
- **Buildings** (05): Barracks required for training
- **Combat** (07): Military units are the actors in all combat
- **Resources** (03): Food for upkeep, weapons/armor for equipping
- **Time Simulation** (09): Training and travel use the event queue
