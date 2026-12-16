import 'dotenv/config';
import app from './server';
import { prisma, pool } from './config/database';
import { closeRedis } from './config/redis';

const port = process.env.PORT || 5055;

const server = app.listen(port, () => {
  console.log(`DevPulse backend listening at http://localhost:${port}`);
});

const gracefulShutdown = async () => {
  console.log('Shutting down gracefully...');
  server.close(async () => {
    await closeRedis();
    await prisma.$disconnect();
    await pool.end();
    console.log('Redis and database connections closed.');
    process.exit(0);
  });
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

export default app;
