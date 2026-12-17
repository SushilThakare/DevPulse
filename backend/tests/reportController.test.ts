import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/server';
import { prisma } from '../src/config/database';
import { reportQueue } from '../src/queues/reportQueue';
import { GitHubService } from '../src/services/githubService';
import { closeRedis } from '../src/config/redis';

// @octokit/rest is ESM-only; the service is mocked anyway.
jest.mock('@octokit/rest', () => ({ Octokit: jest.fn() }));
jest.mock('../src/services/githubService');

// Mock the database so tests never touch the remote dev DB.
jest.mock('../src/config/database', () => ({
  prisma: {
    user: { findUnique: jest.fn() },
    weeklyReport: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
      update: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
    },
    activitySnapshot: { findFirst: jest.fn() },
    $transaction: jest.fn(),
  },
  pool: { end: jest.fn() },
  checkDatabaseConnection: jest.fn(),
}));

// Mock the queue so no Redis/BullMQ job is really created.
jest.mock('../src/queues/reportQueue', () => ({
  reportQueue: { add: jest.fn() },
  closeReportQueue: jest.fn(),
}));

const db = prisma as unknown as {
  user: { findUnique: jest.Mock };
  weeklyReport: Record<'findUnique' | 'upsert' | 'update' | 'findFirst' | 'findMany', jest.Mock>;
  activitySnapshot: { findFirst: jest.Mock };
  $transaction: jest.Mock;
};
const queue = reportQueue as unknown as { add: jest.Mock };
const MockedGitHubService = GitHubService as jest.MockedClass<typeof GitHubService>;

const token = jwt.sign({ id: 'user-1', username: 'test-user' }, process.env.JWT_SECRET as string);
const auth = { Authorization: `Bearer ${token}` };

const baseReport = {
  id: 'report-1',
  userId: 'user-1',
  weekNumber: 51,
  year: 2026,
  summary: 'Solid week',
  highlights: ['shipped a feature'],
  suggestions: ['write more tests'],
  score: 80,
  status: 'COMPLETED',
  jobId: '1',
  errorMessage: null,
  createdAt: new Date('2026-12-17T00:00:00Z'),
  updatedAt: new Date('2026-12-17T00:00:00Z'),
};

const snapshotRow = {
  id: 'snap-1',
  userId: 'user-1',
  weekNumber: 51,
  year: 2026,
  totalCommits: 12,
  totalPRs: 3,
  totalIssues: 2,
  totalStars: 5,
  topLanguage: 'TypeScript',
  streakDays: 4,
  activeRepos: [],
  snapshotDate: new Date('2026-12-17T00:00:00Z'),
};

const txMock = {
  activitySnapshot: {
    findFirst: jest.fn().mockResolvedValue(null),
    create: jest.fn().mockResolvedValue(snapshotRow),
    update: jest.fn(),
  },
};

beforeEach(() => {
  db.user.findUnique.mockResolvedValue({
    id: 'user-1',
    username: 'test-user',
    accessToken: 'fake-token',
  });
  db.$transaction.mockImplementation(async (cb: (tx: typeof txMock) => unknown) => cb(txMock));
  txMock.activitySnapshot.findFirst.mockResolvedValue(null);

  MockedGitHubService.mockImplementation(
    () =>
      ({
        getUserRepos: jest.fn().mockResolvedValue([
          { name: 'devpulse', stargazers_count: 5, language: 'TypeScript', pushed_at: '2026-12-16T00:00:00Z', html_url: 'https://github.com/x/devpulse' },
        ]),
        getRecentActivity: jest.fn().mockResolvedValue([
          { type: 'PushEvent', created_at: new Date().toISOString() },
        ]),
        getWeeklyCommitCount: jest.fn().mockResolvedValue(12),
      }) as unknown as GitHubService
  );
});

afterAll(async () => {
  await closeRedis();
});

describe('POST /api/reports/generate', () => {
  it('returns 400 for an invalid week', async () => {
    const res = await request(app)
      .post('/api/reports/generate')
      .set(auth)
      .send({ weekNumber: 99, year: 2026 });

    expect(res.status).toBe(400);
  });

  it('returns 409 when a report for that week is already being generated', async () => {
    db.weeklyReport.findUnique.mockResolvedValue({ ...baseReport, status: 'PROCESSING' });

    const res = await request(app)
      .post('/api/reports/generate')
      .set(auth)
      .send({ weekNumber: 51, year: 2026 });

    expect(res.status).toBe(409);
    expect(res.body.reportId).toBe('report-1');
    expect(queue.add).not.toHaveBeenCalled();
  });

  it('saves the snapshot, creates the report and queues a job', async () => {
    db.weeklyReport.findUnique.mockResolvedValue(null);
    db.weeklyReport.upsert.mockResolvedValue({ ...baseReport, status: 'PENDING', jobId: null });
    db.weeklyReport.update.mockResolvedValue({ ...baseReport, status: 'PENDING', jobId: 'job-1' });
    queue.add.mockResolvedValue({ id: 'job-1' });

    const res = await request(app)
      .post('/api/reports/generate')
      .set(auth)
      .send({ weekNumber: 51, year: 2026 });

    expect(res.status).toBe(202);
    expect(res.body).toMatchObject({ success: true, reportId: 'report-1', jobId: 'job-1', weekNumber: 51, year: 2026 });
    expect(res.body.snapshot).toMatchObject({ commits: 12, streakDays: 1 });
    expect(txMock.activitySnapshot.create).toHaveBeenCalled();
    expect(queue.add).toHaveBeenCalledWith('generateReport', { userId: 'user-1', weekNumber: 51, year: 2026 });
  });
});

describe('GET /api/reports/status/:reportId', () => {
  it('returns 404 for an unknown report', async () => {
    db.weeklyReport.findFirst.mockResolvedValue(null);

    const res = await request(app).get('/api/reports/status/nope').set(auth);

    expect(res.status).toBe(404);
  });

  it('returns the serialized report', async () => {
    db.weeklyReport.findFirst.mockResolvedValue(baseReport);

    const res = await request(app).get('/api/reports/status/report-1').set(auth);

    expect(res.status).toBe(200);
    expect(res.body.report).toMatchObject({
      id: 'report-1',
      status: 'COMPLETED',
      score: 80,
      highlights: ['shipped a feature'],
      createdAt: '2026-12-17T00:00:00.000Z',
    });
  });
});

describe('GET /api/reports', () => {
  it('returns 400 for an unknown status filter', async () => {
    const res = await request(app).get('/api/reports?status=NOPE').set(auth);
    expect(res.status).toBe(400);
  });

  it('lists reports with the status filter applied', async () => {
    db.weeklyReport.findMany.mockResolvedValue([baseReport]);

    const res = await request(app).get('/api/reports?status=completed&limit=5').set(auth);

    expect(res.status).toBe(200);
    expect(res.body.count).toBe(1);
    expect(db.weeklyReport.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'user-1', status: 'COMPLETED' }, take: 5 })
    );
  });
});

describe('GET /api/reports/snapshot/:weekNumber/:year', () => {
  it('returns 404 when no snapshot exists', async () => {
    db.activitySnapshot.findFirst.mockResolvedValue(null);

    const res = await request(app).get('/api/reports/snapshot/51/2026').set(auth);

    expect(res.status).toBe(404);
  });

  it('returns the snapshot for the week', async () => {
    db.activitySnapshot.findFirst.mockResolvedValue(snapshotRow);

    const res = await request(app).get('/api/reports/snapshot/51/2026').set(auth);

    expect(res.status).toBe(200);
    expect(res.body.snapshot).toMatchObject({ weekNumber: 51, year: 2026, commits: 12, topLanguage: 'TypeScript' });
  });
});
