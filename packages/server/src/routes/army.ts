import { Hono } from 'hono';

const army = new Hono();

// POST /api/army/create
army.post('/create', (c) => {
  const playerId = c.get('playerId' as never) as number;

  // TODO: Create army from selected military units
  return c.json({ error: 'not_implemented', message: 'Army creation not yet implemented.' }, 501);
});

// POST /api/army/:id/move
army.post('/:id/move', (c) => {
  const playerId = c.get('playerId' as never) as number;

  // TODO: Set army destination, calculate travel time, create arrival event
  return c.json({ error: 'not_implemented', message: 'Army movement not yet implemented.' }, 501);
});

// POST /api/army/:id/attack
army.post('/:id/attack', (c) => {
  const playerId = c.get('playerId' as never) as number;

  // TODO: Same as move but triggers combat on arrival
  return c.json({ error: 'not_implemented', message: 'Attack not yet implemented.' }, 501);
});

// POST /api/army/:id/recall
army.post('/:id/recall', (c) => {
  const playerId = c.get('playerId' as never) as number;

  // TODO: Set army to return to origin settlement
  return c.json({ error: 'not_implemented', message: 'Recall not yet implemented.' }, 501);
});

export default army;
