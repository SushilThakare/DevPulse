import type { GitHubRepo, GitHubService } from './githubService';

export interface ActiveRepo {
  name: string;
  stars: number;
  language: string | null;
  url: string;
  pushedAt: string | null;
}

export interface UserStats {
  commits: number;
  totalPRs: number;
  totalIssues: number;
  totalStars: number;
  streakDays: number;
  topLanguage: string | null;
  activeRepos: ActiveRepo[];
}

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

/** Most frequently used language across the user's repos (ties resolved alphabetically). */
function computeTopLanguage(repos: GitHubRepo[]): string | null {
  const counts = new Map<string, number>();
  for (const repo of repos) {
    if (!repo.language) continue;
    counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1);
  }

  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return ranked[0]?.[0] ?? null;
}

/** Most recently pushed repos, trimmed to what a snapshot needs to remember. */
function computeActiveRepos(repos: GitHubRepo[], limit = 5): ActiveRepo[] {
  return [...repos]
    .sort((a, b) => new Date(b.pushed_at ?? 0).getTime() - new Date(a.pushed_at ?? 0).getTime())
    .slice(0, limit)
    .map((repo) => ({
      name: repo.name,
      stars: repo.stargazers_count ?? 0,
      language: repo.language ?? null,
      url: repo.html_url,
      pushedAt: repo.pushed_at ?? null,
    }));
}

/**
 * Single source of truth for the numbers shown on the dashboard and stored in
 * weekly snapshots. Three GitHub reads happen in parallel; each one is cached.
 */
export async function computeUserStats(github: GitHubService): Promise<UserStats> {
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

  return {
    commits,
    // GitHub's event name is "IssuesEvent" (plural), not "IssueEvent".
    totalPRs: activity.filter((e) => e.type === 'PullRequestEvent').length,
    totalIssues: activity.filter((e) => e.type === 'IssuesEvent').length,
    totalStars: repos.reduce((sum, repo) => sum + (repo.stargazers_count ?? 0), 0),
    streakDays: computeStreak(pushDays),
    topLanguage: computeTopLanguage(repos),
    activeRepos: computeActiveRepos(repos),
  };
}
