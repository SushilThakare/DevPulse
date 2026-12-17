import { prisma, pool } from '../../src/config/database';
import { closeRedis } from '../../src/config/redis';
import { closeReportQueue } from '../../src/queues/reportQueue';

/**
 * Importing `app` opens Redis, Postgres and BullMQ connections.
 * Close them all at the end of the file, otherwise Jest never exits.
 */
export async function cleanupConnections(): Promise<void> {
  await closeReportQueue();
  await closeRedis();
  await prisma.$disconnect();
  await pool.end();
}
