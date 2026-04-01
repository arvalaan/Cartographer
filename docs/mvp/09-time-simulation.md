# Time Simulation

## Overview

Cartographer uses a **server-side event queue** to drive all time-based game mechanics. Instead of a continuously running game loop that evaluates the entire world every tick, the server processes discrete events that are scheduled to occur at specific times. This approach is efficient (only processes what needs to happen), testable (each event is a pure function), and scales well for a small-player MVP.

This is the same pattern used by Tribal Wars and Travian -- games where actions take real minutes/hours and the server resolves them when they're due.

## Event Queue Architecture

### Core Concept

Every time-based action in the game creates a **game event** with a scheduled completion time:

1. Player requests action (e.g., "build a house")
2. Server validates and deducts resources
3. Server inserts event: `{ type: 'building_complete', scheduled_at: now + 15min, ... }`
4. Server's tick loop processes the event when `scheduled_at <= now`
5. Event handler updates game state (marks building as complete)

### Event Table

```
game_events:
  id                  -- auto-increment
  type                -- event type string
  entity_id           -- the thing this event acts on (building_id, army_id, settlement_id)
  player_id           -- which player this event belongs to
  scheduled_at        -- unix timestamp (ms) when this event should fire
  payload             -- JSON blob with event-specific data
  processed           -- boolean (0 or 1)
  processed_at        -- when it was actually processed (nullable)
  created_at          -- when the event was created
```

### Tick Loop

The server runs a simple interval (every 3 seconds):

```
every 3 seconds:
  events = SELECT * FROM game_events
           WHERE scheduled_at <= now() AND processed = 0
           ORDER BY scheduled_at ASC, id ASC

  for each event:
    handler = getHandler(event.type)
    handler.process(event)
    mark event as processed
```

Processing is **synchronous and ordered** -- events are handled one at a time in chronological order. Since SQLite is single-writer, there are no race conditions.

## Event Types

### Building Events

| Event | Trigger | Handler |
|-------|---------|---------|
| `building_complete` | Building construction finishes | Mark building as complete, free builder settler |
| `building_demolished` | Player demolishes a building | Remove building, return 50% resources |

### Resource Events

| Event | Trigger | Handler |
|-------|---------|---------|
| `resource_tick` | Recurring, every 60 seconds per settlement | Calculate production from all active buildings, add to stockpile. Re-schedule self. |
| `food_consumption` | Recurring, every 60 seconds per settlement | Deduct food based on population. Check for starvation. Re-schedule self. |

### Production Events

| Event | Trigger | Handler |
|-------|---------|---------|
| `production_complete` | Crafting batch finishes | Add output to stockpile. If inputs available, start next batch. |

### Military Events

| Event | Trigger | Handler |
|-------|---------|---------|
| `training_complete` | Unit finishes training at barracks | Upgrade unit type (recruit -> militia -> soldier). Start next in queue. |
| `army_arrives` | Army reaches destination | Check what is at destination. Trigger combat if enemy. |
| `army_returns` | Army returns to home settlement | Merge units back into garrison. Add loot to stockpile. |

### Combat Events

| Event | Trigger | Handler |
|-------|---------|---------|
| `combat_resolve` | Army arrives at enemy location | Calculate combat result. Apply casualties. Handle loot/destruction. |
| `siege_tick` | Recurring during siege, every 60 minutes | Drain food from both sides. Check for attacker retreat or defender collapse. |

### World Events

| Event | Trigger | Handler |
|-------|---------|---------|
| `bandit_spawn` | Recurring, every 2-4 hours | Spawn a bandit camp at random unclaimed location. |
| `bandit_raid` | Recurring check, every 60 minutes per camp | 10% chance to launch raid on nearest settlement within 10 tiles. |
| `bandit_growth` | Recurring, every 2 hours per camp | Add 1 bandit to camp (max 15). |
| `settler_migration` | Recurring, every 2 hours per settlement | Check morale, roll for new settler arrival. |

### Notification Events

| Event | Trigger | Handler |
|-------|---------|---------|
| `notify_army_approaching` | When enemy army is within 5 tiles | Create notification for defending player. |

## Recurring Events

Some events need to repeat indefinitely. These events **re-schedule themselves** at the end of their handler:

```
handle_resource_tick(event):
  settlement = getSettlement(event.entity_id)
  calculate and add resource production

  // Re-schedule for next tick
  insert new event: {
    type: 'resource_tick',
    entity_id: settlement.id,
    scheduled_at: now + 60_000  // 60 seconds from now
  }
```

Recurring events are created when their trigger condition begins (e.g., `resource_tick` is created when a settlement is founded) and stop when the condition ends (e.g., settlement destroyed).

## Time Scales

| Action | Duration |
|--------|----------|
| Resource gathering tick | Every 60 seconds |
| Food consumption tick | Every 60 seconds |
| Simple building construction | 10-15 minutes |
| Complex building construction | 20-30 minutes |
| Crafting batch (planks, flour) | 8-12 minutes |
| Crafting batch (weapons, armor) | 20-25 minutes |
| Military training (militia) | 30 minutes |
| Military training (soldier) | 45 minutes |
| Army travel | 2 min/tile (grass), 4 min/tile (mountain) |
| Siege tick | Every 60 minutes |
| Bandit spawn | Every 2-4 hours |
| Settler migration check | Every 2 hours |

## Client Polling

The client polls the server every 5 seconds for updated game state:

```
GET /api/game/state

Response:
{
  settlement: { resources, buildings, settlers, ... },
  armies: [ { position, destination, arrives_at, ... } ],
  notifications: [ { type, message, timestamp } ],
  pending_events: [ { type, completes_at, description } ]  // building queues, training, etc.
}
```

The client uses `completes_at` timestamps to show countdown timers locally, updating them client-side between polls.

## Consistency

- **Server is authoritative**: All game logic runs server-side. The client never modifies game state directly.
- **Event ordering**: Events are processed in `scheduled_at` order, then by `id` for ties.
- **Idempotency**: Each event is processed exactly once (the `processed` flag prevents reprocessing).
- **Catch-up**: If the server restarts, it processes all due events in order on startup.

## Connections

- **All MVP systems** use the event queue for time-based actions
- **Multiplayer** (10): Polling strategy for real-time feel
- **Combat** (07): Combat events and siege ticks
- **Crafting Chains** (04): Production completion events
- **Buildings** (05): Construction completion events
