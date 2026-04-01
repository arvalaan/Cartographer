import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { db, schema } from '../db/index';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

const auth = new Hono();

// POST /api/auth/register
auth.post('/register', async (c) => {
  const { username, password } = await c.req.json<{ username: string; password: string }>();

  if (!username || !password || username.length < 3 || password.length < 6) {
    return c.json({ error: 'invalid_request', message: 'Username must be 3+ chars, password 6+ chars.' }, 400);
  }

  const existing = db.select().from(schema.players).where(eq(schema.players.username, username)).get();
  if (existing) {
    return c.json({ error: 'username_taken', message: 'Username already exists.' }, 409);
  }

  const password_hash = await bcrypt.hash(password, 10);
  const now = Date.now();

  const player = db
    .insert(schema.players)
    .values({ username, password_hash, created_at: now })
    .returning()
    .get();

  const token = crypto.randomBytes(32).toString('hex');
  const expires_at = now + 7 * 24 * 60 * 60 * 1000; // 7 days

  db.insert(schema.sessions).values({ player_id: player.id, token, expires_at }).run();

  c.header('Set-Cookie', `session=${token}; HttpOnly; Path=/; Max-Age=${7 * 24 * 60 * 60}`);

  return c.json({ player: { id: player.id, username: player.username } });
});

// POST /api/auth/login
auth.post('/login', async (c) => {
  const { username, password } = await c.req.json<{ username: string; password: string }>();

  const player = db.select().from(schema.players).where(eq(schema.players.username, username)).get();
  if (!player) {
    return c.json({ error: 'unauthorized', message: 'Invalid credentials.' }, 401);
  }

  const valid = await bcrypt.compare(password, player.password_hash);
  if (!valid) {
    return c.json({ error: 'unauthorized', message: 'Invalid credentials.' }, 401);
  }

  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  const expires_at = now + 7 * 24 * 60 * 60 * 1000;

  db.insert(schema.sessions).values({ player_id: player.id, token, expires_at }).run();

  c.header('Set-Cookie', `session=${token}; HttpOnly; Path=/; Max-Age=${7 * 24 * 60 * 60}`);

  return c.json({
    player: {
      id: player.id,
      username: player.username,
      progression_points: player.progression_points,
    },
  });
});

// POST /api/auth/logout
auth.post('/logout', (c) => {
  const cookie = c.req.header('Cookie');
  const token = cookie
    ?.split(';')
    .find((c) => c.trim().startsWith('session='))
    ?.split('=')[1];

  if (token) {
    db.delete(schema.sessions).where(eq(schema.sessions.token, token)).run();
  }

  c.header('Set-Cookie', 'session=; HttpOnly; Path=/; Max-Age=0');
  return c.json({ ok: true });
});

export default auth;
