/**
 * SEO MIDDLEWARE
 * 
 * Handles:
 * - Canonical URL headers for HTML responses
 * - Proper HTTP headers for SEO
 * - Safe URL normalization
 */

import { Request, Response, NextFunction } from "express";

/**
 * CANONICAL REDIRECT MAP
 * Maps legacy/alias URLs to their canonical versions
 * Format: { "/old-path": "/canonical-path" }
 * 
 * These are 301 permanent redirects for SEO consolidation.
 * Only add truly duplicate routes here - not different pages.
 */
const CANONICAL_REDIRECTS: Record<string, string> = {
  // Confirmed alias redirects only
  "/demo-showcase": "/demo",
  "/service-guy": "/service-guy-ai",
};

/**
 * Canonical redirect middleware
 * Redirects legacy/alias URLs to their canonical versions with 301
 */
export function canonicalRedirectMiddleware(req: Request, res: Response, next: NextFunction) {
  const path = req.path;
  
  // Check for exact match redirect
  if (CANONICAL_REDIRECTS[path]) {
    const query = req.url.includes("?") ? req.url.substring(req.url.indexOf("?")) : "";
    return res.redirect(301, CANONICAL_REDIRECTS[path] + query);
  }
  
  next();
}

/**
 * Check if request is for HTML content (not API, assets, etc.)
 */
function isHtmlRequest(req: Request): boolean {
  const path = req.path;
  const accept = req.headers.accept || "";
  
  // Skip API routes, static assets, sitemaps, robots
  if (
    path.startsWith("/api/") ||
    path.startsWith("/assets/") ||
    path.startsWith("/_") ||
    path.includes(".") ||
    path.includes("sitemap") ||
    path.includes("robots")
  ) {
    return false;
  }
  
  // Check if client accepts HTML
  return accept.includes("text/html") || accept.includes("*/*") || accept === "";
}

/**
 * Get canonical host dynamically based on environment and request
 */
function getCanonicalHost(req: Request): string {
  // For production, use the primary domain
  if (process.env.NODE_ENV === "production") {
    const host = req.headers.host || "";
    
    // Known production domains - return as-is
    if (host.includes("washbizhub.com") || 
        host.includes("strokerecoveryacademy.com") ||
        host.includes("hawgwash.xyz")) {
      return host;
    }
    
    // Default production domain
    return "washbizhub.com";
  }
  
  // For development/staging, use the request host
  return req.headers.host || "localhost:5000";
}

/**
 * Normalize URLs for canonical consistency:
 * - Remove trailing slashes (except root)
 * - Only for HTML requests
 */
export function canonicalUrlMiddleware(req: Request, res: Response, next: NextFunction) {
  // Only process HTML requests
  if (!isHtmlRequest(req)) {
    return next();
  }
  
  const path = req.path;
  
  // Normalize: remove trailing slash (except for root)
  if (path.length > 1 && path.endsWith("/")) {
    const normalizedPath = path.slice(0, -1);
    const query = req.url.includes("?") ? req.url.substring(req.url.indexOf("?")) : "";
    return res.redirect(301, normalizedPath + query);
  }
  
  next();
}

/**
 * Add canonical Link header for HTML responses
 * This runs after route resolution to ensure we're dealing with actual pages
 */
export function canonicalHeaderMiddleware(req: Request, res: Response, next: NextFunction) {
  // Only process HTML requests
  if (!isHtmlRequest(req)) {
    return next();
  }
  
  // Add canonical URL header
  const protocol = req.headers["x-forwarded-proto"] || (req.secure ? "https" : "http");
  const host = getCanonicalHost(req);
  const canonicalUrl = `${protocol}://${host}${req.path}`;
  
  // Add Link header for canonical (browsers/search engines use this)
  res.setHeader("Link", `<${canonicalUrl}>; rel="canonical"`);
  
  next();
}

/**
 * SEO headers middleware
 * Adds important headers for search engine optimization
 */
export function seoHeadersMiddleware(req: Request, res: Response, next: NextFunction) {
  // Only for HTML requests
  if (!isHtmlRequest(req)) {
    return next();
  }
  
  // Add security and performance headers that help SEO
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  
  // Add HSTS for HTTPS (only in production)
  if (process.env.NODE_ENV === "production") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  
  next();
}

/**
 * Register all SEO middleware
 * Note: These only apply to HTML requests, not API or static assets
 */
export function registerSeoMiddleware(app: any) {
  // Redirects must come first (before other processing)
  app.use(canonicalRedirectMiddleware);
  app.use(canonicalUrlMiddleware);
  app.use(canonicalHeaderMiddleware);
  app.use(seoHeadersMiddleware);
}
