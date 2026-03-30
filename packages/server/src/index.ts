import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { eq, and, gt } from 'drizzle-orm';
import { db, schema, initializeDatabase } from './db/index';
import { processTick } from './simulation/tick';
import authRoutes from './routes/auth';
import playerRoutes from './routes/player';
import worldRoutes from './routes/world';
import settlementRoutes from './routes/settlement';
import armyRoutes from './routes/army';
import gameRoutes from './routes/game';

const app = new Hono();

// === Auth Middleware ===
app.use('/api/*', async (c, next) => {
  // Skip auth for register and login
  const path = c.req.path;
  if (path === '/api/auth/register' || path === '/api/auth/login' || path === '/api/health' || path === '/api/world/config') {
    return next();
  }

  const cookie = c.req.header('Cookie');
  const token = cookie
    ?.split(';')
    .find((c) => c.trim().startsWith('session='))
    ?.split('=')[1];

  if (!token) {
    return c.json({ error: 'unauthorized', message: 'Not logged in.' }, 401);
  }

  const session = db
    .select()
    .from(schema.sessions)
    .where(and(eq(schema.sessions.token, token), gt(schema.sessions.expires_at, Date.now())))
    .get();

  if (!session) {
    return c.json({ error: 'unauthorized', message: 'Session expired.' }, 401);
  }

  c.set('playerId' as never, session.player_id as never);
  return next();
});

// === Routes ===
app.route('/api/auth', authRoutes);
app.route('/api/player', playerRoutes);
app.route('/api/world', worldRoutes);
app.route('/api/settlement', settlementRoutes);
app.route('/api/army', armyRoutes);
app.route('/api/game', gameRoutes);

// === Health Check ===
app.get('/api/health', (c) => c.json({ status: 'ok', timestamp: Date.now() }));

// === Initialize World ===
function initializeWorld() {
  const existing = db.select().from(schema.worldConfig).get();
  if (!existing) {
    console.log('Initializing new world...');
    db.insert(schema.worldConfig)
      .values({
        id: 1,
        seed: `world-${Date.now()}`,
        width: 500,
        height: 500,
        noise_scale: 50,
        octaves: 4,
        persistence: 0.5,
        lacunarity: 1.8,
      })
      .run();
    console.log('World initialized.');
  } else {
    console.log(`World loaded: seed="${existing.seed}", ${existing.width}x${existing.height}`);
  }
}

// === Start Server ===
const TICK_INTERVAL = 3000; // 3 seconds
const PORT = 5001;

initializeDatabase();
initializeWorld();

// Start the game tick loop
const tickInterval = setInterval(() => {
  try {
    processTick();
  } catch (error) {
    console.error('Tick error:', error);
  }
}, TICK_INTERVAL);

serve({ fetch: app.fetch, hostname: '0.0.0.0', port: PORT }, (info) => {
  console.log(`Cartographer server running on http://localhost:${info.port}`);
  console.log(`Tick interval: ${TICK_INTERVAL}ms`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down...');
  clearInterval(tickInterval);
  process.exit(0);
});
