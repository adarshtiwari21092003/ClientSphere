import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma";

export interface AuthUser {
  id: string;
  role: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Authentication required" });
  }

  const token = header.slice(7);
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    return res.status(500).json({
      message: "Server authentication is not configured",
    });
  }

  try {
    const payload = jwt.verify(token, secret) as jwt.JwtPayload;

    if (!payload.sub || typeof payload.sub !== "string") {
      return res.status(401).json({ message: "Invalid token" });
    }

    // Always load the current role from the database.
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, role: true },
    });

    if (!user) {
      return res.status(401).json({
        message: "User account no longer exists",
      });
    }

    req.user = {
      id: user.id,
      role: user.role,
    };

    return next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError ||
        error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({
        message: "Invalid or expired token",
      });
    }

    return next(error);
  }
}

export function requireStaff(
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (!req.user || !["ADMIN", "MANAGER"].includes(req.user.role)) {
    return res.status(403).json({
      message: "Insufficient permissions",
    });
  }

  return next();
}
