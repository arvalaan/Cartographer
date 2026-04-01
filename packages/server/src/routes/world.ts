import { Hono } from 'hono';
import { and, gte, lte } from 'drizzle-orm';
import { db, schema } from '../db/index';

const world = new Hono();

// GET /api/world/config
world.get('/config', (c) => {
  const config = db.select().from(schema.worldConfig).get();

  if (!config) {
    return c.json({ error: 'not_found', message: 'World not initialized.' }, 404);
  }

  return c.json(config);
});

// GET /api/world/chunk?x=0&y=0&w=50&h=50
world.get('/chunk', (c) => {
  const x = parseInt(c.req.query('x') || '0');
  const y = parseInt(c.req.query('y') || '0');
  const w = Math.min(parseInt(c.req.query('w') || '50'), 100);
  const h = Math.min(parseInt(c.req.query('h') || '50'), 100);

  const tiles = db
    .select()
    .from(schema.modifiedTiles)
    .where(
      and(
        gte(schema.modifiedTiles.x, x),
        lte(schema.modifiedTiles.x, x + w),
        gte(schema.modifiedTiles.y, y),
        lte(schema.modifiedTiles.y, y + h)
      )
    )
    .all();

  return c.json({ tiles });
});

export default world;
