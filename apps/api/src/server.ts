import "dotenv/config";
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import { prisma } from "./lib/prisma";
import authRoutes from "./routes/auth";
import crmRoutes from "./routes/crm";

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors({
  origin: process.env.WEB_ORIGIN || "http://localhost:3000",
  credentials: true,
}));

app.use(express.json({ limit: "2mb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "clientsphere-api" });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1", crmRoutes);

app.use((_req, res) => {
  res.status(404).json({ message: "Route not found" });
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[API_ERROR]", error);

  const message =
    error instanceof Error ? error.message : "Unexpected server error";

  if (
    (typeof error === "object" && error !== null &&
      "code" in error && error.code === "P2025") ||
    message.includes("Record to update not found") ||
    message.includes("Record to delete does not exist")
  ) {
    return res.status(404).json({ message: "Record not found" });
  }

  return res.status(500).json({ message: "Internal server error" });
});

async function start() {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing from apps/api/.env");
  }

  await prisma.$connect();

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ClientSphere API running on http://localhost:${PORT}`);
  });
}

start().catch(async (error) => {
  console.error("API startup failed:", error);
  await prisma.$disconnect();
  process.exit(1);
});
