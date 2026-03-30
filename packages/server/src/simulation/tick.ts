import { lte, eq, and } from 'drizzle-orm';
import { db, schema } from '../db/index';
import type { GameEventType } from '@cartographer/shared';

type EventHandler = (event: {
  id: number;
  type: string;
  entity_id: string;
  player_id: number | null;
  payload: string;
}) => void;

const eventHandlers: Partial<Record<GameEventType, EventHandler>> = {};

/**
 * Register an event handler for a specific event type.
 */
export function registerEventHandler(type: GameEventType, handler: EventHandler) {
  eventHandlers[type] = handler;
}

/**
 * Process all due game events.
 * Called on a regular interval (every 3 seconds).
 */
export function processTick() {
  const now = Date.now();

  const dueEvents = db
    .select()
    .from(schema.gameEvents)
    .where(and(lte(schema.gameEvents.scheduled_at, now), eq(schema.gameEvents.processed, false)))
    .orderBy(schema.gameEvents.scheduled_at, schema.gameEvents.id)
    .all();

  for (const event of dueEvents) {
    const handler = eventHandlers[event.type as GameEventType];

    if (handler) {
      try {
        handler(event);
      } catch (error) {
        console.error(`Error processing event ${event.id} (${event.type}):`, error);
      }
    } else {
      console.warn(`No handler registered for event type: ${event.type}`);
    }

    // Mark as processed
    db.update(schema.gameEvents)
      .set({ processed: true, processed_at: now })
      .where(eq(schema.gameEvents.id, event.id))
      .run();
  }

  if (dueEvents.length > 0) {
    console.log(`Processed ${dueEvents.length} events`);
  }
}

/**
 * Schedule a new game event.
 */
export function scheduleEvent(
  type: GameEventType,
  entityId: string,
  scheduledAt: number,
  payload: Record<string, unknown> = {},
  playerId?: number
) {
  db.insert(schema.gameEvents)
    .values({
      type,
      entity_id: entityId,
      player_id: playerId ?? null,
      scheduled_at: scheduledAt,
      payload: JSON.stringify(payload),
      created_at: Date.now(),
    })
    .run();
}

// === Event handler stubs ===
// These will be filled in as game systems are implemented

registerEventHandler('building_complete', (event) => {
  // TODO: Mark building as complete, free the builder settler
  console.log(`Building complete: ${event.entity_id}`);
});

registerEventHandler('resource_tick', (event) => {
  // TODO: Calculate production from active buildings, add to stockpile, reschedule
  console.log(`Resource tick for settlement: ${event.entity_id}`);
});

registerEventHandler('food_consumption', (event) => {
  // TODO: Deduct food based on population, check starvation, reschedule
  console.log(`Food consumption for settlement: ${event.entity_id}`);
});

registerEventHandler('production_complete', (event) => {
  // TODO: Add crafted output to stockpile, start next batch if inputs available
  console.log(`Production complete: ${event.entity_id}`);
});

registerEventHandler('training_complete', (event) => {
  // TODO: Upgrade unit type, start next in queue
  console.log(`Training complete: ${event.entity_id}`);
});

registerEventHandler('army_arrives', (event) => {
  // TODO: Check destination, trigger combat if enemy present
  console.log(`Army arrived: ${event.entity_id}`);
});

registerEventHandler('army_returns', (event) => {
  // TODO: Merge units back to garrison, add loot
  console.log(`Army returned: ${event.entity_id}`);
});

registerEventHandler('combat_resolve', (event) => {
  // TODO: Calculate combat result, apply casualties, handle loot/destruction
  console.log(`Combat resolving: ${event.entity_id}`);
});

registerEventHandler('siege_tick', (event) => {
  // TODO: Drain food, check for retreat/collapse
  console.log(`Siege tick: ${event.entity_id}`);
});

registerEventHandler('bandit_spawn', (event) => {
  // TODO: Spawn bandit camp at random unclaimed location
  console.log(`Bandit spawn event`);
});

registerEventHandler('bandit_raid', (event) => {
  // TODO: Roll for raid chance, send bandits to nearest settlement
  console.log(`Bandit raid check: ${event.entity_id}`);
});

registerEventHandler('bandit_growth', (event) => {
  // TODO: Add bandit to camp
  console.log(`Bandit growth: ${event.entity_id}`);
});

registerEventHandler('settler_migration', (event) => {
  // TODO: Check morale, roll for new settler, reschedule
  console.log(`Settler migration check: ${event.entity_id}`);
});
