import 'dotenv/config';
import express, { Request, Response } from "express";
import cors from "cors";
import { checkDatabaseConnection } from "./config/database";
import { checkRedisConnection } from "./config/redis";
import authRoutes from "./routes/authRoutes";
import dashboardRoutes from "./routes/dashboardRoutes";
import reportRoutes from "./routes/reportRoutes";
import { errorHandler } from "./middleware/errorHandler";

const app = express();

/**
 * Only the frontend may call this API from a browser.
 * Requests without an Origin header (curl, server-to-server, tests) are allowed.
 */
const allowedOrigins = [
  process.env.FRONTEND_URL,
  process.env.CLIENT_URL,
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
].filter((origin): origin is string => Boolean(origin));

app.use(
  cors({
    origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin)),
  })
);
app.use(express.json());

/** Describe the database currently in use without leaking credentials. */
function databaseInfo(): { provider: string; branch: string | null } {
  const url = process.env.DATABASE_URL ?? '';
  let host = '';

  try {
    host = new URL(url).hostname;
  } catch {
    // Ignore malformed URLs — /health should still answer.
  }

  const isNeon = host.endsWith('.neon.tech') || host.includes('neon');
  return {
    provider: isNeon ? 'Neon PostgreSQL' : 'PostgreSQL',
    branch: isNeon ? process.env.NEON_BRANCH ?? 'production' : null,
  };
}

app.get("/", (_req: Request, res: Response) => {
  res.json({
    name: "DevPulse API",
    status: "online",
    docs: "/health",
  });
});

app.get("/health", async (_req: Request, res: Response) => {
  const dbConnected = await checkDatabaseConnection();
  const redisConnected = await checkRedisConnection();
  const { provider, branch } = databaseInfo();

  const isHealthy = dbConnected && redisConnected;
  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? "healthy" : "degraded",
    database: dbConnected ? "connected" : "disconnected",
    cache: redisConnected ? "connected" : "disconnected",
    provider,
    branch,
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reports", reportRoutes);

// Unknown routes answer with JSON instead of Express's HTML 404 page.
app.use((_req: Request, res: Response) => {
  res.status(404).json({ success: false, error: "Not found" });
});

app.use(errorHandler);

export default app;
