# Cartographer - Game Design Index

## Vision

Cartographer is a persistent online strategy game where players lead a band of settlers fleeing their homeland to build a new settlement in a shared, living world. Through deep resource chains, meaningful crafting, and time-based simulation, players grow their settlement from a humble camp to a fortified town. Every action matters -- from felling a tree to forging a sword to manning a wall during a siege. When a settlement falls, the story continues: survivors carry hard-won knowledge to a new location, making each playthrough a chapter in a larger saga.

## Inspirations

| Game | What We Take |
|------|-------------|
| **Knights and Merchants** | Deep resource and crafting chains. Wanting a soldier means training a recruit, forging equipment, and equipping them step by step. |
| **Rimworld** | Emergent storytelling. The game is a story generator where "winning" means experiencing a compelling journey with your settlers. |
| **The Guild** | Managing a family dynasty within a living economy. Your house affairs matter. |
| **Tribal Wars / Travian** | Online persistent world. Browser-based warfare with travel times, army management, and player politics. |
| **Ironwood RPG** | Simplicity and always having something to do. Active play is always rewarded. |
| **Foxhole** | Massive persistent war where every player's contribution matters. Thousands working toward a shared objective over weeks/months. |

---

## Game Systems

### MVP Systems

Core systems required for a playable game. These are documented in detail.

| # | System | Doc | Description |
|---|--------|-----|-------------|
| 1 | Core Loop | [01-core-loop.md](mvp/01-core-loop.md) | Spawn, build, defend, lose, migrate -- the fundamental game cycle |
| 2 | Settlers | [02-settlers.md](mvp/02-settlers.md) | Random settler generation, skills, needs, and morale |
| 3 | Resources | [03-resources.md](mvp/03-resources.md) | 5 raw resources gathered from the world based on biome |
| 4 | Crafting Chains | [04-crafting-chains.md](mvp/04-crafting-chains.md) | Production chains turning raw materials into goods and equipment |
| 5 | Buildings | [05-buildings.md](mvp/05-buildings.md) | Structures for housing, production, crafting, storage, and defense |
| 6 | Military | [06-military.md](mvp/06-military.md) | Recruiting, training, equipping, and organizing armed forces |
| 7 | Combat | [07-combat.md](mvp/07-combat.md) | Battle resolution, sieges, wall defense, and bandit encounters |
| 8 | World Map | [08-world-map.md](mvp/08-world-map.md) | Shared procedural map, tile grid, biomes, fog of war, travel |
| 9 | Time Simulation | [09-time-simulation.md](mvp/09-time-simulation.md) | Server-side event queue driving all game actions |
| 10 | Multiplayer | [10-multiplayer.md](mvp/10-multiplayer.md) | Shared world, player interaction, bandits, communication |

### Post-MVP Systems

Future systems to be designed and implemented after the MVP is playable.

| System | Doc | Description |
|--------|-----|-------------|
| Economy & Trade | [economy.md](future/economy.md) | Player-to-player trading, markets, supply/demand |
| Families & Dynasty | [families.md](future/families.md) | Family trees, inheritance, generational play (The Guild) |
| Diplomacy | [diplomacy.md](future/diplomacy.md) | Alliances, treaties, faction politics |
| Tech Tree | [tech-tree.md](future/tech-tree.md) | Research and technological advancement |
| Random Events | [events.md](future/events.md) | Story generation, disasters, opportunities (Rimworld) |
| Seasons & Weather | [seasons-weather.md](future/seasons-weather.md) | Seasonal cycles affecting resources and gameplay |
| Naval | [naval.md](future/naval.md) | Ships, water travel, coastal raids and trade |
| Religion & Culture | [religion-culture.md](future/religion-culture.md) | Cultural identity, morale bonuses, temples |
| Espionage | [espionage.md](future/espionage.md) | Spies, sabotage, intelligence gathering |
| World Objectives | [world-objectives.md](future/world-objectives.md) | Server-wide campaigns, global war goals (Foxhole) |
| Hero Units | [hero-units.md](future/hero-units.md) | Named characters with unique abilities and progression |
| Terrain Improvements | [terrain-improvements.md](future/terrain-improvements.md) | Roads, bridges, irrigation, map modification |

### Architecture

Technical design documents for the implementation.

| Doc | Description |
|-----|-------------|
| [tech-stack.md](architecture/tech-stack.md) | Technology choices and rationale |
| [data-model.md](architecture/data-model.md) | Database schema and entity relationships |
| [api-design.md](architecture/api-design.md) | REST API endpoints and polling strategy |
| [project-structure.md](architecture/project-structure.md) | Monorepo layout and package organization |

---

## MVP Implementation Order

Each phase produces something testable and builds on the previous phase.

1. **Phase 1: Foundation** -- Monorepo setup, shared types, server skeleton with auth
2. **Phase 2: World** -- Map generation on server, tile API, client fetches map data
3. **Phase 3: Settlement** -- Player spawns, claims tile, builds first structures
4. **Phase 4: Economy** -- Resource gathering, crafting chains, building queues
5. **Phase 5: Military** -- Train militia, equip soldiers, form armies
6. **Phase 6: Combat** -- Attack bandits, attack other players, siege mechanics
7. **Phase 7: Full Loop** -- Loss/migration, progression retention, polish

---

## Target Scale

**MVP**: 2-20 players on a single shared world. REST polling every 5 seconds. SQLite database. Single server instance. This is enough to prove the concept and have fun with friends.

**Future**: Scale to 100+ with WebSockets, potential server regions, and database migration to PostgreSQL if needed.
