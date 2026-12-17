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
let closeEmbeddedWorker: (() => Promise<void>) | null = null;

if (process.env.RUN_WORKER === 'true') {
  // Lazy require so the worker's Redis connection is only opened when needed.
  const workerModule = require('./queues/reportWorker') as {
    closeWorker: () => Promise<void>;
  };
  closeEmbeddedWorker = workerModule.closeWorker;
  console.log('BullMQ report worker started in-process');
}

let shuttingDown = false;

const gracefulShutdown = async () => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log('Shutting down gracefully...');

  // Safety net: never hang forever on a stuck connection.
  const forceExit = setTimeout(() => {
    console.error('Shutdown timed out after 15s — forcing exit.');
    process.exit(1);
  }, 15_000);
  forceExit.unref();

  server.close(async () => {
    try {
      if (closeEmbeddedWorker) await closeEmbeddedWorker();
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

  // Stop accepting new connections immediately; idle keep-alive sockets
  // would otherwise keep server.close() waiting.
  server.closeIdleConnections?.();
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});

export default app;
