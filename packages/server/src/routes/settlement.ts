import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { db, schema } from '../db/index';
import {
  STARTING_RESOURCES,
  BASE_STORAGE_CAPACITY,
  BASE_STARTING_SETTLERS,
  BUILD_COSTS,
  BUILD_TIMES,
  MIN_SETTLEMENT_DISTANCE,
} from '@cartographer/shared/constants';

const settlement = new Hono();

// POST /api/settlement/place
settlement.post('/place', (c) => {
  const playerId = c.get('playerId' as never) as number;

  // TODO: Validate tile biome, distance from other settlements, no active settlement
  // For now, placeholder implementation

  return c.json({ error: 'not_implemented', message: 'Settlement placement not yet implemented.' }, 501);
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
    .where(eq(schema.settlers.settlement_id, id))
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

  // TODO: Validate resources, tile, territory, create building event
  return c.json({ error: 'not_implemented', message: 'Building not yet implemented.' }, 501);
});

// POST /api/settlement/:id/assign
settlement.post('/:id/assign', (c) => {
  const playerId = c.get('playerId' as never) as number;

  // TODO: Validate settler and building ownership, assign settler
  return c.json({ error: 'not_implemented', message: 'Assignment not yet implemented.' }, 501);
});

// POST /api/settlement/:id/demolish
settlement.post('/:id/demolish', (c) => {
  const playerId = c.get('playerId' as never) as number;

  // TODO: Validate ownership, demolish building, return resources
  return c.json({ error: 'not_implemented', message: 'Demolition not yet implemented.' }, 501);
});

// POST /api/settlement/:id/enroll
settlement.post('/:id/enroll', (c) => {
  const playerId = c.get('playerId' as never) as number;

  // TODO: Convert idle settler to recruit
  return c.json({ error: 'not_implemented', message: 'Enrollment not yet implemented.' }, 501);
});

// POST /api/settlement/:id/train
settlement.post('/:id/train', (c) => {
  const playerId = c.get('playerId' as never) as number;

  // TODO: Queue training at barracks
  return c.json({ error: 'not_implemented', message: 'Training not yet implemented.' }, 501);
});

export default settlement;
