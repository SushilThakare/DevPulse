import 'dotenv/config';
import { Worker } from 'bullmq';
import { createRedisConnection } from '../config/redis';
import { prisma } from '../config/database';
import { aiService } from '../services/aiService';
import { REPORT_QUEUE_NAME, type ReportJobData } from './reportQueue';

/** Dedicated worker connection: blocking commands need maxRetriesPerRequest: null. */
export const reportWorkerConnection = createRedisConnection('worker');

const worker = new Worker<ReportJobData>(
  REPORT_QUEUE_NAME,
  async (job) => {
    const { userId, weekNumber, year } = job.data;
    console.log(`[Worker] Processing job ${job.id} (user ${userId}, week ${weekNumber}/${year})`);

    await prisma.weeklyReport.update({
      where: { userId_weekNumber_year: { userId, weekNumber, year } },
      data: { status: 'PROCESSING', jobId: job.id },
    });

    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const snapshot = await prisma.activitySnapshot.findFirst({
      where: { userId, weekNumber, year },
    });
    if (!snapshot) throw new Error('No snapshot found');

    const report = await aiService.generateWeeklyReport({
      username: user.username,
      weekNumber,
      year,
      commits: snapshot.totalCommits,
      prs: snapshot.totalPRs,
      issues: snapshot.totalIssues,
      streakDays: snapshot.streakDays,
      topLanguage: snapshot.topLanguage,
    });

    await prisma.weeklyReport.update({
      where: { userId_weekNumber_year: { userId, weekNumber, year } },
      data: { status: 'COMPLETED', ...report },
    });

    console.log(`[Worker] Job ${job.id} done ✅`);
    return report;
  },
  { connection: reportWorkerConnection, concurrency: 5 }
);

worker.on('completed', (job) => {
  console.log(`[Worker] Job ${job.id} completed`);
});

worker.on('failed', async (job, err) => {
  console.error(`[Worker] Job ${job?.id ?? 'unknown'} failed: ${err.message}`);
  if (!job) return;

  await prisma.weeklyReport
    .update({
      where: {
        userId_weekNumber_year: {
          userId: job.data.userId,
          weekNumber: job.data.weekNumber,
          year: job.data.year,
        },
      },
      data: { status: 'FAILED', errorMessage: err.message },
    })
    .catch((dbErr) => console.error('[Worker] Could not mark report FAILED:', dbErr));
});

export default worker;
