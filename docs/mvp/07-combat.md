# Combat

## Overview

Combat in Cartographer is strategic and time-based, not real-time action. When an army arrives at a target, combat resolves mathematically based on unit composition, equipment, skills, and defensive structures. Walls are the great equalizer -- a well-fortified settlement with a small garrison can resist a much larger attacking force.

## Combat Resolution

### Basic Formula

When an attacking army arrives at a target:

1. **Calculate total attack power**: Sum of all attacking units' attack values
2. **Calculate total defense power**: Sum of all defending units' defense values, multiplied by wall bonuses
3. **Resolve**: Compare attack vs defense using a ratio system

### Unit Combat Values

| Unit | Base Attack | Base Defense | Skill Bonus |
|------|------------|-------------|-------------|
| Recruit | 1 | 1 | +0.5 per Fighting skill |
| Militia | 5 | 3 | +1 per Fighting skill |
| Soldier | 6 | 8 | +1.5 per Fighting skill |

**Example**: A Soldier with Fighting skill 4 has Attack = 6 + (4 * 1.5) = 12, Defense = 8 + (4 * 1.5) = 14.

### Wall Defense Multiplier

Walls are the single most important defensive structure.

| Condition | Defense Multiplier |
|-----------|-------------------|
| No walls | 1.0x |
| Walls (ungarrisoned) | 1.5x (passive fortification bonus) |
| Walls (garrisoned) | 3.0x (garrisoned units get this multiplier) |
| Behind walls (non-garrisoned defenders) | 1.5x |

**Manning requirement**: Each wall segment supports 2 garrisoned units. Unmanned wall segments still provide the passive 1.5x bonus, but garrisoned walls at 3.0x are far superior.

**Example**: A settlement with 4 wall segments and 8 garrisoned soldiers (Fighting skill 3):
- Each soldier defense = 8 + (3 * 1.5) = 12.5
- Garrisoned: 12.5 * 3.0 = 37.5 per soldier
- Total defense = 8 * 37.5 = 300

An attacker would need roughly 300+ total attack power to breach this.

### Combat Resolution Steps

1. **Compare ratio**: `ratio = total_attack / total_defense`
2. **Determine outcome**:
   - ratio >= 2.0: **Decisive attacker victory** -- Attacker loses 10% of units, defender loses 90%
   - ratio >= 1.5: **Attacker victory** -- Attacker loses 25%, defender loses 75%
   - ratio >= 1.0: **Narrow attacker victory** -- Attacker loses 40%, defender loses 60%
   - ratio >= 0.75: **Narrow defender victory** -- Attacker loses 60%, defender loses 40%
   - ratio >= 0.5: **Defender victory** -- Attacker loses 75%, defender loses 25%
   - ratio < 0.5: **Decisive defender victory** -- Attacker loses 90%, defender loses 10%

3. **Apply casualties**: Losses are distributed among units starting from the weakest (recruits first, then militia, then soldiers). Fractional units are rounded probabilistically.

4. **Settlement damage**: If attacker wins, settlement buildings take damage proportional to the victory margin. If ratio >= 2.0, the Town Hall can be destroyed (settlement falls).

## Siege Mechanics

If the attacker arrives but cannot immediately overcome the walls, a **siege** begins.

### Siege Duration
- The attacker camps outside the walls
- Siege drains attacker food: each unit consumes 2 food/hr during siege
- Siege drains defender food: normal consumption continues, but no new food can be gathered from buildings outside the walls
- Siege resolves in one of these ways:
  - **Attacker retreats**: Player recalls army or food runs out
  - **Defender sallies**: Defender sends units out to fight in open field (no wall bonus)
  - **Starvation**: Defender runs out of food, morale collapses, settlers start dying, defense weakens over time
  - **Assault**: Attacker launches assault (combat resolves immediately with current strengths)

### Siege Auto-Resolution
- Every hour during a siege, defender morale drops by 5
- When average morale drops below 20, defense power is halved
- Attacker can assault at any time during the siege

## Bandit Encounters (PvE)

Bandits are NPC threats that spawn on the map.

### Bandit Camps
- Spawn randomly in unclaimed territory every few hours
- Each camp has 3-8 bandits (equivalent to militia-level units)
- Camps grow stronger over time if left unchecked (+1 bandit per 2 hours, max 15)

### Bandit Raids
- Bandit camps within 10 tiles of a settlement may launch raids
- Raid chance: 10% per hour, checked via game event
- Raid size: 2-5 bandits
- Raids target the nearest settlement

### Defeating Bandits
- Send an army to a bandit camp tile
- Combat resolves using standard formula (bandits have no walls)
- **Loot on victory**: Random resources (20-50 of a random raw resource type)
- Destroyed camps respawn elsewhere after 1-4 hours

## Loot and Spoils

### PvP Victory
When an attacker conquers a settlement:
- Attacker gains 50% of the defender's stockpiled resources (up to army carry capacity)
- Remaining resources are destroyed
- Buildings are destroyed (defender loses settlement, triggers migration)

### Bandit Victory
- Fixed loot table per bandit camp level (see above)
- No resources lost from your settlement

## Notifications

Players receive notifications for:
- "Army approaching!" -- When an enemy army is within 5 tiles (gives ~10 minutes warning)
- "Under attack!" -- When combat begins
- "Battle result" -- Outcome with casualties and loot
- "Bandit raid incoming!" -- When bandits launch a raid

## Data Model

```
battles:
  id
  attacker_army_id
  defender_settlement_id (nullable, for PvP)
  defender_type: 'settlement' | 'bandit_camp'
  status: 'traveling' | 'siege' | 'resolved'
  attack_power
  defense_power
  result: 'attacker_won' | 'defender_won' | null
  attacker_losses
  defender_losses
  loot_gained (JSON)
  started_at
  resolved_at

bandit_camps:
  id
  x, y
  unit_count
  strength_per_unit
  spawned_at
  destroyed_at (nullable)
```

## Connections

- **Military** (06): Units are the actors in combat
- **Buildings** (05): Walls and gates provide defensive structure
- **Settlers** (02): Garrisoned settlers man the walls
- **Resources** (03): Loot and siege food consumption
- **Core Loop** (01): Settlement destruction triggers migration
- **Time Simulation** (09): Travel time, siege ticks, and combat events
- **Multiplayer** (10): PvP attacks are the primary endgame interaction
