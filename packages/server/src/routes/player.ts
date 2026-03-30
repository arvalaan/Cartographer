import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { db, schema } from '../db/index';

const player = new Hono();

// GET /api/player/me
player.get('/me', (c) => {
  const playerId = c.get('playerId' as never) as number;

  const playerData = db.select().from(schema.players).where(eq(schema.players.id, playerId)).get();
  if (!playerData) {
    return c.json({ error: 'not_found', message: 'Player not found.' }, 404);
  }

  return c.json({
    player: {
      id: playerData.id,
      username: playerData.username,
      progression_points: playerData.progression_points,
      total_settlements: playerData.total_settlements,
      total_battles_won: playerData.total_battles_won,
    },
  });
});

export default player;
