# Multiplayer

## Overview

Cartographer is a shared-world multiplayer game where all players inhabit the same procedurally generated map. The MVP targets 2-20 players on a single server, using REST polling for communication. The social dynamics -- cooperation, competition, and conflict -- emerge naturally from players sharing limited space and resources.

## Shared World

### Single Server, Single Map
- One game world per server instance
- All players see and interact with the same 500x500 tile map
- The world persists indefinitely (no resets in MVP)
- Players join and leave at will; their settlements persist while offline

### Offline Protection
- Settlements continue to exist when a player is offline
- Resource production and food consumption continue (via scheduled events)
- Settlements CAN be attacked while offline -- this is intentional (Tribal Wars model)
- Walls and garrisoned troops defend automatically
- **Grace period**: New settlements have a 2-hour attack immunity after founding

## Player Interaction

### Visibility
- Players can see other settlements and armies within their fog of war radius
- Settlement names and owner names are visible
- Army composition is NOT visible until combat (you can see an army moving but not its size)

### Hostile Actions
- **Attack**: Send an army to an enemy settlement (see [Combat](07-combat.md))
- **Raid**: Attack with intent to loot (same mechanics, attacker retreats after winning instead of destroying)
- Warning system: Defenders get a notification when an army is within 5 tiles (~10 min warning)

### Neutral Actions
- View other players' settlements on the map
- See army movements within vision range

### Cooperative Actions (MVP - minimal)
- No formal alliances in MVP (post-MVP feature)
- Players can choose not to attack each other (informal cooperation)
- **Shared chat**: Simple text chat visible to all players on the server

## Bandits (PvE)

Bandits provide PvE content and a reason to build military even in a peaceful server.

### Spawning
- Bandit camps spawn in unclaimed territory (>15 tiles from any settlement)
- New camp every 2-4 hours (server-wide event)
- Maximum 10 active bandit camps on the map at once (for MVP map size)

### Behavior
- Camps grow over time: +1 bandit every 2 hours, max 15 per camp
- Camps within 10 tiles of a settlement may launch raids (10% chance per hour)
- Raids send 2-5 bandits to attack the nearest settlement
- Bandits have militia-equivalent stats (Attack 5, Defense 3)

### Defeating Bandits
- Send an army to the camp's tile
- Standard combat resolution (bandits have no walls)
- Loot: 20-50 random raw resources per camp
- Destroyed camps respawn elsewhere after 1-4 hours

## Communication

### Chat (MVP)
- Single global chat channel
- Messages stored in database, last 100 messages returned on poll
- Rate limited: 1 message per 5 seconds per player

### Notifications
Players receive notifications for game events. Stored per player, returned on poll.

| Notification | Trigger |
|-------------|---------|
| "Army approaching your settlement!" | Enemy army within 5 tiles |
| "Your settlement is under attack!" | Combat begins |
| "Battle result: Victory/Defeat" | Combat resolves |
| "Bandit raid incoming!" | Bandits launch raid |
| "Building complete: [name]" | Construction finishes |
| "Training complete: [unit]" | Military training finishes |
| "New settler arrived!" | Migration event succeeds |
| "Settlers are starving!" | Food reaches 0 |

## Technical Implementation

### REST Polling
- Client polls `GET /api/game/state` every 5 seconds
- Response includes: settlement state, army positions, notifications, chat messages
- Efficient for 2-20 players: 4-20 requests per 5 seconds is trivial for Hono + SQLite

### State Snapshot
The game state endpoint returns everything the client needs:

```json
{
  "player": { "id": 1, "username": "...", "progression_points": 0 },
  "settlement": {
    "id": 1, "name": "...", "x": 50, "y": 120,
    "resources": { "wood": 150, "stone": 80, ... },
    "buildings": [...],
    "settlers": [...],
    "military_units": [...]
  },
  "armies": [
    { "id": 1, "status": "traveling", "x": 55, "y": 130, "arrives_at": 1234567890 }
  ],
  "visible_objects": [
    { "type": "settlement", "x": 65, "y": 140, "owner": "Player2", "name": "Ironhold" },
    { "type": "army", "x": 60, "y": 135, "owner": "Player2", "direction": "south" },
    { "type": "bandit_camp", "x": 45, "y": 110, "estimated_strength": "medium" }
  ],
  "notifications": [...],
  "chat": [...]
}
```

### Future: WebSocket Upgrade
Post-MVP, add WebSocket support for:
- Instant notifications (attacks, chat)
- Real-time army position updates
- Reduced server load (push instead of poll)

The API shape stays the same; only the transport changes.

## Joining and Leaving

### New Player
1. Register with username/password
2. Log in, receive session cookie
3. If no active settlement: enter placement mode (choose tile for Town Hall)
4. Town Hall placed -> settlement founded, game begins

### Returning Player
1. Log in with existing credentials
2. Settlement state loaded from database (may have changed while offline)
3. Check notifications for anything that happened while away

### After Loss
1. Settlement destroyed -> player sees migration screen
2. Progression points awarded
3. Player enters placement mode again (choose new location)
4. New settlers generated with progression bonuses

## Data Model

```
chat_messages:
  id
  player_id
  message
  created_at

notifications:
  id
  player_id
  type
  message
  data (JSON)
  read: boolean
  created_at
```

## Connections

- **Core Loop** (01): Multiplayer interaction drives the defend/thrive/fall cycle
- **Combat** (07): PvP attacks are the primary hostile interaction
- **Military** (06): Armies are visible to other players on the map
- **World Map** (08): Shared map, fog of war, settlement visibility
- **Time Simulation** (09): Polling strategy syncs client with server event processing
