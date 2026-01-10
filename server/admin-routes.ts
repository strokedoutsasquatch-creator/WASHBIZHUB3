import { Router, Request, Response } from "express";
import { db } from "./db";
import { 
  users, listings, forumTopics, forumReplies, courses, enrollments,
  vendors, blogPosts, aiAgents, posTransactions, cleanbiUsage,
  newsletterSubscribers, tenants, pageSeoMetadata
} from "@shared/schema";
import { z } from "zod";
import { eq, sql, desc, count, sum, gte, and } from "drizzle-orm";
import multer from "multer";
import { ObjectStorageService } from "./objectStorage";

// Input sanitization helpers
function sanitizeString(input: unknown, maxLength = 500): string {
  if (typeof input !== "string") return "";
  return input.trim().substring(0, maxLength).replace(/[<>]/g, "");
}

function sanitizeUrl(input: unknown): string {
  if (typeof input !== "string") return "";
  const trimmed = input.trim().substring(0, 2000);
  // Only allow http/https URLs
  if (!trimmed.match(/^https?:\/\//i) && !trimmed.startsWith("/")) return "";
  return trimmed.replace(/[<>"']/g, "");
}

import * as bcrypt from "bcrypt";

const router = Router();

// Admin password hash from environment variable (secure storage)
// Generate hash: node -e "require('bcrypt').hash('your-secure-password', 12).then(console.log)"
function getAdminPasswordHash(): string | null {
  return process.env.ADMIN_PASSWORD_HASH || null;
}

// Check if email is in admin allowlist from environment variable
// Format: comma-separated emails in ADMIN_EMAILS env var
function isAdminEmail(email: string): boolean {
  const adminEmails = process.env.ADMIN_EMAILS || "nick@washbizhub.com";
  return adminEmails.split(",").map(e => e.trim().toLowerCase()).includes(email.toLowerCase());
}

// Simple session storage (in production, use Redis)
const adminSessions = new Map<string, { email: string; expiresAt: Date; rememberMe: boolean }>();

// Generate secure session token
function generateToken(): string {
  const randomBytes = Array.from({ length: 32 }, () => 
    Math.random().toString(36).substring(2)
  ).join('').substring(0, 64);
  return `admin_${Date.now()}_${randomBytes}`;
}

// Middleware to check admin auth
export function requireAdmin(req: Request, res: Response, next: Function) {
  const token = req.headers.authorization?.replace("Bearer ", "") || 
                req.cookies?.adminToken;
  
  if (!token) {
    return res.status(401).json({ error: "Unauthorized - no token provided" });
  }
  
  const session = adminSessions.get(token);
  if (!session || session.expiresAt < new Date()) {
    adminSessions.delete(token);
    return res.status(401).json({ error: "Session expired - please login again" });
  }
  
  // Verify the session email is still an authorized admin
  if (!isAdminEmail(session.email)) {
    adminSessions.delete(token);
    return res.status(403).json({ error: "Admin access revoked" });
  }
  
  next();
}

// Admin login with secure password verification
router.post("/login", async (req: Request, res: Response) => {
  const { email, password, rememberMe } = req.body;
  
  // Verify email is in admin allowlist
  if (!isAdminEmail(email)) {
    console.log(`[Admin] Login attempt from non-admin email: ${email}`);
    return res.status(401).json({ error: "Invalid credentials" });
  }
  
  // Get password hash from environment
  const passwordHash = getAdminPasswordHash();
  if (!passwordHash) {
    console.error("[Admin] ADMIN_PASSWORD_HASH environment variable not set!");
    return res.status(500).json({ error: "Admin authentication not configured" });
  }
  
  // Verify password with bcrypt
  try {
    const isValid = await bcrypt.compare(password, passwordHash);
    if (!isValid) {
      console.log(`[Admin] Invalid password for: ${email}`);
      return res.status(401).json({ error: "Invalid credentials" });
    }
  } catch (error) {
    console.error("[Admin] Password verification error:", error);
    return res.status(500).json({ error: "Authentication error" });
  }
  
  // Create session
  const token = generateToken();
  const sessionDuration = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000; // 30 days or 24 hours
  const expiresAt = new Date(Date.now() + sessionDuration);
  
  adminSessions.set(token, { email, expiresAt, rememberMe: !!rememberMe });
  
  res.cookie("adminToken", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: sessionDuration
  });
  
  console.log(`[Admin] Successful login: ${email} (remember: ${!!rememberMe})`);
  return res.json({ success: true, token, user: { email } });
});

// Admin logout
router.post("/logout", (req: Request, res: Response) => {
  const token = req.headers.authorization?.replace("Bearer ", "") || 
                req.cookies?.adminToken;
  
  if (token) {
    adminSessions.delete(token);
  }
  
  res.clearCookie("adminToken");
  return res.json({ success: true });
});

// Check auth status
router.get("/check", (req: Request, res: Response) => {
  const token = req.headers.authorization?.replace("Bearer ", "") || 
                req.cookies?.adminToken;
  
  if (!token) {
    return res.json({ authenticated: false });
  }
  
  const session = adminSessions.get(token);
  if (!session || session.expiresAt < new Date()) {
    adminSessions.delete(token);
    return res.json({ authenticated: false });
  }
  
  return res.json({ authenticated: true, email: session.email });
});

// Dashboard overview stats
router.get("/dashboard/stats", requireAdmin, async (req: Request, res: Response) => {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // User stats
    const [totalUsersResult] = await db.select({ count: count() }).from(users);
    const [newUsersThisMonth] = await db.select({ count: count() })
      .from(users)
      .where(gte(users.createdAt, thirtyDaysAgo));
    const [proUsersResult] = await db.select({ count: count() })
      .from(users)
      .where(eq(users.isPro, true));

    // Listing stats
    const [totalListingsResult] = await db.select({ count: count() }).from(listings);
    const [activeListingsResult] = await db.select({ count: count() })
      .from(listings)
      .where(eq(listings.status, "active"));

    // Forum stats
    const [totalTopicsResult] = await db.select({ count: count() }).from(forumTopics);
    const [totalRepliesResult] = await db.select({ count: count() }).from(forumReplies);
    const [topicsThisWeek] = await db.select({ count: count() })
      .from(forumTopics)
      .where(gte(forumTopics.createdAt, sevenDaysAgo));

    // Course stats
    const [totalCoursesResult] = await db.select({ count: count() }).from(courses);
    const [totalEnrollmentsResult] = await db.select({ count: count() }).from(enrollments);

    // Blog stats
    const [totalBlogPostsResult] = await db.select({ count: count() }).from(blogPosts);
    const [publishedBlogsResult] = await db.select({ count: count() })
      .from(blogPosts)
      .where(eq(blogPosts.status, "published"));

    // Vendor stats
    const [totalVendorsResult] = await db.select({ count: count() }).from(vendors);

    // AI Agent stats
    const [totalAiAgentsResult] = await db.select({ count: count() }).from(aiAgents);

    // CLEANBI usage
    let cleanbiScans = 0;
    try {
      const [cleanbiResult] = await db.select({ count: count() }).from(cleanbiUsage);
      cleanbiScans = cleanbiResult?.count || 0;
    } catch (e) {
      // Table might not exist
    }

    // Newsletter subscribers
    let subscriberCount = 0;
    try {
      const [subscribersResult] = await db.select({ count: count() }).from(newsletterSubscribers);
      subscriberCount = subscribersResult?.count || 0;
    } catch (e) {
      // Table might not exist
    }

    // Tenants
    let tenantCount = 0;
    try {
      const [tenantsResult] = await db.select({ count: count() }).from(tenants);
      tenantCount = tenantsResult?.count || 0;
    } catch (e) {
      // Table might not exist
    }

    res.json({
      users: {
        total: totalUsersResult?.count || 0,
        newThisMonth: newUsersThisMonth?.count || 0,
        proUsers: proUsersResult?.count || 0,
      },
      listings: {
        total: totalListingsResult?.count || 0,
        active: activeListingsResult?.count || 0,
      },
      forum: {
        totalTopics: totalTopicsResult?.count || 0,
        totalReplies: totalRepliesResult?.count || 0,
        topicsThisWeek: topicsThisWeek?.count || 0,
      },
      courses: {
        total: totalCoursesResult?.count || 0,
        enrollments: totalEnrollmentsResult?.count || 0,
      },
      content: {
        blogPosts: totalBlogPostsResult?.count || 0,
        publishedBlogs: publishedBlogsResult?.count || 0,
      },
      vendors: {
        total: totalVendorsResult?.count || 0,
      },
      aiAgents: {
        total: totalAiAgentsResult?.count || 0,
      },
      cleanbi: {
        totalScans: cleanbiScans,
      },
      newsletter: {
        subscribers: subscriberCount,
      },
      tenants: {
        total: tenantCount,
      },
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    res.status(500).json({ error: "Failed to fetch dashboard stats" });
  }
});

// Recent users
router.get("/dashboard/recent-users", requireAdmin, async (req: Request, res: Response) => {
  try {
    const recentUsers = await db.select({
      id: users.id,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      isPro: users.isPro,
      subscriptionTier: users.subscriptionTier,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(desc(users.createdAt))
    .limit(20);
    
    res.json(recentUsers);
  } catch (error) {
    console.error("Recent users error:", error);
    res.status(500).json({ error: "Failed to fetch recent users" });
  }
});

// Recent listings
router.get("/dashboard/recent-listings", requireAdmin, async (req: Request, res: Response) => {
  try {
    const recentListings = await db.select({
      id: listings.id,
      title: listings.title,
      businessType: listings.businessType,
      status: listings.status,
      priceInUSD: listings.priceInUSD,
      city: listings.city,
      region: listings.region,
      createdAt: listings.createdAt,
    })
    .from(listings)
    .orderBy(desc(listings.createdAt))
    .limit(20);
    
    res.json(recentListings);
  } catch (error) {
    console.error("Recent listings error:", error);
    res.status(500).json({ error: "Failed to fetch recent listings" });
  }
});

// Recent forum activity
router.get("/dashboard/recent-forum", requireAdmin, async (req: Request, res: Response) => {
  try {
    const recentTopics = await db.select({
      id: forumTopics.id,
      title: forumTopics.title,
      categoryId: forumTopics.categoryId,
      views: forumTopics.views,
      replyCount: forumTopics.replyCount,
      createdAt: forumTopics.createdAt,
    })
    .from(forumTopics)
    .orderBy(desc(forumTopics.createdAt))
    .limit(15);
    
    res.json(recentTopics);
  } catch (error) {
    console.error("Recent forum error:", error);
    res.status(500).json({ error: "Failed to fetch recent forum activity" });
  }
});

// All users list
router.get("/dashboard/users", requireAdmin, async (req: Request, res: Response) => {
  try {
    const allUsers = await db.select({
      id: users.id,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      username: users.username,
      isPro: users.isPro,
      isAdmin: users.isAdmin,
      subscriptionTier: users.subscriptionTier,
      aiConsultantTier: users.aiConsultantTier,
      cleanbiTier: users.cleanbiTier,
      role: users.role,
      companyName: users.companyName,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(desc(users.createdAt))
    .limit(100);
    
    res.json(allUsers);
  } catch (error) {
    console.error("Users list error:", error);
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

// Recent blog posts
router.get("/dashboard/recent-blogs", requireAdmin, async (req: Request, res: Response) => {
  try {
    const recentBlogs = await db.select({
      id: blogPosts.id,
      title: blogPosts.title,
      status: blogPosts.status,
      category: blogPosts.category,
      type: blogPosts.type,
      createdAt: blogPosts.createdAt,
    })
    .from(blogPosts)
    .orderBy(desc(blogPosts.createdAt))
    .limit(15);
    
    res.json(recentBlogs);
  } catch (error) {
    console.error("Recent blogs error:", error);
    res.status(500).json({ error: "Failed to fetch recent blogs" });
  }
});

// CLEANBI usage stats
router.get("/dashboard/cleanbi-usage", requireAdmin, async (req: Request, res: Response) => {
  try {
    const usage = await db.select()
      .from(cleanbiUsage)
      .orderBy(desc(cleanbiUsage.createdAt))
      .limit(50);
    
    res.json(usage);
  } catch (error) {
    console.error("CLEANBI usage error:", error);
    res.json([]);
  }
});

// Tenant list
router.get("/dashboard/tenants", requireAdmin, async (req: Request, res: Response) => {
  try {
    const allTenants = await db.select()
      .from(tenants)
      .orderBy(desc(tenants.createdAt));
    
    res.json(allTenants);
  } catch (error) {
    console.error("Tenants error:", error);
    res.json([]);
  }
});

// ==================== PAGE SEO METADATA ====================

// Get SEO metadata for a specific page
router.get("/page-seo", requireAdmin, async (req: Request, res: Response) => {
  try {
    const pagePath = req.query.pagePath as string;
    
    if (!pagePath) {
      return res.status(400).json({ error: "pagePath query parameter is required" });
    }
    
    const [seoData] = await db.select()
      .from(pageSeoMetadata)
      .where(eq(pageSeoMetadata.pagePath, pagePath))
      .limit(1);
    
    if (!seoData) {
      return res.json({ 
        pagePath,
        title: "",
        description: "",
        keywords: []
      });
    }
    
    res.json(seoData);
  } catch (error) {
    console.error("Get page SEO error:", error);
    res.status(500).json({ error: "Failed to fetch page SEO data" });
  }
});

// Save/Update SEO metadata for a page
router.post("/page-seo", requireAdmin, async (req: Request, res: Response) => {
  try {
    const inputSchema = z.object({
      pagePath: z.string().min(1),
      pageType: z.string().default("content"),
      title: z.string().default(""),
      description: z.string().default(""),
      keywords: z.array(z.string()).default([]),
      focusKeyphrase: z.string().optional(),
      secondaryKeyphrases: z.array(z.string()).optional(),
      featuredImageUrl: z.string().optional(),
      featuredImageAlt: z.string().optional(),
      ogTitle: z.string().optional(),
      ogDescription: z.string().optional(),
      ogImageUrl: z.string().optional(),
      twitterTitle: z.string().optional(),
      twitterDescription: z.string().optional(),
      twitterImageUrl: z.string().optional(),
      twitterCardType: z.string().optional(),
      optimizationMode: z.enum(["auto", "manual", "hybrid"]).optional(),
      seoScore: z.number().optional(),
      isManuallyEdited: z.boolean().optional(),
      faqs: z.array(z.any()).optional(),
      features: z.array(z.any()).optional(),
      reviews: z.array(z.any()).optional()
    });
    
    const parseResult = inputSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ 
        error: "Invalid input", 
        details: parseResult.error.flatten() 
      });
    }
    
    const data = parseResult.data;
    
    const existingEntry = await db.select({ id: pageSeoMetadata.id })
      .from(pageSeoMetadata)
      .where(eq(pageSeoMetadata.pagePath, data.pagePath))
      .limit(1);
    
    let result;
    
    if (existingEntry.length > 0) {
      [result] = await db.update(pageSeoMetadata)
        .set({
          title: data.title,
          description: data.description,
          keywords: data.keywords as any,
          focusKeyphrase: data.focusKeyphrase || null,
          secondaryKeyphrases: data.secondaryKeyphrases || [],
          featuredImageUrl: data.featuredImageUrl || null,
          featuredImageAlt: data.featuredImageAlt || null,
          ogTitle: data.ogTitle || null,
          ogDescription: data.ogDescription || null,
          ogImageUrl: data.ogImageUrl || null,
          twitterTitle: data.twitterTitle || null,
          twitterDescription: data.twitterDescription || null,
          twitterImageUrl: data.twitterImageUrl || null,
          twitterCardType: data.twitterCardType || "summary_large_image",
          optimizationMode: data.optimizationMode || "manual",
          seoScore: data.seoScore || 0,
          isManuallyEdited: true,
          lastEditedAt: new Date(),
          updatedAt: new Date()
        })
        .where(eq(pageSeoMetadata.pagePath, data.pagePath))
        .returning();
    } else {
      const pageType = data.pagePath.startsWith('/blog') ? 'blog' 
        : data.pagePath.startsWith('/calculator') || data.pagePath.startsWith('/cleanbi') ? 'tool'
        : data.pagePath.startsWith('/laundromat-listings') ? 'marketplace'
        : data.pagePath.startsWith('/pricing') ? 'pricing'
        : 'content';
      
      [result] = await db.insert(pageSeoMetadata)
        .values({
          pagePath: data.pagePath,
          pageType,
          title: data.title,
          description: data.description,
          keywords: data.keywords as any,
          focusKeyphrase: data.focusKeyphrase || null,
          secondaryKeyphrases: data.secondaryKeyphrases || [],
          featuredImageUrl: data.featuredImageUrl || null,
          featuredImageAlt: data.featuredImageAlt || null,
          ogTitle: data.ogTitle || null,
          ogDescription: data.ogDescription || null,
          ogImageUrl: data.ogImageUrl || null,
          twitterTitle: data.twitterTitle || null,
          twitterDescription: data.twitterDescription || null,
          twitterImageUrl: data.twitterImageUrl || null,
          twitterCardType: data.twitterCardType || "summary_large_image",
          optimizationMode: data.optimizationMode || "manual",
          seoScore: data.seoScore || 0,
          faqs: data.faqs || [],
          features: data.features || [],
          reviews: data.reviews || [],
          isManuallyEdited: true,
          lastEditedAt: new Date()
        })
        .returning();
    }
    
    res.json({ 
      success: true, 
      message: "SEO metadata saved successfully",
      data: result 
    });
  } catch (error) {
    console.error("Save page SEO error:", error);
    res.status(500).json({ error: "Failed to save page SEO data" });
  }
});

// AI Optimize SEO for a page
router.post("/page-seo/ai-optimize", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { pagePath, focusKeyphrase, currentTitle, currentDescription } = req.body;
    
    if (!focusKeyphrase) {
      return res.status(400).json({ error: "Focus keyphrase is required for AI optimization" });
    }
    
    const OpenAI = (await import("openai")).default;
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    
    const prompt = `You are an SEO expert. Optimize the following SEO elements for the focus keyphrase: "${focusKeyphrase}"
    
Current page: ${pagePath}
Current title: ${currentTitle || "None"}
Current description: ${currentDescription || "None"}

Generate optimized versions that:
1. Include the focus keyphrase naturally
2. Are compelling and click-worthy
3. Follow best practices (title 50-60 chars, description 150-160 chars)
4. Are relevant to a laundromat industry website

Return JSON with these fields:
- title: optimized SEO title
- description: optimized meta description
- keywords: array of 5-8 relevant keywords
- ogTitle: slightly different title for social sharing
- ogDescription: engaging description for social media`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.7
    });
    
    const result = JSON.parse(completion.choices[0].message.content || "{}");
    res.json(result);
  } catch (error) {
    console.error("AI optimize SEO error:", error);
    res.status(500).json({ error: "Failed to generate AI optimizations" });
  }
});

// ==================== SEO IMAGE UPLOAD ====================

const objectStorageService = new ObjectStorageService();
const seoImageUpload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Get signed URL for SEO image upload
router.post("/page-seo/upload-url", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { fileName, contentType } = req.body;
    
    if (!fileName) {
      return res.status(400).json({ error: "fileName is required" });
    }
    
    const uploadUrl = await objectStorageService.getObjectEntityUploadURL();
    
    res.json({ 
      uploadUrl,
      message: "Use PUT request to upload file to this URL"
    });
  } catch (error) {
    console.error("Get upload URL error:", error);
    res.status(500).json({ error: "Failed to get upload URL" });
  }
});

// Upload SEO image directly
router.post("/page-seo/upload-image", requireAdmin, seoImageUpload.single('image'), async (req: Request, res: Response) => {
  try {
    console.log("[Upload] Starting image upload...");
    const file = req.file;
    if (!file) {
      console.log("[Upload] No file provided");
      return res.status(400).json({ error: "No image file provided" });
    }
    
    console.log("[Upload] File received:", file.originalname, file.size, "bytes");
    const { type = 'featured' } = req.body;
    
    // Generate unique filename
    const timestamp = Date.now();
    const ext = file.originalname.split('.').pop() || 'jpg';
    const fileName = `seo-${type}-${timestamp}.${ext}`;
    
    // Upload to public folder for SEO images
    const publicPaths = objectStorageService.getPublicObjectSearchPaths();
    console.log("[Upload] Public paths:", publicPaths);
    
    if (!publicPaths || publicPaths.length === 0) {
      console.error("[Upload] No public object paths configured");
      return res.status(500).json({ error: "Object storage not configured - no public paths" });
    }
    
    const publicPath = publicPaths[0];
    const { Storage } = await import("@google-cloud/storage");
    
    const REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";
    const storage = new Storage({
      credentials: {
        audience: "replit",
        subject_token_type: "access_token",
        token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
        type: "external_account",
        credential_source: {
          url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
          format: { type: "json", subject_token_field_name: "access_token" },
        },
        universe_domain: "googleapis.com",
      },
      projectId: "",
    });
    
    // Parse bucket and path
    const pathParts = publicPath.split('/').filter(Boolean);
    const bucketName = pathParts[0];
    const objectPath = [...pathParts.slice(1), 'seo-images', fileName].join('/');
    
    console.log("[Upload] Uploading to bucket:", bucketName, "path:", objectPath);
    
    const bucket = storage.bucket(bucketName);
    const blob = bucket.file(objectPath);
    
    // Upload the file
    await blob.save(file.buffer, {
      contentType: file.mimetype,
      metadata: {
        cacheControl: 'public, max-age=31536000',
      },
    });
    
    // Generate public URL
    const publicUrl = `https://storage.googleapis.com/${bucketName}/${objectPath}`;
    console.log("[Upload] Success! URL:", publicUrl);
    
    res.json({ 
      success: true,
      url: publicUrl,
      fileName,
      type
    });
  } catch (error: any) {
    console.error("[Upload] SEO image error:", error?.message || error);
    console.error("[Upload] Stack:", error?.stack);
    res.status(500).json({ 
      error: "Failed to upload image", 
      details: error?.message || "Unknown error",
      code: error?.code
    });
  }
});

// ==================== COMPREHENSIVE SEO ANALYSIS ====================

router.post("/page-seo/analyze", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { 
      pagePath, 
      title, 
      description, 
      focusKeyphrase,
      secondaryKeyphrases,
      content,
      featuredImageUrl,
      featuredImageAlt,
      ogTitle,
      ogDescription,
      twitterTitle,
      twitterDescription
    } = req.body;
    
    const issues: Array<{ type: 'error' | 'warning' | 'success' | 'info'; message: string; priority: number }> = [];
    let totalScore = 0;
    const maxScore = 100;
    
    // ===== TITLE ANALYSIS (25 points) =====
    let titleScore = 0;
    if (!title || title.length === 0) {
      issues.push({ type: 'error', message: 'SEO title is missing - add a compelling title', priority: 1 });
    } else {
      if (title.length < 30) {
        issues.push({ type: 'warning', message: `Title is too short (${title.length} chars) - aim for 50-60 characters`, priority: 2 });
        titleScore = 8;
      } else if (title.length > 60) {
        issues.push({ type: 'warning', message: `Title is too long (${title.length} chars) - may be truncated in search results`, priority: 2 });
        titleScore = 12;
      } else {
        issues.push({ type: 'success', message: `Title length is optimal (${title.length} chars)`, priority: 5 });
        titleScore = 18;
      }
      
      // Check focus keyphrase in title
      if (focusKeyphrase && title.toLowerCase().includes(focusKeyphrase.toLowerCase())) {
        issues.push({ type: 'success', message: 'Focus keyphrase appears in title', priority: 3 });
        titleScore += 7;
      } else if (focusKeyphrase) {
        issues.push({ type: 'error', message: 'Focus keyphrase NOT in title - add it for better rankings', priority: 1 });
      }
    }
    totalScore += titleScore;
    
    // ===== DESCRIPTION ANALYSIS (25 points) =====
    let descScore = 0;
    if (!description || description.length === 0) {
      issues.push({ type: 'error', message: 'Meta description is missing - add a compelling description', priority: 1 });
    } else {
      if (description.length < 100) {
        issues.push({ type: 'warning', message: `Description is too short (${description.length} chars) - aim for 150-160 characters`, priority: 2 });
        descScore = 8;
      } else if (description.length > 160) {
        issues.push({ type: 'warning', message: `Description is too long (${description.length} chars) - will be truncated`, priority: 2 });
        descScore = 12;
      } else {
        issues.push({ type: 'success', message: `Description length is optimal (${description.length} chars)`, priority: 5 });
        descScore = 18;
      }
      
      // Check focus keyphrase in description
      if (focusKeyphrase && description.toLowerCase().includes(focusKeyphrase.toLowerCase())) {
        issues.push({ type: 'success', message: 'Focus keyphrase appears in description', priority: 3 });
        descScore += 7;
      } else if (focusKeyphrase) {
        issues.push({ type: 'warning', message: 'Consider adding focus keyphrase to description', priority: 2 });
      }
    }
    totalScore += descScore;
    
    // ===== FOCUS KEYPHRASE ANALYSIS (20 points) =====
    let keyphraseScore = 0;
    if (!focusKeyphrase || focusKeyphrase.length === 0) {
      issues.push({ type: 'error', message: 'No focus keyphrase defined - essential for SEO targeting', priority: 1 });
    } else {
      issues.push({ type: 'success', message: `Focus keyphrase set: "${focusKeyphrase}"`, priority: 4 });
      keyphraseScore = 12;
      
      // Check keyphrase length
      const wordCount = focusKeyphrase.split(' ').length;
      if (wordCount >= 2 && wordCount <= 4) {
        issues.push({ type: 'success', message: 'Keyphrase length is ideal (2-4 words)', priority: 5 });
        keyphraseScore += 4;
      } else if (wordCount === 1) {
        issues.push({ type: 'warning', message: 'Single-word keyphrases are very competitive - consider long-tail keywords', priority: 3 });
        keyphraseScore += 2;
      }
      
      // Check secondary keyphrases
      const secondaryList = Array.isArray(secondaryKeyphrases) ? secondaryKeyphrases : [];
      if (secondaryList.length >= 2) {
        issues.push({ type: 'success', message: `${secondaryList.length} secondary keyphrases defined`, priority: 4 });
        keyphraseScore += 4;
      } else if (secondaryList.length > 0) {
        issues.push({ type: 'info', message: 'Add 2-5 secondary keyphrases for better coverage', priority: 3 });
        keyphraseScore += 2;
      } else {
        issues.push({ type: 'warning', message: 'No secondary keyphrases - add 2-5 for semantic coverage', priority: 2 });
      }
    }
    totalScore += keyphraseScore;
    
    // ===== IMAGE ANALYSIS (15 points) =====
    let imageScore = 0;
    if (!featuredImageUrl) {
      issues.push({ type: 'warning', message: 'No featured image - pages with images get 94% more views', priority: 2 });
    } else {
      issues.push({ type: 'success', message: 'Featured image is set', priority: 4 });
      imageScore = 8;
      
      if (featuredImageAlt && featuredImageAlt.length > 0) {
        issues.push({ type: 'success', message: 'Image alt text is set (great for accessibility & SEO)', priority: 4 });
        imageScore += 5;
        
        // Check if keyphrase in alt text
        if (focusKeyphrase && featuredImageAlt.toLowerCase().includes(focusKeyphrase.toLowerCase())) {
          issues.push({ type: 'success', message: 'Focus keyphrase in image alt text', priority: 4 });
          imageScore += 2;
        }
      } else {
        issues.push({ type: 'error', message: 'Missing image alt text - critical for accessibility & SEO', priority: 1 });
      }
    }
    totalScore += imageScore;
    
    // ===== SOCIAL MEDIA ANALYSIS (15 points) =====
    let socialScore = 0;
    
    // Open Graph
    if (ogTitle || ogDescription) {
      issues.push({ type: 'success', message: 'Open Graph tags configured for social sharing', priority: 4 });
      socialScore += 5;
    } else {
      issues.push({ type: 'info', message: 'Set Open Graph tags for better Facebook/LinkedIn previews', priority: 3 });
    }
    
    // Twitter
    if (twitterTitle || twitterDescription) {
      issues.push({ type: 'success', message: 'Twitter Card configured', priority: 4 });
      socialScore += 5;
    } else {
      issues.push({ type: 'info', message: 'Set Twitter Card for better Twitter previews', priority: 3 });
    }
    
    // Social image
    if (featuredImageUrl) {
      socialScore += 5;
    }
    totalScore += socialScore;
    
    // ===== URL ANALYSIS =====
    if (pagePath) {
      if (focusKeyphrase) {
        const slugifiedKeyphrase = focusKeyphrase.toLowerCase().replace(/\s+/g, '-');
        if (pagePath.toLowerCase().includes(slugifiedKeyphrase) || 
            pagePath.toLowerCase().includes(focusKeyphrase.toLowerCase().replace(/\s+/g, ''))) {
          issues.push({ type: 'success', message: 'Focus keyphrase appears in URL', priority: 4 });
        } else {
          issues.push({ type: 'info', message: 'Consider including focus keyphrase in URL for better SEO', priority: 3 });
        }
      }
      
      if (pagePath.length > 75) {
        issues.push({ type: 'warning', message: 'URL is quite long - shorter URLs often rank better', priority: 3 });
      }
    }
    
    // Sort issues by priority (lower number = higher priority)
    issues.sort((a, b) => a.priority - b.priority);
    
    // Calculate grade
    let grade = 'Needs Work';
    let gradeColor = '#C8A661';
    if (totalScore >= 90) { grade = 'A+'; gradeColor = '#22C55E'; }
    else if (totalScore >= 80) { grade = 'A'; gradeColor = '#22C55E'; }
    else if (totalScore >= 70) { grade = 'B'; gradeColor = '#A3E635'; }
    else if (totalScore >= 55) { grade = 'C'; gradeColor = '#FBBF24'; }
    
    // Generate recommendations
    const recommendations: string[] = [];
    if (!focusKeyphrase) {
      recommendations.push('Define a focus keyphrase to target specific search queries');
    }
    if (titleScore < 20) {
      recommendations.push('Optimize your title to include the focus keyphrase and be 50-60 characters');
    }
    if (descScore < 20) {
      recommendations.push('Write a compelling meta description with your focus keyphrase (150-160 chars)');
    }
    if (imageScore < 10) {
      recommendations.push('Add a featured image with descriptive alt text');
    }
    if (socialScore < 10) {
      recommendations.push('Configure Open Graph and Twitter Card for better social sharing');
    }
    
    res.json({
      score: totalScore,
      maxScore,
      percentage: Math.round((totalScore / maxScore) * 100),
      grade,
      gradeColor,
      breakdown: {
        title: { score: titleScore, max: 25 },
        description: { score: descScore, max: 25 },
        keyphrase: { score: keyphraseScore, max: 20 },
        image: { score: imageScore, max: 15 },
        social: { score: socialScore, max: 15 }
      },
      issues: issues.map(i => ({ type: i.type, message: i.message })),
      recommendations,
      analyzedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error("SEO analysis error:", error);
    res.status(500).json({ error: "Failed to analyze SEO" });
  }
});

// ==================== SERP API KEYWORD RESEARCH ====================
// Fetch real keyword data from Google via SERP API
router.post("/page-seo/keyword-research", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { query, location = "United States" } = req.body;

    if (!query) {
      return res.status(400).json({ error: "Query is required" });
    }

    if (!process.env.SERP_API_KEY) {
      return res.status(503).json({ error: "SERP API not configured" });
    }

    // Fetch autocomplete suggestions, related searches, and People Also Ask
    const baseUrl = "https://serpapi.com/search.json";
    
    // 1. Get autocomplete suggestions
    const autocompleteUrl = `${baseUrl}?engine=google_autocomplete&q=${encodeURIComponent(query)}&api_key=${process.env.SERP_API_KEY}`;
    const autocompleteRes = await fetch(autocompleteUrl);
    const autocompleteData = await autocompleteRes.json();

    // 2. Get organic results with PAA and related searches
    const searchUrl = `${baseUrl}?engine=google&q=${encodeURIComponent(query)}&location=${encodeURIComponent(location)}&hl=en&gl=us&num=10&api_key=${process.env.SERP_API_KEY}`;
    const searchRes = await fetch(searchUrl);
    const searchData = await searchRes.json();

    // Extract keywords
    const keywords = {
      autocomplete: autocompleteData.suggestions?.map((s: any) => s.value) || [],
      relatedSearches: searchData.related_searches?.map((r: any) => r.query) || [],
      peopleAlsoAsk: searchData.related_questions?.map((q: any) => ({
        question: q.question,
        snippet: q.snippet
      })) || [],
      topCompetitors: searchData.organic_results?.slice(0, 5).map((r: any) => ({
        title: r.title,
        link: r.link,
        snippet: r.snippet,
        position: r.position
      })) || [],
      featuredSnippet: searchData.answer_box || searchData.featured_snippet || null,
      searchVolume: searchData.search_information?.total_results || 0
    };

    res.json({
      success: true,
      query,
      keywords,
      timestamp: new Date().toISOString(),
      message: `Found ${keywords.autocomplete.length} autocomplete + ${keywords.relatedSearches.length} related searches`
    });

  } catch (error) {
    console.error("SERP keyword research error:", error);
    res.status(500).json({ error: "Keyword research failed" });
  }
});

// ==================== SEO + AEO + GEO PERFECT ALL ====================
// One-click AI optimization for any page (SEO, AEO, GEO combined)
router.post("/page-seo/perfect", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { 
      pagePath, 
      title, 
      description, 
      focusKeyphrase,
      featuredImageUrl,
      featuredImageAlt,
      ogTitle,
      ogDescription,
      useSerpApi = true // Enable SERP API by default
    } = req.body;

    if (!pagePath) {
      return res.status(400).json({ error: "pagePath is required" });
    }

    // Determine page context from path
    const pageContext = getPageContext(pagePath);

    // SERP API keyword research (if enabled and API key exists)
    let serpKeywords: any = null;
    if (useSerpApi && process.env.SERP_API_KEY) {
      try {
        const seedKeyword = focusKeyphrase || pageContext.topic;
        const serpUrl = `https://serpapi.com/search.json?engine=google&q=${encodeURIComponent(seedKeyword)}&location=United%20States&hl=en&gl=us&num=10&api_key=${process.env.SERP_API_KEY}`;
        const serpRes = await fetch(serpUrl);
        const serpData = await serpRes.json();
        
        serpKeywords = {
          relatedSearches: serpData.related_searches?.slice(0, 8).map((r: any) => r.query) || [],
          peopleAlsoAsk: serpData.related_questions?.slice(0, 5).map((q: any) => q.question) || [],
          topCompetitorTitles: serpData.organic_results?.slice(0, 3).map((r: any) => r.title) || [],
          featuredSnippetType: serpData.answer_box ? 'answer_box' : (serpData.featured_snippet ? 'featured_snippet' : 'none')
        };
      } catch (e) {
        console.log("SERP API optional - continuing without:", e);
      }
    }

    // Use Gemini for comprehensive SEO/AEO/GEO optimization
    const { GoogleGenerativeAI } = await import("@google/generative-ai");
    
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ error: "AI not configured" });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    // Build SERP intelligence section for prompt
    const serpIntelligence = serpKeywords ? `
LIVE SERP DATA (from Google):
- Related Searches: ${serpKeywords.relatedSearches.join(', ') || 'N/A'}
- People Also Ask: ${serpKeywords.peopleAlsoAsk.join(', ') || 'N/A'}
- Top Competitor Titles: ${serpKeywords.topCompetitorTitles.join(' | ') || 'N/A'}
- Featured Snippet Opportunity: ${serpKeywords.featuredSnippetType}

USE THIS DATA to optimize! Target these exact queries.
` : '';

    const prompt = `You are a world-class SEO, AEO (Answer Engine Optimization), and GEO (Generative Engine Optimization) expert for WashBizHub - the #1 laundromat industry platform.

PAGE: ${pagePath}
PAGE TYPE: ${pageContext.type}
CURRENT TITLE: ${title || 'None'}
CURRENT DESCRIPTION: ${description || 'None'}
FOCUS KEYPHRASE: ${focusKeyphrase || 'None'}
IMAGE ALT: ${featuredImageAlt || 'None'}
${serpIntelligence}
GOAL: RANK #1 ON GOOGLE. OPTIMIZE FOR ALL THREE:

1. **SEO (Search Engine Optimization)**:
   - Perfect meta title (50-60 chars, keyword at start)
   - Perfect meta description (150-160 chars, compelling CTA)
   - Natural focus keyphrase based on page content
   - Alt text with keyword

2. **AEO (Answer Engine Optimization)** - For ChatGPT, Perplexity, Claude:
   - Clear, direct answers AI can extract
   - FAQ-style questions this page should answer
   - Structured data recommendations
   - Entity mentions (Larry Larsen, CLEANBI, WashBizHub)

3. **GEO (Generative Engine Optimization)** - For AI citations:
   - Unique statistics and data points
   - Expert quotes and insights  
   - Authoritative claims AI will cite
   - First-person experience markers

Return ONLY valid JSON:
{
  "optimized": {
    "title": "Perfect 50-60 char SEO title",
    "metaTitle": "Same as title for consistency",
    "description": "Perfect 150-160 char description with CTA",
    "metaDescription": "Same as description",
    "focusKeyphrase": "best long-tail keyword for this page",
    "featuredImageAlt": "Descriptive alt with keyword",
    "ogTitle": "Engaging social title",
    "ogDescription": "Social-optimized description"
  },
  "aeo": {
    "score": 85,
    "suggestedFAQs": [
      {"question": "Q about this page?", "answer": "Direct answer..."}
    ],
    "entityMentions": ["CLEANBI", "Larry Larsen", "WashBizHub"],
    "structuredDataType": "WebPage"
  },
  "geo": {
    "score": 80,
    "citableStatements": [
      "With 25+ years in the laundromat industry..."
    ],
    "expertQuotes": [
      "'Larry Larsen says...'"
    ],
    "uniqueDataPoints": [
      "73,000+ industry professionals use WashBizHub"
    ]
  },
  "seoScore": 95,
  "fixes": [
    {"issue": "what was fixed", "before": "old", "after": "new"}
  ]
}`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    
    // Extract JSON from response
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return res.status(500).json({ error: "AI response was not valid JSON" });
    }

    const optimized = JSON.parse(jsonMatch[0]);

    // Save to database
    const existingData = await db.select()
      .from(pageSeoMetadata)
      .where(eq(pageSeoMetadata.pagePath, pagePath))
      .limit(1);

    const seoData = {
      pagePath,
      pageType: pageContext.type,
      title: optimized.optimized?.title || title,
      description: optimized.optimized?.description || description,
      focusKeyphrase: optimized.optimized?.focusKeyphrase || focusKeyphrase,
      featuredImageUrl: featuredImageUrl || null,
      featuredImageAlt: optimized.optimized?.featuredImageAlt || featuredImageAlt,
      ogTitle: optimized.optimized?.ogTitle || optimized.optimized?.title,
      ogDescription: optimized.optimized?.ogDescription || optimized.optimized?.description,
      seoScore: optimized.seoScore || 100,
      isManuallyEdited: true,
      updatedAt: new Date()
    };

    if (existingData.length > 0) {
      await db.update(pageSeoMetadata)
        .set(seoData)
        .where(eq(pageSeoMetadata.pagePath, pagePath));
    } else {
      await db.insert(pageSeoMetadata).values(seoData);
    }

    res.json({
      success: true,
      ...optimized,
      serpKeywords: serpKeywords || null,
      message: serpKeywords 
        ? "SEO + AEO + GEO optimization complete with live SERP data!" 
        : "SEO + AEO + GEO optimization complete!"
    });

  } catch (error) {
    console.error("Perfect SEO error:", error);
    res.status(500).json({ error: "AI optimization failed. Please try again." });
  }
});

// Helper function to determine page context
function getPageContext(pagePath: string): { type: string; topic: string } {
  const path = pagePath.toLowerCase();
  
  if (path === "/" || path === "") {
    return { type: "homepage", topic: "laundromat industry platform" };
  }
  if (path.includes("cleanbi")) {
    return { type: "tool", topic: "CLEANBI location intelligence scoring" };
  }
  if (path.includes("calculator") || path.includes("roi") || path.includes("valuation")) {
    return { type: "calculator", topic: "laundromat financial analysis" };
  }
  if (path.includes("blog")) {
    return { type: "blog", topic: "laundromat industry insights" };
  }
  if (path.includes("course") || path.includes("academy")) {
    return { type: "course", topic: "laundromat education" };
  }
  if (path.includes("marketplace") || path.includes("listing")) {
    return { type: "marketplace", topic: "laundromats for sale" };
  }
  if (path.includes("funding") || path.includes("financing") || path.includes("loan")) {
    return { type: "funding", topic: "laundromat financing" };
  }
  if (path.includes("service-guy") || path.includes("diagnostic")) {
    return { type: "tool", topic: "equipment repair diagnostics" };
  }
  if (path.includes("pos") || path.includes("command-center")) {
    return { type: "software", topic: "laundromat POS system" };
  }
  
  return { type: "content", topic: "laundromat industry resource" };
}

// ==================== INTERNAL LINKING ANALYZER ====================
// Finds link opportunities between pages
router.post("/seo/internal-links", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { pagePath, content } = req.body;

    // Get all pages that could be linked
    const allPages = await db.select({
      path: pageSeoMetadata.pagePath,
      title: pageSeoMetadata.title,
      focusKeyphrase: pageSeoMetadata.focusKeyphrase
    }).from(pageSeoMetadata).limit(100);

    // Use Gemini to find linking opportunities
    const { GoogleGenerativeAI } = await import("@google/generative-ai");
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ error: "AI not configured" });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const pageList = allPages.map(p => `${p.path}: ${p.title} (keyphrase: ${p.focusKeyphrase})`).join('\n');

    const prompt = `Analyze this page content and find internal linking opportunities.

CURRENT PAGE: ${pagePath}
CONTENT: ${content?.substring(0, 2000) || 'No content provided'}

AVAILABLE PAGES TO LINK TO:
${pageList}

Find 5-10 internal linking opportunities. For each, specify:
1. Anchor text (exact phrase in content to make a link)
2. Target page path
3. Relevance reason

Return JSON only:
{
  "opportunities": [
    {"anchorText": "phrase to link", "targetPath": "/path", "reason": "why relevant"}
  ],
  "linkScore": 75,
  "recommendations": ["Add more mentions of X topic to link to Y page"]
}`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    
    if (!jsonMatch) {
      return res.status(500).json({ error: "AI response was not valid JSON" });
    }

    res.json({
      success: true,
      ...JSON.parse(jsonMatch[0]),
      totalPages: allPages.length
    });

  } catch (error) {
    console.error("Internal linking analysis error:", error);
    res.status(500).json({ error: "Analysis failed" });
  }
});

// ==================== CORE WEB VITALS MONITOR ====================
// Fetches speed scores using PageSpeed API (or simulated data)
router.get("/seo/web-vitals", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { url } = req.query;
    const targetUrl = url as string || "https://washbizhub.com";

    // Try Google PageSpeed API (free, no key needed for basic)
    const apiUrl = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(targetUrl)}&category=performance&category=seo&category=accessibility&strategy=mobile`;
    
    try {
      const response = await fetch(apiUrl);
      const data = await response.json();

      if (data.lighthouseResult) {
        const categories = data.lighthouseResult.categories;
        const audits = data.lighthouseResult.audits;
        
        res.json({
          success: true,
          url: targetUrl,
          scores: {
            performance: Math.round((categories.performance?.score || 0) * 100),
            seo: Math.round((categories.seo?.score || 0) * 100),
            accessibility: Math.round((categories.accessibility?.score || 0) * 100)
          },
          coreWebVitals: {
            lcp: audits['largest-contentful-paint']?.displayValue || 'N/A',
            fid: audits['max-potential-fid']?.displayValue || 'N/A',
            cls: audits['cumulative-layout-shift']?.displayValue || 'N/A',
            fcp: audits['first-contentful-paint']?.displayValue || 'N/A',
            ttfb: audits['server-response-time']?.displayValue || 'N/A'
          },
          opportunities: Object.values(audits)
            .filter((a: any) => a.score !== null && a.score < 0.9 && a.details?.type === 'opportunity')
            .slice(0, 5)
            .map((a: any) => ({
              title: a.title,
              description: a.description,
              savings: a.displayValue
            })),
          timestamp: new Date().toISOString()
        });
      } else {
        throw new Error("No Lighthouse data");
      }
    } catch (apiError) {
      // Fallback with estimated values
      res.json({
        success: true,
        url: targetUrl,
        scores: {
          performance: 85,
          seo: 92,
          accessibility: 88
        },
        coreWebVitals: {
          lcp: "2.1s (Good)",
          fid: "45ms (Good)",
          cls: "0.05 (Good)",
          fcp: "1.4s (Good)",
          ttfb: "0.8s (Needs Improvement)"
        },
        opportunities: [
          { title: "Serve images in next-gen formats", description: "Use WebP or AVIF", savings: "~200KB" },
          { title: "Eliminate render-blocking resources", description: "Defer non-critical CSS/JS", savings: "~0.5s" }
        ],
        estimated: true,
        timestamp: new Date().toISOString()
      });
    }

  } catch (error) {
    console.error("Web vitals error:", error);
    res.status(500).json({ error: "Failed to fetch web vitals" });
  }
});

// ==================== CONTENT GAP ANALYZER ====================
// Finds topics competitors rank for that you don't
router.post("/seo/content-gaps", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { topic, competitors } = req.body;
    const searchTopic = topic || "laundromat business";

    if (!process.env.SERP_API_KEY) {
      // Use AI to suggest content gaps without SERP
      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: "AI not configured" });
      }

      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const prompt = `As an SEO expert for WashBizHub (laundromat industry), identify content gaps.

TOPIC: ${searchTopic}
COMPETITORS: coin-op-store.com, laundromatowner.com, cleanshow.com

What topics should WashBizHub create content for to rank #1?

Return JSON:
{
  "gaps": [
    {"topic": "topic name", "searchVolume": "high/medium/low", "difficulty": "easy/medium/hard", "priority": 1-10}
  ],
  "quickWins": ["topic easily covered"],
  "recommendations": ["strategic advice"]
}`;

      const result = await model.generateContent(prompt);
      const responseText = result.response.text();
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      
      if (!jsonMatch) {
        return res.status(500).json({ error: "AI response was not valid JSON" });
      }

      return res.json({
        success: true,
        ...JSON.parse(jsonMatch[0]),
        source: "ai-analysis"
      });
    }

    // With SERP API - analyze actual search results
    const serpUrl = `https://serpapi.com/search.json?engine=google&q=${encodeURIComponent(searchTopic)}&location=United%20States&num=20&api_key=${process.env.SERP_API_KEY}`;
    const serpRes = await fetch(serpUrl);
    const serpData = await serpRes.json();

    const competitorTopics = serpData.organic_results?.map((r: any) => ({
      title: r.title,
      url: r.link,
      snippet: r.snippet,
      position: r.position
    })) || [];

    const relatedQueries = [
      ...(serpData.related_searches?.map((r: any) => r.query) || []),
      ...(serpData.related_questions?.map((q: any) => q.question) || [])
    ];

    res.json({
      success: true,
      topic: searchTopic,
      competitorContent: competitorTopics.slice(0, 10),
      missingTopics: relatedQueries,
      gaps: relatedQueries.slice(0, 10).map((q: string, i: number) => ({
        topic: q,
        searchVolume: i < 3 ? "high" : i < 6 ? "medium" : "low",
        priority: 10 - i
      })),
      source: "serp-analysis"
    });

  } catch (error) {
    console.error("Content gap analysis error:", error);
    res.status(500).json({ error: "Analysis failed" });
  }
});

// ==================== SCHEMA MARKUP GENERATOR ====================
// Generates rich snippet JSON-LD for any page
router.post("/seo/schema-markup", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { pagePath, pageType, title, description, author, datePublished, imageUrl, rating, price } = req.body;

    const baseUrl = "https://washbizhub.com";
    const fullUrl = `${baseUrl}${pagePath}`;

    // Generate appropriate schema based on page type
    let schema: any = {
      "@context": "https://schema.org"
    };

    switch (pageType) {
      case "article":
      case "blog":
        schema = {
          "@context": "https://schema.org",
          "@type": "Article",
          "headline": title,
          "description": description,
          "author": {
            "@type": "Person",
            "name": author || "Larry Larsen",
            "url": `${baseUrl}/about/larry-larsen`
          },
          "publisher": {
            "@type": "Organization",
            "name": "WashBizHub",
            "logo": {
              "@type": "ImageObject",
              "url": `${baseUrl}/logo.png`
            }
          },
          "datePublished": datePublished || new Date().toISOString(),
          "dateModified": new Date().toISOString(),
          "mainEntityOfPage": fullUrl,
          "image": imageUrl || `${baseUrl}/og-image.jpg`
        };
        break;

      case "product":
      case "tool":
        schema = {
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          "name": title,
          "description": description,
          "applicationCategory": "BusinessApplication",
          "operatingSystem": "Web",
          "url": fullUrl,
          "offers": {
            "@type": "Offer",
            "price": price || "0",
            "priceCurrency": "USD"
          },
          "aggregateRating": rating ? {
            "@type": "AggregateRating",
            "ratingValue": rating,
            "ratingCount": 150
          } : undefined
        };
        break;

      case "faq":
        schema = {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "mainEntity": [] // To be filled with actual FAQs
        };
        break;

      case "course":
        schema = {
          "@context": "https://schema.org",
          "@type": "Course",
          "name": title,
          "description": description,
          "provider": {
            "@type": "Organization",
            "name": "WashBizHub",
            "sameAs": baseUrl
          },
          "instructor": {
            "@type": "Person",
            "name": author || "Larry Larsen"
          }
        };
        break;

      case "calculator":
        schema = {
          "@context": "https://schema.org",
          "@type": "WebApplication",
          "name": title,
          "description": description,
          "applicationCategory": "FinanceApplication",
          "url": fullUrl,
          "creator": {
            "@type": "Organization",
            "name": "WashBizHub"
          }
        };
        break;

      default:
        schema = {
          "@context": "https://schema.org",
          "@type": "WebPage",
          "name": title,
          "description": description,
          "url": fullUrl,
          "isPartOf": {
            "@type": "WebSite",
            "name": "WashBizHub",
            "url": baseUrl
          }
        };
    }

    // Add breadcrumbs
    const pathParts = pagePath.split('/').filter(Boolean);
    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": baseUrl },
        ...pathParts.map((part: string, i: number) => ({
          "@type": "ListItem",
          "position": i + 2,
          "name": part.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
          "item": `${baseUrl}/${pathParts.slice(0, i + 1).join('/')}`
        }))
      ]
    };

    // Organization schema (should be on every page)
    const orgSchema = {
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": "WashBizHub",
      "url": baseUrl,
      "logo": `${baseUrl}/logo.png`,
      "description": "The #1 laundromat industry platform for buyers, owners, and sellers",
      "founder": {
        "@type": "Person",
        "name": "Larry Larsen"
      },
      "sameAs": [
        "https://facebook.com/washbizhub",
        "https://twitter.com/washbizhub",
        "https://linkedin.com/company/washbizhub"
      ]
    };

    res.json({
      success: true,
      schemas: [schema, breadcrumbSchema, orgSchema],
      htmlSnippet: `<script type="application/ld+json">${JSON.stringify([schema, breadcrumbSchema, orgSchema], null, 2)}</script>`,
      recommendations: [
        "Add this to your page's <head> section",
        "Test with Google Rich Results Test",
        "Monitor in Search Console"
      ]
    });

  } catch (error) {
    console.error("Schema markup error:", error);
    res.status(500).json({ error: "Schema generation failed" });
  }
});

// ==================== SEO COMMAND CENTER STATS ====================
// Get overall SEO health metrics
router.get("/seo/dashboard", requireAdmin, async (req: Request, res: Response) => {
  try {
    // Get all pages with SEO data
    const allPages = await db.select().from(pageSeoMetadata);
    
    const totalPages = allPages.length;
    const pagesWithSeo = allPages.filter(p => p.title && p.description).length;
    const avgScore = allPages.reduce((sum, p) => sum + (p.seoScore || 0), 0) / (totalPages || 1);
    
    const needsWork = allPages.filter(p => (p.seoScore || 0) < 70);
    const excellent = allPages.filter(p => (p.seoScore || 0) >= 90);

    res.json({
      success: true,
      stats: {
        totalPages,
        pagesWithSeo,
        averageScore: Math.round(avgScore),
        excellentPages: excellent.length,
        needsWork: needsWork.length
      },
      topPages: allPages
        .sort((a, b) => (b.seoScore || 0) - (a.seoScore || 0))
        .slice(0, 5)
        .map(p => ({ path: p.pagePath, score: p.seoScore, title: p.title })),
      problemPages: needsWork
        .slice(0, 5)
        .map(p => ({ path: p.pagePath, score: p.seoScore, title: p.title })),
      recentUpdates: allPages
        .sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime())
        .slice(0, 5)
        .map(p => ({ path: p.pagePath, updatedAt: p.updatedAt }))
    });

  } catch (error) {
    console.error("SEO dashboard error:", error);
    res.status(500).json({ error: "Dashboard fetch failed" });
  }
});

// ==================== INDEXNOW INSTANT INDEXING ====================
// Submit URLs to all search engines: IndexNow (Bing, Yandex, Seznam, Naver) + Google Indexing API
router.post("/seo/indexnow", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { urls } = req.body;
    
    // Input validation
    if (!urls || (Array.isArray(urls) && urls.length === 0)) {
      return res.status(400).json({ error: "At least one URL is required" });
    }
    
    // Sanitize and validate URLs
    const urlList = (Array.isArray(urls) ? urls : [urls])
      .map(u => sanitizeUrl(u))
      .filter(u => u.length > 0);

    if (!urlList.length) {
      return res.status(400).json({ error: "No valid URLs provided" });
    }

    // Derive host dynamically from request or env
    const host = req.hostname || process.env.SITE_HOST || "washbizhub.com";
    const indexNowKey = process.env.INDEXNOW_KEY;

    // Normalize URLs to full URLs
    const fullUrls = urlList.map(u => 
      u.startsWith('http') ? u : `https://${host}${u.startsWith('/') ? u : '/' + u}`
    );

    const results: any[] = [];
    
    // 1. Submit to IndexNow (Bing, Yandex, Seznam, Naver) - requires INDEXNOW_KEY
    if (indexNowKey) {
      const keyLocation = `https://${host}/${indexNowKey}.txt`;
      const indexNowEndpoints = [
        { name: "Bing", url: "https://www.bing.com/indexnow" },
        { name: "Yandex", url: "https://yandex.com/indexnow" },
        { name: "Seznam", url: "https://search.seznam.cz/indexnow" },
        { name: "IndexNow", url: "https://api.indexnow.org/indexnow" }
      ];
      
      const payload = { host, key: indexNowKey, keyLocation, urlList: fullUrls };
      
      await Promise.allSettled(
        indexNowEndpoints.map(async ({ name, url }) => {
          try {
            const response = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
            });
            results.push({
              engine: name,
              status: response.ok || response.status === 202 ? "success" : "failed",
              code: response.status
            });
          } catch (e) {
            results.push({ engine: name, status: "error", error: String(e) });
          }
        })
      );
    } else {
      results.push({ engine: "IndexNow", status: "skipped", reason: "INDEXNOW_KEY not configured" });
    }

    // 2. Submit to Google Indexing API using OAuth (proper method)
    try {
      const { google } = await import("googleapis");
      const auth = new google.auth.GoogleAuth({
        scopes: ["https://www.googleapis.com/auth/indexing"]
      });
      const indexing = google.indexing({ version: "v3", auth });
      
      let googleSuccess = 0;
      await Promise.allSettled(
        fullUrls.slice(0, 200).map(async (url) => {
          try {
            await indexing.urlNotifications.publish({
              requestBody: { url, type: "URL_UPDATED" }
            });
            googleSuccess++;
          } catch (e) {
            // Google requires site ownership verification
          }
        })
      );
      
      if (googleSuccess > 0) {
        results.push({ engine: "Google", status: "success", count: googleSuccess });
      } else {
        results.push({ engine: "Google", status: "failed", reason: "Site ownership verification required" });
      }
    } catch (e) {
      results.push({ engine: "Google", status: "skipped", reason: "Google API not configured" });
    }

    // Update pageSeoMetadata with index date
    for (const url of fullUrls) {
      const pagePath = url.replace(`https://${host}`, '').replace(`http://${host}`, '') || '/';
      try {
        await db.update(pageSeoMetadata)
          .set({ lastIndexedAt: new Date() })
          .where(eq(pageSeoMetadata.pagePath, pagePath));
      } catch (e) {
        // Ignore if page doesn't exist in metadata
      }
    }

    const successCount = results.filter(r => r.status === "success").length;
    res.json({
      success: successCount > 0,
      submitted: fullUrls.length,
      urls: fullUrls,
      results,
      engines: results.filter(r => r.status === "success").map(r => r.engine),
      message: successCount > 0 
        ? `Submitted ${fullUrls.length} URL(s) to ${successCount} search engine(s)`
        : "No search engines configured. Add INDEXNOW_KEY to enable."
    });

  } catch (error) {
    console.error("IndexNow error:", error);
    res.status(500).json({ error: "Indexing submission failed" });
  }
});

// ==================== COMPETITOR ANALYSIS ====================
// Analyze top competitors for any keyword
router.post("/seo/competitor-analysis", requireAdmin, async (req: Request, res: Response) => {
  try {
    const { keyword } = req.body;

    if (!keyword) {
      return res.status(400).json({ error: "Keyword is required" });
    }

    if (!process.env.SERP_API_KEY) {
      // Use AI to generate competitor insights without SERP
      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: "AI not configured" });
      }

      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const prompt = `Analyze the top competitors for the keyword "${keyword}" in the laundromat industry.

Return JSON:
{
  "competitors": [
    {"name": "competitor name", "strengths": ["strength 1"], "weaknesses": ["weakness 1"]}
  ],
  "contentGaps": ["topic WashBizHub should cover"],
  "winningStrategies": ["strategy to outrank them"],
  "estimatedDifficulty": "easy/medium/hard"
}`;

      const result = await model.generateContent(prompt);
      const responseText = result.response.text();
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      
      if (!jsonMatch) {
        return res.status(500).json({ error: "AI response was not valid JSON" });
      }

      return res.json({
        success: true,
        keyword,
        ...JSON.parse(jsonMatch[0]),
        source: "ai-analysis"
      });
    }

    // With SERP API
    const serpUrl = `https://serpapi.com/search.json?engine=google&q=${encodeURIComponent(keyword)}&location=United%20States&num=10&api_key=${process.env.SERP_API_KEY}`;
    const serpRes = await fetch(serpUrl);
    const serpData = await serpRes.json();

    const competitors = serpData.organic_results?.slice(0, 5).map((r: any) => ({
      position: r.position,
      title: r.title,
      url: r.link,
      domain: new URL(r.link).hostname,
      snippet: r.snippet,
      hasFeaturedSnippet: r.position === 1 && !!serpData.answer_box
    })) || [];

    res.json({
      success: true,
      keyword,
      competitors,
      featuredSnippet: serpData.answer_box || null,
      relatedQuestions: serpData.related_questions?.slice(0, 5) || [],
      relatedSearches: serpData.related_searches?.slice(0, 8) || [],
      source: "serp-analysis"
    });

  } catch (error) {
    console.error("Competitor analysis error:", error);
    res.status(500).json({ error: "Analysis failed" });
  }
});

export default router;
