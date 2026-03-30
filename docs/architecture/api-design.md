# API Design

## Overview

The MVP uses a REST API with session cookie authentication. The client polls every 5 seconds for game state updates. All game logic is server-authoritative -- the client sends action requests and renders the server's response.

## Authentication

### Register
```
POST /api/auth/register
Body: { "username": "string", "password": "string" }
Response: { "player": { "id": 1, "username": "..." } }
Sets session cookie.
```

### Login
```
POST /api/auth/login
Body: { "username": "string", "password": "string" }
Response: { "player": { "id": 1, "username": "...", "progression_points": 0 } }
Sets session cookie.
```

### Logout
```
POST /api/auth/logout
Response: { "ok": true }
Clears session cookie.
```

## Game State (Polling Endpoint)

This is the main endpoint the client calls every 5 seconds.

```
GET /api/game/state
Response: {
  "player": {
    "id": 1,
    "username": "...",
    "progression_points": 150
  },
  "settlement": {
    "id": 1,
    "name": "Oakvale",
    "x": 50, "y": 120,
    "status": "active",
    "resources": {
      "wood": 150, "stone": 80, "food": 200,
      "iron_ore": 30, "leather": 45,
      "planks": 60, "iron_bars": 10,
      "weapons": 2, "armor": 1,
      "flour": 15, "bread": 8,
      "storage_capacity": 700
    },
    "buildings": [
      { "id": 1, "type": "town_hall", "status": "complete", "x": 50, "y": 120 },
      { "id": 2, "type": "house", "status": "building", "completes_at": 1234567890 }
    ],
    "settlers": [
      { "id": 1, "name": "Erik", "health": 100, "morale": 65, "task": "gathering", "assigned_building_id": 3 }
    ],
    "military_units": [
      { "id": 1, "type": "militia", "status": "stationed", "health": 100 }
    ]
  },
  "armies": [
    { "id": 1, "status": "traveling", "x": 55, "y": 130, "destination_x": 65, "destination_y": 140, "arrives_at": 1234567890, "unit_count": 5 }
  ],
  "visible_objects": [
    { "type": "settlement", "x": 65, "y": 140, "owner": "Player2", "name": "Ironhold" },
    { "type": "army", "x": 60, "y": 135, "owner": "Player2" },
    { "type": "bandit_camp", "x": 45, "y": 110 }
  ],
  "notifications": [
    { "id": 1, "type": "building_complete", "message": "Farm construction complete", "read": false, "created_at": 1234567890 }
  ],
  "pending_events": [
    { "type": "building_complete", "entity_id": 2, "completes_at": 1234567890, "description": "House" },
    { "type": "training_complete", "entity_id": 1, "completes_at": 1234568000, "description": "Militia" }
  ]
}
```

If the player has no active settlement, `settlement` is `null` and the client shows the settlement placement UI.

## World

### Get Map Chunk
```
GET /api/world/chunk?x=0&y=0&w=50&h=50
Response: {
  "tiles": [
    { "x": 10, "y": 20, "type": "settlement", "owner": "Player2", "data": {...} }
  ]
}
```

Only returns modified tiles. The client computes biomes from the shared world seed for unmodified tiles.

### Get World Config
```
GET /api/world/config
Response: {
  "seed": "world-seed-123",
  "width": 500, "height": 500,
  "noise_scale": 100, "octaves": 6,
  "persistence": 0.5, "lacunarity": 2.0
}
```

Called once on client load. Client uses these parameters for map rendering.

## Settlement Actions

### Place Settlement (First Time / After Migration)
```
POST /api/settlement/place
Body: { "name": "Oakvale", "x": 50, "y": 120 }
Response: { "settlement": { "id": 1, ... } }
```

Server validates: tile is valid biome, not too close to other settlements, player has no active settlement.

### Build
```
POST /api/settlement/:id/build
Body: { "building_type": "farm", "x": 51, "y": 121 }
Response: { "building": { "id": 5, "status": "building", "completes_at": 1234567890 } }
```

Server validates: resources available, tile within territory, correct biome for building type.

### Assign Settler
```
POST /api/settlement/:id/assign
Body: { "settler_id": 3, "building_id": 5 }
Response: { "ok": true }
```

### Demolish Building
```
POST /api/settlement/:id/demolish
Body: { "building_id": 5 }
Response: { "resources_returned": { "wood": 5, "stone": 2 } }
```

## Military Actions

### Enroll Recruit
```
POST /api/settlement/:id/enroll
Body: { "settler_id": 4 }
Response: { "military_unit": { "id": 1, "type": "recruit" } }
```

### Train Unit
```
POST /api/settlement/:id/train
Body: { "military_unit_id": 1, "target_type": "militia" }
Response: { "completes_at": 1234567890 }
```

### Create Army
```
POST /api/army/create
Body: { "settlement_id": 1, "unit_ids": [1, 2, 3] }
Response: { "army": { "id": 1, "unit_count": 3 } }
```

### Move Army
```
POST /api/army/:id/move
Body: { "target_x": 65, "target_y": 140 }
Response: { "arrives_at": 1234567890, "travel_time_minutes": 20 }
```

### Attack
```
POST /api/army/:id/attack
Body: { "target_x": 65, "target_y": 140 }
Response: { "arrives_at": 1234567890 }
```

Same as move, but triggers combat on arrival.

### Recall Army
```
POST /api/army/:id/recall
Response: { "returns_at": 1234567890 }
```

## Chat

### Send Message
```
POST /api/chat
Body: { "message": "Hello world" }
Response: { "ok": true }
```

### Messages (included in game state poll, but also available separately)
```
GET /api/chat?since=1234567890
Response: { "messages": [...] }
```

## Error Responses

All errors follow a consistent format:
```json
{
  "error": "insufficient_resources",
  "message": "Not enough wood. Need 20, have 15."
}
```

Common error codes:
- `unauthorized` -- Not logged in
- `not_found` -- Entity doesn't exist
- `invalid_request` -- Bad parameters
- `insufficient_resources` -- Can't afford action
- `invalid_placement` -- Bad tile for building/settlement
- `no_active_settlement` -- Player needs to place settlement first
