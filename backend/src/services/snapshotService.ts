import { Prisma } from '@prisma/client';
import { prisma } from '../config/database';
import type { UserStats } from './statsService';

export interface WeekKey {
  weekNumber: number;
  year: number;
}

/**
 * Writes the point-in-time snapshot for one user/week.
 *
 * The schema intentionally keeps only an @@index (no unique constraint) on
 * (userId, weekNumber, year), so this does a manual find → update/create inside
 * a transaction. Concurrent double-writes for the same week are prevented at
 * the controller level (409 while a report is PENDING/PROCESSING).
 */
export async function saveWeeklySnapshot(
  userId: string,
  week: WeekKey,
  stats: UserStats
) {
  const data = {
    totalCommits: stats.commits,
    totalPRs: stats.totalPRs,
    totalIssues: stats.totalIssues,
    totalStars: stats.totalStars,
    topLanguage: stats.topLanguage,
    streakDays: stats.streakDays,
    activeRepos: stats.activeRepos as unknown as Prisma.InputJsonValue,
    snapshotDate: new Date(),
  };

  return prisma.$transaction(async (tx) => {
    const existing = await tx.activitySnapshot.findFirst({
      where: { userId, weekNumber: week.weekNumber, year: week.year },
      orderBy: { snapshotDate: 'desc' },
    });

    if (existing) {
      return tx.activitySnapshot.update({ where: { id: existing.id }, data });
    }

    return tx.activitySnapshot.create({
      data: { userId, weekNumber: week.weekNumber, year: week.year, ...data },
    });
  });
}

export async function findWeeklySnapshot(userId: string, week: WeekKey) {
  return prisma.activitySnapshot.findFirst({
    where: { userId, weekNumber: week.weekNumber, year: week.year },
    orderBy: { snapshotDate: 'desc' },
  });
}
