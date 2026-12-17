import { Response } from 'express';
import { prisma } from '../config/database';
import {
  GitHubService,
  type GitHubEvent,
  type GitHubRepo,
  type GitHubRateLimit,
} from '../services/githubService';
import { computeUserStats } from '../services/statsService';
import type { AuthRequest } from '../middleware/auth';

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
    const stats = await computeUserStats(github);

    res.json({
      success: true,
      stats: {
        commits: stats.commits,
        totalPRs: stats.totalPRs,
        totalIssues: stats.totalIssues,
        totalStars: stats.totalStars,
        streakDays: stats.streakDays,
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
