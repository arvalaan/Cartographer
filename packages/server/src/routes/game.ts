import { Hono } from 'hono';
import { eq, and, sql, desc } from 'drizzle-orm';
import { db, schema } from '../db/index';

const game = new Hono();

// GET /api/game/state -- Main polling endpoint
game.get('/state', (c) => {
  const playerId = c.get('playerId' as never) as number;

  // Get player
  const player = db.select().from(schema.players).where(eq(schema.players.id, playerId)).get();
  if (!player) {
    return c.json({ error: 'not_found', message: 'Player not found.' }, 404);
  }

  // Get active settlement
  const settlementData = db
    .select()
    .from(schema.settlements)
    .where(and(eq(schema.settlements.player_id, playerId), eq(schema.settlements.status, 'active')))
    .get();

  if (!settlementData) {
    return c.json({
      player: {
        id: player.id,
        username: player.username,
        progression_points: player.progression_points,
      },
      settlement: null,
      resources: null,
      buildings: [],
      settlers: [],
      military_units: [],
      armies: [],
      visible_objects: [],
      notifications: [],
      pending_events: [],
    });
  }

  // Get all settlement data
  const resourceData = db
    .select()
    .from(schema.resources)
    .where(eq(schema.resources.settlement_id, settlementData.id))
    .get();

  const buildingData = db
    .select()
    .from(schema.buildings)
    .where(and(
      eq(schema.buildings.settlement_id, settlementData.id),
      sql`status != 'destroyed'`
    ))
    .all();

  const settlerData = db
    .select()
    .from(schema.settlers)
    .where(and(eq(schema.settlers.settlement_id, settlementData.id), sql`died_at IS NULL`))
    .all();

  const militaryData = db
    .select()
    .from(schema.militaryUnits)
    .where(eq(schema.militaryUnits.settlement_id, settlementData.id))
    .all();

  // Get player's armies
  const armyData = db
    .select()
    .from(schema.armies)
    .where(eq(schema.armies.player_id, playerId))
    .all();

  // Get visible objects (other settlements and bandit camps within vision range)
  const visionRadius = 8; // base + watchtower bonus later
  const visibleSettlements = db
    .select()
    .from(schema.settlements)
    .where(and(
      eq(schema.settlements.status, 'active'),
      sql`player_id != ${playerId}`,
      sql`ABS(x - ${settlementData.x}) + ABS(y - ${settlementData.y}) <= ${visionRadius}`
    ))
    .all();

  const visibleBandits = db
    .select()
    .from(schema.banditCamps)
    .where(and(
      sql`destroyed_at IS NULL`,
      sql`ABS(x - ${settlementData.x}) + ABS(y - ${settlementData.y}) <= ${visionRadius}`
    ))
    .all();

  const visibleObjects = [
    ...visibleSettlements.map((s) => {
      const owner = db.select().from(schema.players).where(eq(schema.players.id, s.player_id)).get();
      return { type: 'settlement' as const, x: s.x, y: s.y, owner: owner?.username, name: s.name };
    }),
    ...visibleBandits.map((b) => ({
      type: 'bandit_camp' as const, x: b.x, y: b.y,
    })),
  ];

  // Get pending events (building, training queues with completion times)
  const pendingEvents = db
    .select()
    .from(schema.gameEvents)
    .where(and(
      eq(schema.gameEvents.player_id, playerId),
      eq(schema.gameEvents.processed, false),
      sql`type IN ('building_complete', 'training_complete', 'production_complete')`
    ))
    .all()
    .map((e) => ({
      type: e.type,
      entity_id: e.entity_id,
      completes_at: e.scheduled_at,
      description: e.type.replace('_', ' '),
    }));

  // Get unread notifications
  const notificationData = db
    .select()
    .from(schema.notifications)
    .where(and(eq(schema.notifications.player_id, playerId), eq(schema.notifications.read, false)))
    .orderBy(desc(schema.notifications.created_at))
    .limit(20)
    .all();

  return c.json({
    player: {
      id: player.id,
      username: player.username,
      progression_points: player.progression_points,
    },
    settlement: settlementData,
    resources: resourceData,
    buildings: buildingData,
    settlers: settlerData,
    military_units: militaryData,
    armies: armyData,
    visible_objects: visibleObjects,
    notifications: notificationData,
    pending_events: pendingEvents,
  });
});

export default game;
