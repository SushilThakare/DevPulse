import { Octokit, type RestEndpointMethodTypes } from '@octokit/rest';
import { cacheService, CACHE_TTL } from './cacheService';

export type GitHubProfile =
  RestEndpointMethodTypes['users']['getAuthenticated']['response']['data'];

export type GitHubRepo =
  RestEndpointMethodTypes['repos']['listForAuthenticatedUser']['response']['data'][number];

export type GitHubEvent =
  RestEndpointMethodTypes['activity']['listEventsForAuthenticatedUser']['response']['data'][number];

export type GitHubRateLimit =
  RestEndpointMethodTypes['rateLimit']['get']['response']['data']['rate'];

const REPO_LIMIT = 10;
const EVENT_LIMIT = 30;

/**
 * Thin, cached wrapper around the GitHub REST API.
 * Every read method follows the same rule:
 *   check Redis → HIT: return → MISS: call GitHub → store with TTL → return.
 */
export class GitHubService {
  private readonly octokit: Octokit;
  private readonly username: string;

  constructor(accessToken: string, username: string) {
    if (!accessToken?.trim()) {
      throw new Error('GitHubService requires an access token');
    }
    if (!username?.trim()) {
      throw new Error('GitHubService requires a username');
    }

    this.username = username.trim();
    this.octokit = new Octokit({ auth: accessToken, userAgent: 'DevPulse/1.0' });
  }

  /** Authenticated user's profile. Cached for 5 minutes. */
  async getUserProfile(): Promise<GitHubProfile> {
    return cacheService.getOrSet(
      cacheService.buildKey.userProfile(this.username),
      CACHE_TTL.profile,
      async () => {
        const { data } = await this.octokit.rest.users.getAuthenticated();
        return data;
      }
    );
  }

  /** Most recently pushed repos owned by the user. Cached for 5 minutes. */
  async getUserRepos(): Promise<GitHubRepo[]> {
    return cacheService.getOrSet(
      cacheService.buildKey.userRepos(this.username),
      CACHE_TTL.repos,
      async () => {
        const { data } = await this.octokit.rest.repos.listForAuthenticatedUser({
          sort: 'pushed',
          per_page: REPO_LIMIT,
          type: 'owner',
        });
        return data;
      }
    );
  }

  /**
   * Latest events (pushes, PRs, issues, ...). Cached for 3 minutes.
   * GitHub only exposes the last 90 days of events — snapshots must respect that.
   */
  async getRecentActivity(): Promise<GitHubEvent[]> {
    return cacheService.getOrSet(
      cacheService.buildKey.userActivity(this.username),
      CACHE_TTL.activity,
      async () => {
        const { data } = await this.octokit.rest.activity.listEventsForAuthenticatedUser({
          username: this.username,
          per_page: EVENT_LIMIT,
        });
        return data;
      }
    );
  }

  /** Live rate limit — never cached, it must always be current. */
  async getRateLimit(): Promise<GitHubRateLimit> {
    const { data } = await this.octokit.rest.rateLimit.get();
    return data.rate;
  }

  /**
   * Commits authored in the last 7 days, via the Search API.
   * The events feed does not include commit counts, so this is the reliable way.
   * Cached for 5 minutes.
   */
  async getWeeklyCommitCount(): Promise<number> {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    return cacheService.getOrSet(
      cacheService.buildKey.userCommits(this.username),
      CACHE_TTL.repos,
      async () => {
        const { data } = await this.octokit.rest.search.commits({
          q: `author:${this.username} author-date:>=${since}`,
          per_page: 1,
        });
        return data.total_count;
      }
    );
  }

  /** Drop every cached GitHub value for this user (used by a refresh action). */
  async invalidateCache(): Promise<void> {
    await cacheService.invalidateMany([
      cacheService.buildKey.userProfile(this.username),
      cacheService.buildKey.userRepos(this.username),
      cacheService.buildKey.userActivity(this.username),
      cacheService.buildKey.userCommits(this.username),
    ]);
  }
}
