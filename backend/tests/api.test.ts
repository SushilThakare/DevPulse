import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/server';
import { prisma, checkDatabaseConnection } from '../src/config/database';
import { checkRedisConnection } from '../src/config/redis';

// @octokit/rest is ESM-only; the routes under test never call GitHub.
jest.mock('@octokit/rest', () => ({ Octokit: jest.fn() }));
jest.mock('../src/services/githubService');

// No real DB / Redis / queue connections in these tests.
jest.mock('../src/config/database', () => ({
  prisma: { user: { findUnique: jest.fn() } },
  pool: { end: jest.fn() },
  checkDatabaseConnection: jest.fn(),
}));
jest.mock('../src/config/redis', () => ({
  redis: {},
  checkRedisConnection: jest.fn(),
  createRedisConnection: jest.fn(),
  closeRedis: jest.fn(),
  isRedisReady: jest.fn(),
}));
jest.mock('../src/queues/reportQueue', () => ({
  reportQueue: { add: jest.fn() },
  closeReportQueue: jest.fn(),
}));

const db = prisma as unknown as { user: { findUnique: jest.Mock } };
const mockDbConnected = checkDatabaseConnection as jest.Mock;
const mockRedisConnected = checkRedisConnection as jest.Mock;

const token = jwt.sign({ id: 'user-1', username: 'test-user' }, process.env.JWT_SECRET as string);
const auth = { Authorization: `Bearer ${token}` };

const originalDatabaseUrl = process.env.DATABASE_URL;

beforeEach(() => {
  mockDbConnected.mockResolvedValue(true);
  mockRedisConnected.mockResolvedValue(true);
  // Keep the /health provider deterministic regardless of the local .env.
  process.env.DATABASE_URL = 'postgresql://devpulse:devpulse@postgres:5432/devpulse';
});

afterAll(() => {
  process.env.DATABASE_URL = originalDatabaseUrl;
});

describe('GET /health', () => {
  it('reports healthy when the database and cache respond', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 'healthy',
      database: 'connected',
      cache: 'connected',
      provider: 'PostgreSQL',
      branch: null,
    });
  });

  it('reports degraded with 503 when the database is down', async () => {
    mockDbConnected.mockResolvedValue(false);

    const res = await request(app).get('/health');

    expect(res.status).toBe(503);
    expect(res.body).toMatchObject({ status: 'degraded', database: 'disconnected', cache: 'connected' });
  });

  it('reports Neon when DATABASE_URL points at Neon', async () => {
    process.env.DATABASE_URL = 'postgresql://u:p@ep-floral-base.aws.neon.tech/devpulse';
    process.env.NEON_BRANCH = 'production';

    const res = await request(app).get('/health');

    expect(res.body.provider).toBe('Neon PostgreSQL');
    expect(res.body.branch).toBe('production');
    delete process.env.NEON_BRANCH;
  });
});

describe('GET /api/auth/me', () => {
  const profile = {
    id: 'user-1',
    username: 'test-user',
    displayName: 'Test User',
    email: null,
    avatarUrl: 'https://github.com/test-user.png',
    createdAt: new Date('2026-12-17T00:00:00Z'),
  };

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('returns 401 with an invalid token', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer nope');
    expect(res.status).toBe(401);
  });

  it('returns the public profile without the GitHub access token', async () => {
    db.user.findUnique.mockResolvedValue(profile);

    const res = await request(app).get('/api/auth/me').set(auth);

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ id: 'user-1', username: 'test-user', displayName: 'Test User' });
    expect(res.body.user.accessToken).toBeUndefined();
    expect(db.user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'user-1' } })
    );
  });

  it('returns 404 when the token belongs to a deleted user', async () => {
    db.user.findUnique.mockResolvedValue(null);

    const res = await request(app).get('/api/auth/me').set(auth);

    expect(res.status).toBe(404);
  });
});

describe('app hardening', () => {
  it('answers unknown routes with JSON 404', async () => {
    const res = await request(app).get('/api/nope');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ success: false, error: 'Not found' });
  });

  it('no longer exposes the debug /api/users routes', async () => {
    const res = await request(app).get('/api/users');
    expect(res.status).toBe(404);
  });

  it('allows the frontend origin and blocks unknown origins', async () => {
    const allowed = await request(app).get('/').set('Origin', 'http://localhost:3000');
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:3000');

    const blocked = await request(app).get('/').set('Origin', 'http://evil.example');
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  });
});
