// Replit Auth integration for WashBizHub
// Reference: javascript_log_in_with_replit blueprint

import * as client from "openid-client";
import { Strategy, type VerifyFunction } from "openid-client/passport";
import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import memoize from "memoizee";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";
import { db } from "./db";
import { adminActivityLog } from "@shared/schema";

const getOidcConfig = memoize(
  async () => {
    return await client.discovery(
      new URL(process.env.ISSUER_URL ?? "https://replit.com/oidc"),
      process.env.REPL_ID!
    );
  },
  { maxAge: 3600 * 1000 }
);

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  // Determine if we should set cross-subdomain cookies for washbizhub.com
  // Only enable domain cookies in actual Replit deployments where REPLIT_DEPLOYMENT is explicitly set
  const isProductionDeployment = process.env.REPLIT_DEPLOYMENT === '1';
  // Use different session names to prevent dev/prod cookie conflicts
  const sessionName = isProductionDeployment ? 'washbizhub.sid' : 'washbizhub.dev.sid';
  
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    name: sessionName, // Different names for dev vs prod to avoid conflicts
    cookie: {
      httpOnly: true,
      secure: !process.env.REPLIT_DEV_DOMAIN, // Allow insecure in dev
      sameSite: 'lax', // Required for OAuth redirects
      maxAge: sessionTtl,
      // Set domain for production deployments to share cookies across subdomains
      ...(isProductionDeployment && { domain: '.washbizhub.com' }),
    },
  });
}

function updateUserSession(
  user: any,
  tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers
) {
  user.claims = tokens.claims();
  user.access_token = tokens.access_token;
  user.refresh_token = tokens.refresh_token;
  user.expires_at = user.claims?.exp;
}

async function upsertUser(claims: any) {
  // Check if user already exists (to log new signups)
  const existingUser = await storage.getUser(claims["sub"]);
  const isNewUser = !existingUser;
  
  await storage.upsertUser({
    id: claims["sub"],
    email: claims["email"],
    firstName: claims["first_name"],
    lastName: claims["last_name"],
    profileImageUrl: claims["profile_image_url"],
  });
  
  // Log new user signups
  if (isNewUser) {
    try {
      await db.insert(adminActivityLog).values({
        type: 'user_signup',
        description: `New user registered: ${claims["email"]}`,
        email: claims["email"] || null,
        metadata: {
          userId: claims["sub"],
          firstName: claims["first_name"],
          lastName: claims["last_name"],
        },
        tenant: 'washbizhub.com',
      });
    } catch (e) {
      console.error('Failed to log user signup:', e);
    }
  }
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  const config = await getOidcConfig();

  const verify: VerifyFunction = async (
    tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers,
    verified: passport.AuthenticateCallback
  ) => {
    const user = {};
    updateUserSession(user, tokens);
    await upsertUser(tokens.claims());
    verified(null, user);
  };

  // Keep track of registered strategies
  const registeredStrategies = new Set<string>();

  // Helper function to ensure strategy exists for a domain
  const ensureStrategy = (domain: string) => {
    const strategyName = `replitauth:${domain}`;
    if (!registeredStrategies.has(strategyName)) {
      const strategy = new Strategy(
        {
          name: strategyName,
          config,
          scope: "openid email profile offline_access",
          callbackURL: `https://${domain}/api/callback`,
        },
        verify,
      );
      passport.use(strategy);
      registeredStrategies.add(strategyName);
    }
  };

  passport.serializeUser((user: Express.User, cb) => cb(null, user));
  passport.deserializeUser((user: Express.User, cb) => cb(null, user));

  app.get("/api/login", (req, res, next) => {
    ensureStrategy(req.hostname);
    passport.authenticate(`replitauth:${req.hostname}`, {
      prompt: "login consent",
      scope: ["openid", "email", "profile", "offline_access"],
    })(req, res, next);
  });

  app.get("/api/callback", (req, res, next) => {
    ensureStrategy(req.hostname);
    passport.authenticate(`replitauth:${req.hostname}`, {
      successReturnToOrRedirect: "/auth/callback",
      failureRedirect: "/api/login",
    })(req, res, next);
  });

  app.get("/api/logout", (req, res) => {
    req.logout(() => {
      res.redirect(
        client.buildEndSessionUrl(config, {
          client_id: process.env.REPL_ID!,
          post_logout_redirect_uri: `${req.protocol}://${req.hostname}/signed-out`,
        }).href
      );
    });
  });
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  const user = req.user as any;

  // Check if passport is initialized and user is authenticated
  if (typeof req.isAuthenticated !== 'function' || !req.isAuthenticated() || !user?.expires_at) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const now = Math.floor(Date.now() / 1000);
  if (now <= user.expires_at) {
    return next();
  }

  const refreshToken = user.refresh_token;
  if (!refreshToken) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const config = await getOidcConfig();
    const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
    updateUserSession(user, tokenResponse);
    return next();
  } catch (error) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
};

// Platform owner emails with full admin access
const ADMIN_EMAILS = [
  "nick@washbizhub.com",
  "rzrbackreb444@gmail.com", 
  "thelaundromatfb@gmail.com"
];

/**
 * Optional authentication middleware - populates req.user if logged in
 * but doesn't reject anonymous requests. Use for routes that work for
 * both authenticated and anonymous users with different limits.
 */
export const optionalAuth: RequestHandler = async (req, res, next) => {
  const user = req.user as any;

  // If not authenticated, continue without user
  if (typeof req.isAuthenticated !== 'function' || !req.isAuthenticated() || !user?.expires_at) {
    return next();
  }

  const now = Math.floor(Date.now() / 1000);
  if (now <= user.expires_at) {
    return next();
  }

  // Try to refresh token if expired
  const refreshToken = user.refresh_token;
  if (!refreshToken) {
    // Token expired and can't refresh, continue as anonymous
    return next();
  }

  try {
    const config = await getOidcConfig();
    const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
    updateUserSession(user, tokenResponse);
    return next();
  } catch (error) {
    // Token refresh failed, continue as anonymous
    return next();
  }
};

export const isAdmin: RequestHandler = async (req, res, next) => {
  const user = req.user as any;

  // Check if passport is initialized and user is authenticated
  if (typeof req.isAuthenticated !== 'function' || !req.isAuthenticated() || !user?.expires_at) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const now = Math.floor(Date.now() / 1000);
  if (now <= user.expires_at) {
    // Check if user is admin
    const userId = user.claims?.sub;
    const userEmail = user.claims?.email?.toLowerCase();
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    // Platform owner emails always have admin access
    if (userEmail && ADMIN_EMAILS.includes(userEmail)) {
      return next();
    }

    const dbUser = await storage.getUser(userId);
    if (!dbUser || !dbUser.isAdmin) {
      return res.status(403).json({ message: "Forbidden: Admin access required" });
    }

    return next();
  }

  const refreshToken = user.refresh_token;
  if (!refreshToken) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const config = await getOidcConfig();
    const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
    updateUserSession(user, tokenResponse);

    // Check if user is admin after token refresh
    const userId = user.claims?.sub;
    const userEmail = user.claims?.email?.toLowerCase();
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    // Platform owner emails always have admin access
    if (userEmail && ADMIN_EMAILS.includes(userEmail)) {
      return next();
    }

    const dbUser = await storage.getUser(userId);
    if (!dbUser || !dbUser.isAdmin) {
      return res.status(403).json({ message: "Forbidden: Admin access required" });
    }

    return next();
  } catch (error) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
};
