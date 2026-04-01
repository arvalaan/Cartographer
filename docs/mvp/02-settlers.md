# Settlers

## Overview

Settlers are the lifeblood of every settlement. Each settler is a named individual with skills, needs, and a current task. They gather resources, craft goods, construct buildings, and fight in battles. Managing your settlers -- keeping them fed, sheltered, and productive -- is the core of the early game.

## Settler Generation

When a player starts or restarts, they receive 3-5 randomly generated settlers.

### Attributes

| Attribute | Range | Description |
|-----------|-------|-------------|
| Name | Random from name pool | First name, randomly generated |
| Age | 18-45 | Affects nothing in MVP, flavor only |
| Health | 1-100 | Starts at 100, decreases from hunger/injury. At 0, settler dies. |
| Morale | 1-100 | Starts at 50, affected by needs. Affects work speed. |

### Skills

Each settler has skill levels in 5 areas, randomly assigned at generation.

| Skill | Affects | Used By |
|-------|---------|---------|
| Farming | Food gathering speed, crop yield | Farm, Mill, Bakery |
| Woodcutting | Wood gathering speed, plank production | Woodcutter, Sawmill |
| Mining | Stone/iron gathering speed | Mine, Smelter |
| Building | Construction speed | All building construction |
| Fighting | Combat attack/defense values | Militia, Soldiers |

**Skill levels**: 1 (untrained) to 5 (master). New settlers start with random levels between 1-3. Skills improve slowly through use (+1 after extended work in that skill).

### Generation Algorithm

```
For each settler:
  name = random from name pool
  age = random(18, 45)
  health = 100
  morale = 50
  skills = {
    farming:     random(1, 3),
    woodcutting: random(1, 3),
    mining:      random(1, 3),
    building:    random(1, 3),
    fighting:    random(1, 3)
  }
```

With progression bonuses, minimum skill levels may increase (e.g., all skills start at 2 instead of 1).

## Needs

Settlers have basic needs that affect their morale and health.

| Need | Effect if Unmet |
|------|----------------|
| **Food** | Loses 5 health/hour when no food available. At 0 health, settler dies. |
| **Shelter** | -10 morale if no house assigned. No health impact in MVP. |

### Food Consumption

Each settler consumes **1 food unit per hour** (game time). Food is drawn from the settlement's shared stockpile. If the stockpile is empty, all settlers begin starving simultaneously.

### Morale Effects

| Condition | Morale Change |
|-----------|--------------|
| Well-fed (food > 50% storage) | +2/hour |
| Has shelter | +1/hour |
| No food | -5/hour |
| No shelter | -2/hour |
| Won a battle | +10 (one-time) |
| Settler died | -15 (one-time, all settlers) |

**Morale impact on work speed**: Work speed = base speed * (0.5 + morale/100). At morale 50 (neutral), work is at 100%. At morale 100, work is 150%. At morale 0, work is 50%.

## Task Assignment

Each settler can be assigned to one task at a time:

- **Idle** -- Not working, available for reassignment
- **Gathering** -- Working at a resource building (farm, woodcutter, mine)
- **Crafting** -- Working at a production building (sawmill, smelter, blacksmith, etc.)
- **Building** -- Constructing a new building
- **Garrisoned** -- Stationed on walls for defense

Settlers are assigned to buildings. Each building has a worker capacity (typically 1-3). A settler assigned to a building works automatically, producing output based on their relevant skill level.

## Population Growth

In the MVP, new settlers arrive through **migration**:
- Every 2 hours (game time), if morale average > 60 and there is available housing, a new settler may arrive
- Chance = (average morale - 50) * 2%  (e.g., morale 70 = 40% chance)
- New settlers are randomly generated like starting settlers
- Population cap = total house capacity (each house holds 4 settlers)

## Death

Settlers die when:
- Health reaches 0 (starvation, combat wounds)
- Killed in battle (see [Combat](07-combat.md))

Dead settlers are removed permanently. Their loss affects other settlers' morale.

## Data Model

```
settlers:
  id
  settlement_id
  name
  age
  health
  morale
  skill_farming
  skill_woodcutting
  skill_mining
  skill_building
  skill_fighting
  task: 'idle' | 'gathering' | 'crafting' | 'building' | 'garrisoned'
  assigned_building_id (nullable)
  created_at
  died_at (nullable)
```

## Connections

- **Core Loop** (01): Starting settlers determine early strategy
- **Resources** (03): Settlers gather resources based on their skills
- **Crafting Chains** (04): Settlers work production buildings
- **Buildings** (05): Settlers construct and operate buildings
- **Military** (06): Idle settlers become recruits for military training
- **Combat** (07): Garrisoned settlers defend walls, soldiers fight in battles
