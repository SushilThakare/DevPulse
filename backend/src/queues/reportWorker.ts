import 'dotenv/config';
import { Worker } from 'bullmq';
import { createRedisConnection } from '../config/redis';
import { prisma, pool } from '../config/database';
import { aiService } from '../services/aiService';
import { REPORT_QUEUE_NAME, type ReportJobData } from './reportQueue';

/** Dedicated worker connection: blocking commands need maxRetriesPerRequest: null. */
export const reportWorkerConnection = createRedisConnection('worker');

const worker = new Worker<ReportJobData>(
  REPORT_QUEUE_NAME,
  async (job) => {
    const { userId, weekNumber, year } = job.data;
    const jobId = String(job.id);
    console.log(`[Worker] Processing job ${jobId} (user ${userId}, week ${weekNumber}/${year})`);

    // Only claim the report if it still exists. The controller always creates it first.
    const claimed = await prisma.weeklyReport.updateMany({
      where: { userId, weekNumber, year },
      data: { status: 'PROCESSING', jobId },
    });
    if (claimed.count === 0) {
      console.warn(`[Worker] No report row for user ${userId} week ${weekNumber}/${year} — skipping`);
      return;
    }

    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const snapshot = await prisma.activitySnapshot.findFirst({
      where: { userId, weekNumber, year },
      orderBy: { snapshotDate: 'desc' },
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

    // Guard against a stale job overwriting a newer report (e.g. forced regeneration).
    const written = await prisma.weeklyReport.updateMany({
      where: { userId, weekNumber, year, jobId },
      data: { status: 'COMPLETED', ...report },
    });
    if (written.count === 0) {
      console.warn(`[Worker] Report for week ${weekNumber}/${year} changed mid-job — result discarded`);
    } else {
      console.log(`[Worker] Job ${jobId} done ✅`);
    }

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

  // BullMQ emits "failed" after every attempt. Only mark the report FAILED
  // once no retries remain; otherwise leave it PROCESSING for the next attempt.
  const maxAttempts = job.opts.attempts ?? 1;
  if (job.attemptsMade < maxAttempts) {
    console.warn(`[Worker] Retrying job ${job.id} (attempt ${job.attemptsMade}/${maxAttempts})`);
    return;
  }

  const { userId, weekNumber, year } = job.data;
  await prisma.weeklyReport
    .updateMany({
      where: { userId, weekNumber, year, jobId: String(job.id) },
      data: { status: 'FAILED', errorMessage: err.message },
    })
    .catch((dbErr) => console.error('[Worker] Could not mark report FAILED:', dbErr));
});

/** Stop accepting jobs, wait for the running one, then close Redis. */
export async function closeWorker(): Promise<void> {
  await worker.close().catch(() => undefined);
  reportWorkerConnection.disconnect();
}

// Only wire OS signals when this file is the process entry point.
// With RUN_WORKER=true the API process imports it and owns the shutdown.
if (require.main === module) {
  console.log('[Worker] Waiting for jobs...');

  let shuttingDown = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[Worker] ${signal} received, finishing current job...`);

    try {
      await closeWorker();
      await prisma.$disconnect();
      await pool.end();
      console.log('[Worker] Shut down cleanly.');
      process.exit(0);
    } catch (shutdownErr) {
      console.error('[Worker] Error during shutdown:', shutdownErr);
      process.exit(1);
    }
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

export default worker;
