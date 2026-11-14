import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";

dotenv.config();

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set in environment variables");
}

export const pool = new Pool({
  connectionString,
});

export const adapter = new PrismaPg(pool);

export const prisma = new PrismaClient({
  adapter,
});

export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    const result = await prisma.$queryRaw<Array<{ now: Date }>>`SELECT NOW() as now`;
    return Array.isArray(result) && result.length > 0;
  } catch (error) {
    console.error("Database connection check failed:", error);
    return false;
  }
}


export const pool = new Pool({
  connectionString,
});

export const adapter = new PrismaPg(pool);

export const prisma = new PrismaClient({
  adapter,
});

export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    const result = await prisma.$queryRaw<Array<{ now: Date }>>`SELECT NOW() as now`;
    return Array.isArray(result) && result.length > 0;
  } catch (error) {
    console.error("Database connection check failed:", error);
    return false;
  }
}