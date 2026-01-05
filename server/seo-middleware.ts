/**
 * SEO MIDDLEWARE
 * 
 * Handles:
 * - Canonical URL normalization (trailing slashes, lowercase)
 * - Proper HTTP headers for SEO
 * - 301 redirects for duplicate content prevention
 */

import { Request, Response, NextFunction } from "express";

const CANONICAL_DOMAIN = "https://washbizhub.com";

/**
 * Normalize URLs for canonical consistency:
 * - Remove trailing slashes (except root)
 * - Lowercase paths
 * - Redirect to canonical version
 */
export function canonicalUrlMiddleware(req: Request, res: Response, next: NextFunction) {
  const url = req.url;
  const path = req.path;
  
  // Skip API routes, static assets, and sitemaps
  if (
    path.startsWith("/api/") ||
    path.startsWith("/assets/") ||
    path.includes(".") ||
    path.startsWith("/_") ||
    path.includes("sitemap") ||
    path.includes("robots")
  ) {
    return next();
  }
  
  // Normalize: remove trailing slash (except for root)
  if (path.length > 1 && path.endsWith("/")) {
    const normalizedPath = path.slice(0, -1);
    const query = req.url.includes("?") ? req.url.substring(req.url.indexOf("?")) : "";
    return res.redirect(301, normalizedPath + query);
  }
  
  // Add canonical URL header
  const protocol = req.headers["x-forwarded-proto"] || "https";
  const host = "washbizhub.com";
  const canonicalUrl = `${protocol}://${host}${path}`;
  res.setHeader("Link", `<${canonicalUrl}>; rel="canonical"`);
  
  next();
}

/**
 * SEO headers middleware
 * Adds important headers for search engine optimization
 */
export function seoHeadersMiddleware(req: Request, res: Response, next: NextFunction) {
  const path = req.path;
  
  // Skip API routes
  if (path.startsWith("/api/")) {
    return next();
  }
  
  // Add security and performance headers that help SEO
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  
  // Add HSTS for HTTPS
  res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  
  next();
}

/**
 * Known redirects for URL consolidation
 * Maps old/duplicate URLs to canonical versions
 */
const URL_REDIRECTS: Record<string, string> = {
  // Duplicate pages
  "/cleanbi-tool": "/cleanbi-explorer",
  "/cleanbi-calculator": "/cleanbi-explorer",
  "/home": "/",
  "/index": "/",
  "/main": "/",
  
  // Equipment pages consolidation
  "/equipment-financing": "/equipment-funding",
  "/equipment-finance": "/equipment-funding",
  "/laundromat-equipment": "/equipment",
  
  // Funding consolidation
  "/financing": "/funding",
  "/loans": "/funding",
  "/sba-loan": "/sba-loans",
  
  // Marketplace consolidation  
  "/listings": "/laundromat-listings",
  "/buy": "/buy-laundromat",
  "/sell": "/sell-your-laundromat",
  
  // Calculator consolidation
  "/calculator": "/calculators-suite",
  "/tools": "/calculators-suite",
  
  // Info pages
  "/about": "/about-us",
  "/privacy": "/privacy-policy",
  "/terms": "/terms-of-service",
  
  // Blog consolidation
  "/blogs": "/blog",
  "/articles": "/blog",
  "/news": "/blog",
};

/**
 * URL redirect middleware for consolidating duplicate content
 */
export function urlRedirectMiddleware(req: Request, res: Response, next: NextFunction) {
  const path = req.path.toLowerCase();
  
  // Check for known redirects
  const redirect = URL_REDIRECTS[path];
  if (redirect) {
    const query = req.url.includes("?") ? req.url.substring(req.url.indexOf("?")) : "";
    return res.redirect(301, redirect + query);
  }
  
  next();
}

/**
 * 404 detection middleware for better soft 404 handling
 * This runs AFTER routes but BEFORE the catch-all SPA handler
 */
export function detectSoft404Middleware(req: Request, res: Response, next: NextFunction) {
  // Track original status for soft 404 detection
  const originalJson = res.json.bind(res);
  
  res.json = function(data: any) {
    // If API returns null or empty for detail endpoints, it's likely a soft 404
    if (
      req.path.match(/\/api\/(blog|listings|courses|resources|vendors)\/[^/]+$/) &&
      (data === null || data === undefined || (data.error && data.error.includes("not found")))
    ) {
      res.status(404);
    }
    return originalJson(data);
  };
  
  next();
}

/**
 * Register all SEO middleware
 */
export function registerSeoMiddleware(app: any) {
  app.use(urlRedirectMiddleware);
  app.use(canonicalUrlMiddleware);
  app.use(seoHeadersMiddleware);
  app.use(detectSoft404Middleware);
}
