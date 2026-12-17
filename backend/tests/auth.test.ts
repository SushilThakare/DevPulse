import request from 'supertest';
import app from '../src/server';
import { cleanupConnections } from './helpers/cleanup';

// @octokit/rest is ESM-only and Jest runs in CommonJS; the auth routes never
// touch GitHub, so a lightweight mock is enough to let the app import.
jest.mock('@octokit/rest', () => ({ Octokit: jest.fn() }));

afterAll(cleanupConnections);

describe('GET /api/auth/callback', () => {
  it('redirects to the login page when GitHub sends no code', async () => {
    const res = await request(app).get('/api/auth/callback');

    expect(res.status).toBe(302);
    expect(res.headers.location).toContain('/login?error=no_code');
  });

  it('redirects with access_denied when the user cancels on GitHub', async () => {
    const res = await request(app).get('/api/auth/callback?error=access_denied');

    expect(res.status).toBe(302);
    expect(res.headers.location).toContain('error=access_denied');
  });

  it('serves the /github/callback alias too', async () => {
    const res = await request(app).get('/api/auth/github/callback');

    expect(res.status).toBe(302);
    expect(res.headers.location).toContain('error=no_code');
  });
});
