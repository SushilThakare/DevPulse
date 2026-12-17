import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/server';
import { closeRedis } from '../src/config/redis';
import { closeReportQueue } from '../src/queues/reportQueue';
import {
  GitHubService,
  type GitHubEvent,
  type GitHubRepo,
} from '../src/services/githubService';

// @octokit/rest is ESM-only and Jest runs in CommonJS. The service is mocked
// below, but Jest still loads the real module to build the automock.
jest.mock('@octokit/rest', () => ({ Octokit: jest.fn() }));

// Replace the real GitHub client with an automock: no network calls in tests.
jest.mock('../src/services/githubService');

// Keep tests independent of the (remote) dev database. The controller only
// uses prisma.user.findUnique, so a tiny fake is enough.
const mockFindUnique = jest.fn();
jest.mock('../src/config/database', () => ({
  prisma: { user: { findUnique: (...args: unknown[]) => mockFindUnique(...args) } },
  pool: { end: jest.fn() },
  checkDatabaseConnection: jest.fn().mockResolvedValue(true),
}));

const MockedGitHubService = GitHubService as jest.MockedClass<typeof GitHubService>;

const makeRepo = (overrides: Partial<GitHubRepo>): GitHubRepo =>
  ({
    name: 'repo',
    stargazers_count: 0,
    language: 'TypeScript',
    pushed_at: '2026-12-16T00:00:00Z',
    html_url: 'https://github.com/test/repo',
    ...overrides,
  }) as unknown as GitHubRepo;

const pushEvent = {
  type: 'PushEvent',
  created_at: new Date().toISOString(),
} as unknown as GitHubEvent;

const token = jwt.sign(
  { id: 'user-1', username: 'test-user' },
  process.env.JWT_SECRET as string
);

beforeEach(() => {
  mockFindUnique.mockResolvedValue({
    id: 'user-1',
    username: 'test-user',
    accessToken: 'fake-token',
  });

  MockedGitHubService.mockImplementation(
    () =>
      ({
        getUserRepos: jest.fn().mockResolvedValue([
          makeRepo({ name: 'alpha', stargazers_count: 10, language: 'TypeScript' }),
          makeRepo({ name: 'beta', stargazers_count: 5, language: 'Python' }),
        ]),
        getRecentActivity: jest.fn().mockResolvedValue([
          pushEvent,
          { type: 'PullRequestEvent' },
          { type: 'IssuesEvent' },
        ]),
        getWeeklyCommitCount: jest.fn().mockResolvedValue(12),
      }) as unknown as GitHubService
  );
});

afterAll(async () => {
  await closeReportQueue();
  await closeRedis();
});

describe('GET /api/dashboard/stats', () => {
  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/dashboard/stats');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('returns 401 with an invalid token', async () => {
    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', 'Bearer definitely-not-a-jwt');

    expect(res.status).toBe(401);
  });

  it('returns aggregated stats for the logged-in user', async () => {
    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.stats).toMatchObject({
      commits: 12,
      totalPRs: 1,
      totalIssues: 1,
      totalStars: 15,
      streakDays: 1,
    });
  });
});

describe('GET /api/dashboard/repos', () => {
  it('returns top repos sorted by stars', async () => {
    const res = await request(app)
      .get('/api/dashboard/repos')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.repos[0]).toMatchObject({ name: 'alpha', stars: 10 });
    expect(res.body.repos[1]).toMatchObject({ name: 'beta', stars: 5 });
  });
});
