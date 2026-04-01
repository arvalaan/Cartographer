# Tech Stack

## Overview

Cartographer uses a TypeScript-everywhere approach with a pnpm monorepo. The frontend is a Solid.js canvas-based application, the backend is a Hono REST server with SQLite persistence, and shared types/logic live in a common package.

## Stack Decisions

| Component | Technology | Version | Rationale |
|-----------|-----------|---------|-----------|
| **Language** | TypeScript | 5.x | Type safety across client, server, and shared code |
| **Frontend** | Solid.js | 1.x | Already in use, reactive, lightweight, fast |
| **Rendering** | HTML Canvas | - | Already implemented for map, performant for tile rendering |
| **Build Tool** | Vite | 5.x | Fast dev server, HMR, already in use |
| **Backend** | Hono | 4.x | Lightweight, TypeScript-native, supports WebSocket upgrade |
| **Runtime** | Node.js | 20+ | Stable, good ecosystem, compatible with Bun later |
| **Database** | SQLite | via better-sqlite3 | Zero infrastructure, single-file, synchronous API |
| **ORM** | Drizzle | 0.30+ | Type-safe, zero overhead, works with better-sqlite3 |
| **Auth** | bcrypt + cookies | - | Simple session auth, no JWT complexity |
| **Package Manager** | pnpm | 9.x | Workspaces support, fast, disk-efficient |
| **PRNG** | alea | 1.x | Seeded deterministic random for world generation |
| **Noise** | simplex-noise | 4.x | Procedural terrain generation, already in use |

## Why These Choices

### Hono over Express/Fastify
- TypeScript-first with excellent type inference
- Tiny bundle, fast startup
- Built-in WebSocket support for future upgrade from polling
- Middleware pattern similar to Express but more modern

### SQLite over PostgreSQL/MongoDB
- For 2-20 players, SQLite handles the load trivially
- Zero deployment complexity (no database server to manage)
- Single file backup -- copy the .db file
- Synchronous API in Node.js via better-sqlite3 (no async overhead for game ticks)
- Can migrate to PostgreSQL later if scaling requires it

### Drizzle over Prisma/TypeORM
- Zero runtime overhead (compiles to SQL, no query engine)
- Type-safe schema definitions that share with client
- Works natively with better-sqlite3
- Lightweight compared to Prisma's engine

### REST Polling over WebSockets (MVP)
- The game is tick-based with multi-minute timers
- Polling every 5 seconds is indistinguishable from real-time for this genre
- Simpler to implement, debug, and deploy
- WebSocket upgrade path is straightforward when needed

## Migration Path

When scaling beyond 20 players:
1. **SQLite -> PostgreSQL**: Drizzle supports both; schema stays the same
2. **Polling -> WebSockets**: Hono supports WS; API shape stays the same, transport changes
3. **Single server -> Multiple**: Separate game worlds on different server instances
4. **Node.js -> Bun**: Hono runs on both; potential performance improvement
