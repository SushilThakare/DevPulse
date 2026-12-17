import 'dotenv/config';
import express, { Request, Response } from "express";
import cors from "cors";
import { prisma, pool, checkDatabaseConnection } from "./config/database";
import { checkRedisConnection } from "./config/redis";
import authRoutes from "./routes/authRoutes";
import dashboardRoutes from "./routes/dashboardRoutes";
import reportRoutes from "./routes/reportRoutes";
import { errorHandler } from "./middleware/errorHandler";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (_req: Request, res: Response) => {
  res.json({
    name: "DevPulse API",
    status: "online",
    neonBranch: process.env.NEON_BRANCH || "unknown",
  });
});

app.get("/health", async (_req: Request, res: Response) => {
  const dbConnected = await checkDatabaseConnection();
  const redisConnected = await checkRedisConnection();

  const isHealthy = dbConnected && redisConnected;
  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? "healthy" : "degraded",
    database: dbConnected ? "connected" : "disconnected",
    cache: redisConnected ? "connected" : "disconnected",
    provider: "Neon Lakebase PostgreSQL",
    branch: process.env.NEON_BRANCH || "production",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reports", reportRoutes);

app.get("/api/users", async (_req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
    });
    res.json({ success: true, count: users.length, users });
  } catch (error) {
    console.error("Failed to fetch users:", error);
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

app.post("/api/users", async (req: Request, res: Response) => {
  try {
    const { githubId, username, displayName, email, avatarUrl, accessToken } = req.body;
    const user = await prisma.user.create({
      data: {
        githubId: githubId || `gh_${Date.now()}`,
        username: username || `user_${Date.now()}`,
        displayName: displayName || "Test User",
        email: email || `user_${Date.now()}@example.com`,
        avatarUrl: avatarUrl || "https://github.com/ghost.png",
        accessToken: accessToken || "dummy_token",
      },
    });
    res.status(201).json({ success: true, user });
  } catch (error) {
    console.error("Failed to create user:", error);
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

app.use(errorHandler);

export default app;
