import { Hono } from 'hono';
import { eq, and, ne, sql } from 'drizzle-orm';
import { db, schema } from '../db/index';
import {
  STARTING_RESOURCES,
  BASE_STORAGE_CAPACITY,
  BASE_STARTING_SETTLERS,
  MIN_SETTLEMENT_DISTANCE,
  RESOURCE_TICK_INTERVAL,
  FOOD_CONSUMPTION_INTERVAL,
  SETTLER_MIGRATION_INTERVAL,
} from '@cartographer/shared/constants';
import { createSeededNoise, computeElevation, selectBiome } from '@cartographer/shared/world';
import type { GenerateParams } from '@cartographer/shared/world';

const SETTLER_NAMES = [
  'Erik', 'Astrid', 'Bjorn', 'Freya', 'Gunnar', 'Helga', 'Ivar', 'Kara',
  'Leif', 'Sigrid', 'Torsten', 'Ulla', 'Viktor', 'Ylva', 'Arne', 'Brynhild',
  'Dag', 'Eira', 'Finn', 'Greta', 'Harald', 'Ingrid', 'Jorik', 'Liv',
  'Magnus', 'Nora', 'Olaf', 'Ragna', 'Sven', 'Thora', 'Ulf', 'Vera',
];

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateSettler(settlementId: number): typeof schema.settlers.$inferInsert {
  return {
    settlement_id: settlementId,
    name: SETTLER_NAMES[randomInt(0, SETTLER_NAMES.length - 1)],
    age: randomInt(18, 45),
    health: 100,
    morale: 50,
    skill_farming: randomInt(1, 3),
    skill_woodcutting: randomInt(1, 3),
    skill_mining: randomInt(1, 3),
    skill_building: randomInt(1, 3),
    skill_fighting: randomInt(1, 3),
    task: 'idle',
    created_at: Date.now(),
  };
}

function getBiomeAt(x: number, y: number): string {
  const config = db.select().from(schema.worldConfig).get();
  if (!config) return 'unknown';

  const noise2D = createSeededNoise(config.seed);
  const params: GenerateParams = {
    noiseScale: config.noise_scale,
    octaves: config.octaves,
    persistence: config.persistence,
    lacunarity: config.lacunarity,
    amplitude: 1,
    frequency: 1,
    mapHeight: config.height,
    mapWidth: config.width,
    offsetX: 0,
    offsetY: 0,
    seed: config.seed,
    options: { useFBM: true, useDomainWarping: false, warpIntensity: 0, warpScale: 1 },
  };

  const elevation = computeElevation(x, y, params, noise2D);
  return selectBiome(elevation).biome;
}

function scheduleRecurringEvents(settlementId: number, playerId: number) {
  const now = Date.now();

  // Resource production tick
  db.insert(schema.gameEvents).values({
    type: 'resource_tick',
    entity_id: String(settlementId),
    player_id: playerId,
    scheduled_at: now + RESOURCE_TICK_INTERVAL,
    payload: '{}',
    created_at: now,
  }).run();

  // Food consumption tick
  db.insert(schema.gameEvents).values({
    type: 'food_consumption',
    entity_id: String(settlementId),
    player_id: playerId,
    scheduled_at: now + FOOD_CONSUMPTION_INTERVAL,
    payload: '{}',
    created_at: now,
  }).run();

  // Settler migration check
  db.insert(schema.gameEvents).values({
    type: 'settler_migration',
    entity_id: String(settlementId),
    player_id: playerId,
    scheduled_at: now + SETTLER_MIGRATION_INTERVAL,
    payload: '{}',
    created_at: now,
  }).run();
}

const settlement = new Hono();

// POST /api/settlement/place
settlement.post('/place', async (c) => {
  const playerId = c.get('playerId' as never) as number;
  const { name, x, y } = await c.req.json<{ name: string; x: number; y: number }>();

  // Validate inputs
  if (!name || name.length < 1 || name.length > 30) {
    return c.json({ error: 'invalid_request', message: 'Settlement name must be 1-30 characters.' }, 400);
  }

  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0) {
    return c.json({ error: 'invalid_request', message: 'Invalid coordinates.' }, 400);
  }

  // Check world bounds
  const config = db.select().from(schema.worldConfig).get();
  if (!config || x >= config.width || y >= config.height) {
    return c.json({ error: 'invalid_placement', message: 'Coordinates out of world bounds.' }, 400);
  }

  // Check player doesn't already have an active settlement
  const existing = db.select().from(schema.settlements)
    .where(and(eq(schema.settlements.player_id, playerId), eq(schema.settlements.status, 'active')))
    .get();

  if (existing) {
    return c.json({ error: 'invalid_request', message: 'You already have an active settlement.' }, 400);
  }

  // Check biome is valid (grass or sand)
  const biome = getBiomeAt(x, y);
  if (biome !== 'grass' && biome !== 'sand') {
    return c.json({ error: 'invalid_placement', message: `Cannot settle on ${biome}. Must be grass or sand.` }, 400);
  }

  // Check distance from other settlements
  const allSettlements = db.select().from(schema.settlements)
    .where(eq(schema.settlements.status, 'active'))
    .all();

  for (const s of allSettlements) {
    const dist = Math.abs(s.x - x) + Math.abs(s.y - y);
    if (dist < MIN_SETTLEMENT_DISTANCE) {
      return c.json({
        error: 'invalid_placement',
        message: `Too close to settlement "${s.name}" (distance: ${dist}, minimum: ${MIN_SETTLEMENT_DISTANCE}).`,
      }, 400);
    }
  }

  // Create settlement
  const now = Date.now();
  const settlementRow = db.insert(schema.settlements).values({
    player_id: playerId,
    name,
    x,
    y,
    status: 'active',
    founded_at: now,
  }).returning().get();

  // Create town hall building
  db.insert(schema.buildings).values({
    settlement_id: settlementRow.id,
    type: 'town_hall',
    x,
    y,
    status: 'complete',
    health: 100,
    started_at: now,
    completes_at: now,
  }).run();

  // Create starting resources
  db.insert(schema.resources).values({
    settlement_id: settlementRow.id,
    ...STARTING_RESOURCES,
    storage_capacity: BASE_STORAGE_CAPACITY,
  }).run();

  // Create starting settlers
  const settlerCount = BASE_STARTING_SETTLERS;
  for (let i = 0; i < settlerCount; i++) {
    db.insert(schema.settlers).values(generateSettler(settlementRow.id)).run();
  }

  // Register tile as modified
  db.insert(schema.modifiedTiles).values({
    x,
    y,
    type: 'settlement',
    owner_id: playerId,
    data: JSON.stringify({ settlement_id: settlementRow.id }),
  }).run();

  // Schedule recurring game events
  scheduleRecurringEvents(settlementRow.id, playerId);

  // Update player stats
  db.update(schema.players)
    .set({ total_settlements: sql`total_settlements + 1` })
    .where(eq(schema.players.id, playerId))
    .run();

  return c.json({ settlement: settlementRow });
});

// GET /api/settlement/:id
settlement.get('/:id', (c) => {
  const id = parseInt(c.req.param('id'));
  const playerId = c.get('playerId' as never) as number;

  const settlementData = db
    .select()
    .from(schema.settlements)
    .where(eq(schema.settlements.id, id))
    .get();

  if (!settlementData || settlementData.player_id !== playerId) {
    return c.json({ error: 'not_found', message: 'Settlement not found.' }, 404);
  }

  const settlementResources = db
    .select()
    .from(schema.resources)
    .where(eq(schema.resources.settlement_id, id))
    .get();

  const settlementBuildings = db
    .select()
    .from(schema.buildings)
    .where(eq(schema.buildings.settlement_id, id))
    .all();

  const settlementSettlers = db
    .select()
    .from(schema.settlers)
    .where(and(eq(schema.settlers.settlement_id, id), sql`died_at IS NULL`))
    .all();

  const militaryUnits = db
    .select()
    .from(schema.militaryUnits)
    .where(eq(schema.militaryUnits.settlement_id, id))
    .all();

  return c.json({
    settlement: settlementData,
    resources: settlementResources,
    buildings: settlementBuildings,
    settlers: settlementSettlers,
    military_units: militaryUnits,
  });
});

// POST /api/settlement/:id/build
settlement.post('/:id/build', (c) => {
  const playerId = c.get('playerId' as never) as number;
  return c.json({ error: 'not_implemented', message: 'Building not yet implemented.' }, 501);
});

// POST /api/settlement/:id/assign
settlement.post('/:id/assign', (c) => {
  const playerId = c.get('playerId' as never) as number;
  return c.json({ error: 'not_implemented', message: 'Assignment not yet implemented.' }, 501);
});

// POST /api/settlement/:id/demolish
settlement.post('/:id/demolish', (c) => {
  const playerId = c.get('playerId' as never) as number;
  return c.json({ error: 'not_implemented', message: 'Demolition not yet implemented.' }, 501);
});

// POST /api/settlement/:id/enroll
settlement.post('/:id/enroll', (c) => {
  const playerId = c.get('playerId' as never) as number;
  return c.json({ error: 'not_implemented', message: 'Enrollment not yet implemented.' }, 501);
});

// POST /api/settlement/:id/train
settlement.post('/:id/train', (c) => {
  const playerId = c.get('playerId' as never) as number;
  return c.json({ error: 'not_implemented', message: 'Training not yet implemented.' }, 501);
});

export default settlement;
