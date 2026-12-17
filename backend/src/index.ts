import 'dotenv/config';
import app from './server';
import { prisma, pool } from './config/database';
import { closeRedis } from './config/redis';
import { closeReportQueue } from './queues/reportQueue';

const port = process.env.PORT || 5055;

const server = app.listen(port, () => {
  console.log(`DevPulse backend listening at http://localhost:${port}`);
});

// Optional: run the BullMQ worker inside the API process.
// In development you can instead run `npm run worker:dev` in a second terminal.
type ClosableWorker = { close: () => Promise<void> };
let embeddedWorker: ClosableWorker | null = null;

if (process.env.RUN_WORKER === 'true') {
  // Lazy require so the worker's Redis connection is only opened when needed.
  const workerModule = require('./queues/reportWorker') as {
    default: ClosableWorker;
    reportWorkerConnection?: { disconnect: () => void };
  };
  embeddedWorker = workerModule.default;
  console.log('BullMQ report worker started in-process');
}

let shuttingDown = false;

const gracefulShutdown = async () => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log('Shutting down gracefully...');

  server.close(async () => {
    try {
      if (embeddedWorker) await embeddedWorker.close();
      await closeReportQueue();
      await closeRedis();
      await prisma.$disconnect();
      await pool.end();
      console.log('Redis, queue, and database connections closed.');
      process.exit(0);
    } catch (err) {
      console.error('Error during shutdown:', err);
      process.exit(1);
    }
  });
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

export default app;
