# Project Structure

## Overview

Cartographer uses a **pnpm workspaces monorepo** with three packages: `shared` (types and world generation), `client` (Solid.js frontend), and `server` (Hono API + game simulation). This structure enables TypeScript type sharing across the stack and co-located development.

## Directory Layout

```
Cartographer/
├── package.json                    # Workspace root
├── pnpm-workspace.yaml             # Workspace package definitions
├── tsconfig.base.json              # Shared TypeScript config
├── docs/                           # Game design documents
│   ├── INDEX.md
│   ├── mvp/
│   ├── future/
│   └── architecture/
│
└── packages/
    ├── shared/                     # @cartographer/shared
    │   ├── package.json
    │   ├── tsconfig.json
    │   └── src/
    │       ├── index.ts            # Re-exports everything
    │       ├── types/
    │       │   ├── index.ts        # All type exports
    │       │   ├── player.ts       # Player, Session types
    │       │   ├── settlement.ts   # Settlement, Building, Resource types
    │       │   ├── settler.ts      # Settler types
    │       │   ├── military.ts     # MilitaryUnit, Army types
    │       │   ├── combat.ts       # Battle, BanditCamp types
    │       │   ├── world.ts        # Tile, Biome, WorldConfig types
    │       │   └── events.ts       # GameEvent types
    │       ├── world/
    │       │   ├── generate.ts     # Noise generation (moved from src/utils/)
    │       │   └── biomes.ts       # Biome definitions (moved from src/utils/)
    │       └── constants.ts        # Game balance numbers
    │
    ├── client/                     # @cartographer/client
    │   ├── package.json
    │   ├── tsconfig.json
    │   ├── vite.config.ts
    │   ├── index.html
    │   └── src/
    │       ├── index.tsx           # Entry point
    │       ├── index.css           # Global styles
    │       ├── App.tsx             # Root component
    │       ├── App.module.css
    │       ├── assets/
    │       ├── components/         # UI components
    │       │   ├── MapCanvas.tsx   # Canvas map rendering
    │       │   └── ui/
    │       │       ├── ResourceBar.tsx
    │       │       ├── BuildMenu.tsx
    │       │       ├── SettlerList.tsx
    │       │       ├── ArmyPanel.tsx
    │       │       └── LoginForm.tsx
    │       ├── api/
    │       │   ├── client.ts       # Fetch wrapper with auth
    │       │   └── endpoints.ts    # Typed API functions
    │       └── stores/
    │           ├── gameState.ts    # Solid.js store for game data
    │           └── auth.ts         # Auth state
    │
    └── server/                     # @cartographer/server
        ├── package.json
        ├── tsconfig.json
        └── src/
            ├── index.ts            # Entry: start Hono + tick loop
            ├── db/
            │   ├── schema.ts       # Drizzle schema definitions
            │   ├── index.ts        # DB connection setup
            │   └── migrations/     # SQL migration files
            ├── routes/
            │   ├── auth.ts         # Register, login, logout
            │   ├── player.ts       # Player state
            │   ├── world.ts        # Map data
            │   ├── settlement.ts   # Building, resources, settlers
            │   └── army.ts         # Military, movement, attack
            ├── simulation/
            │   ├── tick.ts         # Event queue processor
            │   └── events/
            │       ├── index.ts    # Event type dispatcher
            │       ├── building.ts # Building completion
            │       ├── resources.ts # Resource ticks
            │       ├── production.ts # Crafting completion
            │       ├── training.ts  # Military training
            │       ├── travel.ts    # Army movement
            │       ├── combat.ts    # Battle resolution
            │       └── bandit.ts    # Bandit spawning/raids
            └── services/
                ├── player.ts       # Player business logic
                ├── settlement.ts   # Settlement operations
                └── world.ts        # World generation, tile queries
```

## Package Dependencies

### @cartographer/shared
- `simplex-noise` -- Noise generation
- `alea` -- Seeded PRNG

No framework dependencies. Pure TypeScript.

### @cartographer/client
- `@cartographer/shared` (workspace dependency)
- `solid-js` -- UI framework
- `vite` + `vite-plugin-solid` -- Build tooling

### @cartographer/server
- `@cartographer/shared` (workspace dependency)
- `hono` -- HTTP framework
- `better-sqlite3` -- SQLite driver
- `drizzle-orm` -- ORM
- `drizzle-kit` -- Schema migrations
- `bcrypt` -- Password hashing
- `tsx` -- Dev runner (TypeScript execution)

## Scripts

### Root
- `pnpm dev` -- Starts both client and server in parallel
- `pnpm build` -- Builds all packages

### Client
- `pnpm --filter client dev` -- Vite dev server (port 3000)
- `pnpm --filter client build` -- Production build

### Server
- `pnpm --filter server dev` -- Server with hot reload (port 3001)
- `pnpm --filter server db:generate` -- Generate Drizzle migrations
- `pnpm --filter server db:migrate` -- Run migrations

## Workspace Configuration

### pnpm-workspace.yaml
```yaml
packages:
  - 'packages/*'
```

### Root package.json
```json
{
  "name": "cartographer",
  "private": true,
  "scripts": {
    "dev": "pnpm --parallel --filter client --filter server dev",
    "build": "pnpm --filter shared build && pnpm --parallel --filter client --filter server build"
  }
}
```

## TypeScript Configuration

### tsconfig.base.json (root)
Shared compiler options extended by all packages:
- `strict: true`
- `target: "ES2022"`
- `module: "ESNext"`
- `moduleResolution: "bundler"`

### Package tsconfig.json
Each package extends the base and adds its own paths:
- `shared`: Compiles to `dist/` for consumption by other packages
- `client`: Adds Solid.js JSX settings
- `server`: Adds Node.js types

## Key Design Decisions

1. **Shared world generation**: `generate.ts` and `biomes.ts` live in `shared/` so both client and server produce identical results from the same seed
2. **Types as source of truth**: All game entity types are defined in `shared/types/` and imported by both client and server
3. **Constants in shared**: Game balance numbers (build times, resource costs, combat formulas) live in `shared/constants.ts` so the client can show accurate timers and costs
4. **No build step for development**: `tsx` runs TypeScript server directly in dev mode
