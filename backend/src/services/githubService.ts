import { Octokit } from '@octokit/rest';
import { cacheService } from './cacheService';

export class GitHubService {
  private octokit: Octokit;
  private username: string;

  constructor(accessToken: string, username: string) {
    this.username = username;
    this.octokit = new Octokit({ auth: accessToken, userAgent: 'DevPulse/1.0' });
  }

  async getUserProfile() {
    const key = cacheService.buildKey.userProfile(this.username);
    const cached = await cacheService.get(key);
    if (cached) { console.log(`[Cache HIT] ${key}`); return cached; }

    console.log(`[Cache MISS] ${key}`);
    const { data } = await this.octokit.rest.users.getAuthenticated();
    await cacheService.set(key, data, 300);
    return data;
  }

  async getUserRepos() {
    const key = cacheService.buildKey.userRepos(this.username);
    const cached = await cacheService.get(key);
    if (cached) return cached;
    const { data } = await this.octokit.rest.repos.listForAuthenticatedUser({ sort: 'pushed', per_page: 10, type: 'owner' });
    await cacheService.set(key, data, 300);
    return data;
  }

  async getRecentActivity() {
    const key = cacheService.buildKey.userActivity(this.username);
    const cached = await cacheService.get(key);
    if (cached) return cached;
    const { data } = await this.octokit.rest.activity.listEventsForAuthenticatedUser({ username: this.username, per_page: 30 });
    await cacheService.set(key, data, 180);
    return data;
  }

  async getRateLimit() {
    const { data } = await this.octokit.rest.rateLimit.get();
    return data.rate; // never cache this — always needs to be live
  }
}