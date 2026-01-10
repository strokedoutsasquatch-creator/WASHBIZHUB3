// Session and Auth configuration for WashBizHub
// Unified auth: Google OAuth, Email/Password, Email OTP - all work together

import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler, Request, Response, NextFunction } from "express";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";
import { db } from "./db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";

// Platform owner emails with full admin access
const ADMIN_EMAILS = [
  "nick@washbizhub.com",
  "rzrbackreb444@gmail.com", 
  "thelaundromatfb@gmail.com"
];

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  
  const isProductionDeployment = process.env.REPLIT_DEPLOYMENT === '1';
  // CRITICAL: Different cookie names for dev vs prod to prevent session conflicts
  const sessionName = isProductionDeployment ? 'wbh.prod.sid' : 'wbh.dev.sid';
  console.log(`🔐 Session config: ${sessionName} (production: ${isProductionDeployment})`);
  
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    name: sessionName,
    cookie: {
      httpOnly: true,
      secure: isProductionDeployment,
      sameSite: 'lax',
      maxAge: sessionTtl,
      ...(isProductionDeployment && { domain: '.washbizhub.com' }),
    },
  });
}

// Initialize session and passport (Google OAuth is set up separately in googleAuth.ts)
export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());
  
  // Passport serialization for Google OAuth
  passport.serializeUser((user: Express.User, cb) => cb(null, user));
  passport.deserializeUser((user: Express.User, cb) => cb(null, user));
}

// Get current user from session - unified helper for all auth methods
// Supports: Google OAuth (passport), Email/Password (session.userId), Email OTP (session.userId)
export async function getCurrentUser(req: Request): Promise<any | null> {
  // Priority 1: Session-based auth (email/password, OTP logins set session.userId)
  let userId = (req as any).session?.userId;
  
  // Priority 2: Passport auth (Google OAuth stores user in req.user)
  if (!userId) {
    const passportUser = (req as any).user;
    if (passportUser?.id) {
      userId = passportUser.id;
    } else if (passportUser?.claims?.sub) {
      userId = passportUser.claims.sub;
    }
  }
  
  if (!userId) return null;
  
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return user || null;
}

// Check if email is admin
export function isAdminEmail(email: string): boolean {
  return ADMIN_EMAILS.includes(email?.toLowerCase());
}

// Middleware: Require authentication (any method)
export const requireAuth: RequestHandler = async (req, res, next) => {
  const user = await getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ message: "Unauthorized - Please sign in" });
  }
  (req as any).currentUser = user;
  next();
};

// Middleware: Require admin access
export const isAdmin: RequestHandler = async (req, res, next) => {
  const user = await getCurrentUser(req);
  
  if (!user) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  
  // Check if user is admin by email or database flag
  if (isAdminEmail(user.email) || user.isAdmin) {
    (req as any).currentUser = user;
    return next();
  }
  
  return res.status(403).json({ message: "Forbidden: Admin access required" });
};

// Middleware: Optional auth - populates user if logged in but doesn't require it
export const optionalAuth: RequestHandler = async (req, res, next) => {
  const user = await getCurrentUser(req);
  if (user) {
    (req as any).currentUser = user;
  }
  next();
};

// Alias for backward compatibility
export const isAuthenticated = requireAuth;
