import express, { Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { prisma, pool, checkDatabaseConnection } from "./config/database";

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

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
  if (dbConnected) {
    res.json({
      status: "healthy",
      database: "connected",
      provider: "Neon Lakebase PostgreSQL",
      branch: process.env.NEON_BRANCH || "production",
      timestamp: new Date().toISOString(),
    });
  } else {
    res.status(500).json({
      status: "unhealthy",
      database: "disconnected",
      timestamp: new Date().toISOString(),
    });
  }
});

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

const server = app.listen(port, () => {
  console.log(`DevPulse backend listening at http://localhost:${port}`);
});

const gracefulShutdown = async () => {
  console.log("Shutting down gracefully...");
  server.close(async () => {
    await prisma.$disconnect();
    await pool.end();
    console.log("Database connections closed.");
    process.exit(0);
  });
};

process.on("SIGTERM", gracefulShutdown);
process.on("SIGINT", gracefulShutdown);

export default app;

