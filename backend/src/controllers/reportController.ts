import { Response } from 'express';
import { ReportStatus, type WeeklyReport } from '@prisma/client';
import { prisma } from '../config/database';
import { GitHubService } from '../services/githubService';
import { computeUserStats, type UserStats } from '../services/statsService';
import { saveWeeklySnapshot, findWeeklySnapshot, type WeekKey } from '../services/snapshotService';
import { reportQueue } from '../queues/reportQueue';
import { getIsoWeek } from '../utils/week';
import type { AuthRequest } from '../middleware/auth';

/** If Redis is unreachable, don't leave the HTTP request hanging forever. */
const ENQUEUE_TIMEOUT_MS = 5_000;

const REPORT_STATUSES: ReportStatus[] = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'];

const PLACEHOLDER_CONTENT = {
  summary: '',
  highlights: [],
  suggestions: [],
  score: 0,
} as const;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function sendError(res: Response, err: unknown): void {
  const status = (err as { status?: number }).status;
  if (status === 401) {
    res
      .status(502)
      .json({ success: false, error: 'GitHub rejected the access token (invalid or expired)' });
    return;
  }
  res
    .status(500)
    .json({ success: false, error: (err as Error).message || 'Internal server error' });
}

/** undefined = not supplied, null = supplied but not a valid integer. */
function parseOptionalInt(value: unknown): number | null | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const n = typeof value === 'number' ? value : Number(String(value));
  return Number.isInteger(n) ? n : null;
}

/**
 * Week comes from the JSON body or the query string.
 * Both `weekNumber` and `year` must be supplied together; otherwise it's the current ISO week.
 */
function resolveWeek(req: AuthRequest): WeekKey | { error: string } {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const query = req.query as Record<string, unknown>;

  const weekNumber = parseOptionalInt(body.weekNumber ?? query.weekNumber);
  const year = parseOptionalInt(body.year ?? query.year);

  if (weekNumber === null || year === null) {
    return { error: 'weekNumber and year must be integers' };
  }
  if ((weekNumber === undefined) !== (year === undefined)) {
    return { error: 'Provide both weekNumber and year, or neither (defaults to the current week)' };
  }
  if (weekNumber === undefined || year === undefined) {
    return getIsoWeek();
  }
  if (weekNumber < 1 || weekNumber > 53) {
    return { error: 'weekNumber must be between 1 and 53' };
  }
  if (year < 2000 || year > 2100) {
    return { error: 'year must be between 2000 and 2100' };
  }

  return { weekNumber, year };
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function toDateString(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

/** Shapes a Prisma row into the JSON the frontend consumes. */
function serializeReport(report: WeeklyReport) {
  return {
    id: report.id,
    weekNumber: report.weekNumber,
    year: report.year,
    summary: report.summary,
    highlights: asStringArray(report.highlights),
    suggestions: asStringArray(report.suggestions),
    score: report.score,
    status: report.status,
    jobId: report.jobId,
    errorMessage: report.errorMessage,
    createdAt: toDateString(report.createdAt),
    updatedAt: toDateString(report.updatedAt),
  };
}

function serializeStats(stats: UserStats) {
  return {
    commits: stats.commits,
    totalPRs: stats.totalPRs,
    totalIssues: stats.totalIssues,
    totalStars: stats.totalStars,
    streakDays: stats.streakDays,
    topLanguage: stats.topLanguage,
    activeRepos: stats.activeRepos,
  };
}

interface ReportUser {
  id: string;
  username: string;
  accessToken: string;
}

type GenerateResult =
  | { conflict: true; report: WeeklyReport }
  | { conflict: false; report: WeeklyReport; jobId: string | null; stats: UserStats };

/**
 * Full pipeline for one week:
 *   fetch GitHub stats → save snapshot → upsert report row → enqueue BullMQ job.
 */
async function generateForUser(
  user: ReportUser,
  week: WeekKey,
  force: boolean
): Promise<GenerateResult> {
  const existing = await prisma.weeklyReport.findUnique({
    where: { userId_weekNumber_year: { userId: user.id, ...week } },
  });

  if (existing && (existing.status === 'PENDING' || existing.status === 'PROCESSING') && !force) {
    return { conflict: true, report: existing };
  }

  const github = new GitHubService(user.accessToken, user.username);
  const stats = await computeUserStats(github);
  await saveWeeklySnapshot(user.id, week, stats);

  // The row must exist before the worker runs, so the worker can always `update` it.
  const report = await prisma.weeklyReport.upsert({
    where: { userId_weekNumber_year: { userId: user.id, ...week } },
    update: {
      ...PLACEHOLDER_CONTENT,
      status: 'PENDING',
      jobId: null,
      errorMessage: null,
    },
    create: {
      userId: user.id,
      ...week,
      ...PLACEHOLDER_CONTENT,
      status: 'PENDING',
    },
  });

  try {
    const job = await withTimeout(
      reportQueue.add('generateReport', { userId: user.id, ...week }),
      ENQUEUE_TIMEOUT_MS,
      'Report queue is not responding (is Redis running?)'
    );

    const jobId = job.id ? String(job.id) : null;
    const updated = await prisma.weeklyReport.update({
      where: { id: report.id },
      data: { jobId },
    });

    return { conflict: false, report: updated, jobId, stats };
  } catch (err) {
    // Don't leave a PENDING report that will never be processed.
    await prisma.weeklyReport
      .updateMany({
        where: { id: report.id },
        data: {
          status: 'FAILED',
          errorMessage: `Could not queue report job: ${(err as Error).message}`,
        },
      })
      .catch(() => undefined);
    throw err;
  }
}

async function loadUser(req: AuthRequest): Promise<ReportUser | null> {
  if (!req.user) return null;
  return prisma.user.findUnique({
    where: { id: req.user.id },
    select: { id: true, username: true, accessToken: true },
  });
}

async function handleGenerate(req: AuthRequest, res: Response): Promise<void> {
  try {
    // Validate input before touching the database.
    const week = resolveWeek(req);
    if ('error' in week) {
      res.status(400).json({ success: false, error: week.error });
      return;
    }

    const user = await loadUser(req);
    if (!user) {
      res.status(404).json({ success: false, error: 'User not found — please log in again' });
      return;
    }

    const force = String(req.query.force ?? '').toLowerCase() === 'true';
    const result = await generateForUser(user, week, force);

    if (result.conflict) {
      res.status(409).json({
        success: false,
        error: 'A report for this week is already being generated',
        reportId: result.report.id,
        status: result.report.status,
      });
      return;
    }

    res.status(202).json({
      success: true,
      reportId: result.report.id,
      jobId: result.jobId,
      status: result.report.status,
      weekNumber: week.weekNumber,
      year: week.year,
      snapshot: serializeStats(result.stats),
    });
  } catch (err) {
    sendError(res, err);
  }
}

// ---------------------------------------------------------------------------
// POST /api/reports/generate
// ---------------------------------------------------------------------------
export const generateReport = handleGenerate;

// ---------------------------------------------------------------------------
// GET /api/reports/current-week
// Same pipeline as POST /generate, exposed as a GET so the dashboard can use it.
// ---------------------------------------------------------------------------
export const generateCurrentWeekReport = handleGenerate;

// ---------------------------------------------------------------------------
// GET /api/reports/status/:reportId
// ---------------------------------------------------------------------------
export const getReportStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Unauthenticated' });
      return;
    }

    const rawReportId = req.params.reportId;
    const reportId = Array.isArray(rawReportId) ? rawReportId[0] : rawReportId;
    if (!reportId) {
      res.status(400).json({ success: false, error: 'reportId is required' });
      return;
    }

    const report = await prisma.weeklyReport.findFirst({
      where: { id: reportId, userId: req.user.id },
    });

    if (!report) {
      res.status(404).json({ success: false, error: 'Report not found' });
      return;
    }

    res.json({ success: true, report: serializeReport(report) });
  } catch (err) {
    sendError(res, err);
  }
};

// ---------------------------------------------------------------------------
// GET /api/reports            (?status=COMPLETED&limit=20)
// ---------------------------------------------------------------------------
export const listReports = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Unauthenticated' });
      return;
    }

    const rawStatus = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : undefined;
    if (rawStatus && !REPORT_STATUSES.includes(rawStatus as ReportStatus)) {
      res.status(400).json({
        success: false,
        error: `status must be one of: ${REPORT_STATUSES.join(', ')}`,
      });
      return;
    }

    const rawLimit = Number(req.query.limit ?? 20);
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 50) : 20;

    const reports = await prisma.weeklyReport.findMany({
      where: {
        userId: req.user.id,
        ...(rawStatus ? { status: rawStatus as ReportStatus } : {}),
      },
      orderBy: [{ year: 'desc' }, { weekNumber: 'desc' }, { createdAt: 'desc' }],
      take: limit,
    });

    res.json({ success: true, count: reports.length, reports: reports.map(serializeReport) });
  } catch (err) {
    sendError(res, err);
  }
};

// ---------------------------------------------------------------------------
// GET /api/reports/snapshot/:weekNumber/:year   (handy for debugging / charts)
// ---------------------------------------------------------------------------
export const getSnapshot = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Unauthenticated' });
      return;
    }

    const weekNumber = parseOptionalInt(req.params.weekNumber);
    const year = parseOptionalInt(req.params.year);
    if (!weekNumber || !year) {
      res.status(400).json({ success: false, error: 'weekNumber and year must be integers' });
      return;
    }

    const snapshot = await findWeeklySnapshot(req.user.id, { weekNumber, year });

    if (!snapshot) {
      res.status(404).json({ success: false, error: 'No snapshot for that week' });
      return;
    }

    res.json({
      success: true,
      snapshot: {
        weekNumber: snapshot.weekNumber,
        year: snapshot.year,
        commits: snapshot.totalCommits,
        totalPRs: snapshot.totalPRs,
        totalIssues: snapshot.totalIssues,
        totalStars: snapshot.totalStars,
        topLanguage: snapshot.topLanguage,
        streakDays: snapshot.streakDays,
        activeRepos: snapshot.activeRepos,
        snapshotDate: toDateString(snapshot.snapshotDate),
      },
    });
  } catch (err) {
    sendError(res, err);
  }
};
