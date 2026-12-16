import { Response } from 'express';
import { prisma } from '../config/database';
import {
  GitHubService,
  type GitHubEvent,
  type GitHubRepo,
  type GitHubRateLimit,
} from '../services/githubService';
import type { AuthRequest } from '../middleware/auth';

/**
 * Helpers to turn GitHub event data into simple, useful numbers.
 */
/** '2026-12-14' -> '2026-12-15' */
function nextDay(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** Longest run of consecutive days (each day = one push day). */
function computeStreak(days: Set<string>): number {
  const sorted = [...days].sort();
  let best = 0;

  for (let i = 0; i < sorted.length; ) {
    let j = i;
    while (j + 1 < sorted.length && nextDay(sorted[j]) === sorted[j + 1]) j++;
    best = Math.max(best, j - i + 1);
    i = j + 1;
  }

  return best;
}

function sendError(res: Response, err: unknown): void {
  // GitHub answers 401 when the stored access token is invalid/expired.
  const status = (err as { status?: number }).status;
  if (status === 401) {
    res
      .status(502)
      .json({ success: false, error: 'GitHub rejected the access token (invalid or expired)' });
  } else {
    res
      .status(500)
      .json({ success: false, error: (err as Error).message || 'Internal server error' });
  }
}

/** Resolve the logged-in user from the JWT and build their GitHubService. */
async function getServiceFor(req: AuthRequest): Promise<GitHubService> {
  if (!req.user) throw new Error('Unauthenticated');

  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) throw new Error('User not found');

  return new GitHubService(user.accessToken, user.username);
}

// ---------------------------------------------------------------------------
// GET /api/dashboard/stats
// ---------------------------------------------------------------------------
export const getDashboardStats = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const github = await getServiceFor(req);

    const [repos, activity, commits] = await Promise.all([
      github.getUserRepos(),
      github.getRecentActivity(),
      github.getWeeklyCommitCount(),
    ]);

    const pushDays = new Set<string>();
    for (const event of activity) {
      if (event.type === 'PushEvent' && event.created_at) {
        pushDays.add(event.created_at.slice(0, 10));
      }
    }

    const totalPRs = activity.filter((e) => e.type === 'PullRequestEvent').length;
    const totalIssues = activity.filter((e) => e.type === 'IssueEvent').length;
    const totalStars = repos.reduce((sum, r) => sum + (r.stargazers_count ?? 0), 0);

    res.json({
      success: true,
      stats: {
        commits,
        totalPRs,
        totalIssues,
        totalStars,
        streakDays: computeStreak(pushDays),
      },
    });
  } catch (err) {
    sendError(res, err);
  }
};

// ---------------------------------------------------------------------------
// GET /api/dashboard/activity
// ---------------------------------------------------------------------------
export const getDashboardActivity = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const github = await getServiceFor(req);
    const events: GitHubEvent[] = await github.getRecentActivity();

    const mapped = events.map((e) => ({
      id: e.id,
      type: e.type,
      repo: e.repo?.name ?? null,
      createdAt: e.created_at,
    }));

    res.json({ success: true, count: mapped.length, events: mapped });
  } catch (err) {
    sendError(res, err);
  }
};

// ---------------------------------------------------------------------------
// GET /api/dashboard/repos
// ---------------------------------------------------------------------------
export const getDashboardRepos = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const github = await getServiceFor(req);
    const repos: GitHubRepo[] = await github.getUserRepos();

    // "Top repos" = most stars first
    const top = [...repos].sort((a, b) => (b.stargazers_count ?? 0) - (a.stargazers_count ?? 0)).slice(0, 5);

    res.json({
      success: true,
      count: top.length,
      repos: top.map((r) => ({
        name: r.name,
        stars: r.stargazers_count ?? 0,
        language: r.language ?? null,
        url: r.html_url,
      })),
    });
  } catch (err) {
    sendError(res, err);
  }
};

// ---------------------------------------------------------------------------
// GET /api/dashboard/ratelimit
// ---------------------------------------------------------------------------
export const getDashboardRateLimit = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const github = await getServiceFor(req);
    const rate: GitHubRateLimit = await github.getRateLimit();

    res.json({
      success: true,
      rateLimit: {
        remaining: rate.remaining,
        limit: rate.limit,
        reset: rate.reset,
      },
    });
  } catch (err) {
    sendError(res, err);
  }
};
