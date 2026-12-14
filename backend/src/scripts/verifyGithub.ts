import 'dotenv/config';
import { Octokit } from '@octokit/rest';
import { prisma } from '../config/database';
import { closeRedis } from '../config/redis';
import { GitHubService } from '../services/githubService';

interface Identity {
  token: string;
  username?: string;
  source: string;
}

/**
 * Token resolution order:
 *   1. GITHUB_TEST_TOKEN from the environment (a personal access token)
 *   2. The most recent user saved by the OAuth flow in PostgreSQL
 */
async function resolveIdentity(): Promise<Identity | null> {
  const envToken = process.env.GITHUB_TEST_TOKEN?.trim();
  if (envToken) {
    return {
      token: envToken,
      username: process.env.GITHUB_TEST_USERNAME?.trim() || undefined,
      source: 'GITHUB_TEST_TOKEN',
    };
  }

  const user = await prisma.user.findFirst({
    orderBy: { createdAt: 'desc' },
  });

  if (user?.accessToken) {
    return {
      token: user.accessToken,
      username: user.username,
      source: `PostgreSQL user @${user.username}`,
    };
  }

  return null;
}

async function main(): Promise<void> {
  console.log('🧪 GitHubService verification\n');

  const identity = await resolveIdentity();

  if (!identity) {
    console.error('❌ No GitHub token found.');
    console.error('   1. Create a token: https://github.com/settings/tokens');
    console.error('      Scopes: read:user (and repo if you want private repositories)');
    console.error('   2. Add it to backend/.env:  GITHUB_TEST_TOKEN=ghp_xxxxxxxx');
    console.error('   (Or complete the GitHub OAuth login first; it stores a token in PostgreSQL.)');
    process.exitCode = 1;
    return;
  }

  let username = identity.username;
  if (!username) {
    const { data } = await new Octokit({ auth: identity.token }).rest.users.getAuthenticated();
    username = data.login;
  }

  console.log(`🔑 Token source: ${identity.source}`);
  console.log(`👤 User: @${username}\n`);

  const github = new GitHubService(identity.token, username);

  // --- Profile: first call MISS, second call HIT -------------------------
  const profileStarted = Date.now();
  const profile = await github.getUserProfile();
  const profileMissMs = Date.now() - profileStarted;

  const cachedStarted = Date.now();
  await github.getUserProfile();
  const profileHitMs = Date.now() - cachedStarted;

  console.log(`✅ Profile: ${profile.name ?? profile.login} (@${profile.login})`);
  console.log(`   ${profile.public_repos} public repos · ${profile.followers} followers`);
  console.log(`   first call (MISS): ${profileMissMs}ms · second call (HIT): ${profileHitMs}ms\n`);

  // --- Repos -------------------------------------------------------------
  const repos = await github.getUserRepos();
  console.log(`✅ Repos: ${repos.length} most recently pushed`);
  for (const repo of repos.slice(0, 5)) {
    console.log(`   - ${repo.name}  ⭐ ${repo.stargazers_count}  · ${repo.language ?? 'n/a'}`);
  }
  console.log('');

  // --- Recent activity ---------------------------------------------------
  const events = await github.getRecentActivity();
  console.log(`✅ Activity: ${events.length} recent events`);
  for (const event of events.slice(0, 5)) {
    const when = event.created_at ? new Date(event.created_at).toLocaleString() : 'unknown time';
    console.log(`   - ${event.type} in ${event.repo.name} (${when})`);
  }
  console.log('');

  // --- Rate limit (always live) -----------------------------------------
  const rate = await github.getRateLimit();
  const resetAt = new Date(rate.reset * 1000).toLocaleTimeString();
  console.log(`✅ Rate limit: ${rate.remaining}/${rate.limit} remaining (resets ${resetAt})`);

  console.log('\n🎉 GitHubService fetched real GitHub data successfully\n');
}

main()
  .catch((err: unknown) => {
    const status = (err as { status?: number }).status;
    if (status === 401) {
      console.error('❌ GitHub rejected the token (401). It may be expired or missing scopes.');
    } else if (status === 403) {
      console.error('❌ GitHub rate limit reached (403). Wait for the reset window.');
    } else {
      console.error('❌ Verification failed:', err);
    }
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await closeRedis();
  });
