import { Queue } from 'bullmq';
import { createRedisConnection } from '../config/redis';

export interface ReportJobData {
  userId: string;
  weekNumber: number;
  year: number;
}

export const REPORT_QUEUE_NAME = 'weekly-reports';

/**
 * BullMQ needs its own Redis connection(s) — never the shared cache client.
 * Queue connections are also used by the API process, so keep them separate from the worker.
 */
export const reportQueueConnection = createRedisConnection('queue');

export const reportQueue = new Queue<ReportJobData>(REPORT_QUEUE_NAME, {
  connection: reportQueueConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});

/** Close the queue and its Redis connection (used on graceful shutdown). */
export async function closeReportQueue(): Promise<void> {
  await reportQueue.close().catch(() => undefined);
  reportQueueConnection.disconnect();
}
