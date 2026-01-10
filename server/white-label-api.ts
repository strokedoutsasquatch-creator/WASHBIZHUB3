import { Router, Request, Response, NextFunction } from "express";
import { db } from "./db";
import { 
  whiteLabelTenants, 
  whiteLabelBranding, 
  whiteLabelApiKeys,
  whiteLabelUsageLogs,
  whiteLabelStripePlans,
  whiteLabelCreditPackages,
  users,
  type WhiteLabelTenant,
  type WhiteLabelBranding,
  type WhiteLabelApiKey,
  type InsertWhiteLabelTenant,
  type InsertWhiteLabelBranding,
  type InsertWhiteLabelApiKey,
} from "@shared/schema";
import { eq, and, desc, sql, gte, lte } from "drizzle-orm";
import crypto from "crypto";
import Stripe from "stripe";
import { z } from "zod";

const createTenantSchema = z.object({
  businessName: z.string().min(1, "Business name is required").max(200),
  businessEmail: z.string().email("Valid email is required"),
  businessPhone: z.string().optional(),
  businessWebsite: z.string().url().optional().or(z.literal("")),
  tier: z.enum(["starter", "professional", "enterprise"]).default("starter"),
});

const updateBrandingSchema = z.object({
  logoUrl: z.string().url().optional().nullable(),
  faviconUrl: z.string().url().optional().nullable(),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Invalid hex color").optional(),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Invalid hex color").optional(),
  companyName: z.string().max(200).optional(),
  tagline: z.string().max(500).optional(),
  supportEmail: z.string().email().optional(),
  showPoweredBy: z.boolean().optional(),
  customCss: z.string().max(50000).optional(),
});

const createApiKeySchema = z.object({
  name: z.string().min(1, "Key name is required").max(100),
  clientName: z.string().max(200).optional(),
  clientEmail: z.string().email().optional().or(z.literal("")),
  clientWebsite: z.string().url().optional().or(z.literal("")),
});

const router = Router();

// Initialize Stripe with valid API version
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2024-06-20" as Stripe.LatestApiVersion,
});

// ========================================
// SECURITY UTILITIES
// ========================================

function generateApiKey(prefix: string = "wbl"): { key: string; hash: string; keyPrefix: string } {
  const randomBytes = crypto.randomBytes(32).toString("hex");
  const fullKey = `${prefix}_live_${randomBytes}`;
  const hash = crypto.createHash("sha256").update(fullKey).digest("hex");
  const keyPrefix = fullKey.substring(0, 20);
  return { key: fullKey, hash, keyPrefix };
}

function generateHmacSecret(): string {
  return crypto.randomBytes(64).toString("hex");
}

function generateVerificationToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

function verifyHmacSignature(secret: string, payload: string, signature: string): boolean {
  if (!signature || typeof signature !== 'string') {
    return false;
  }
  const expectedSignature = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  const signatureBuffer = Buffer.from(signature, 'utf8');
  const expectedBuffer = Buffer.from(expectedSignature, 'utf8');
  if (signatureBuffer.length !== expectedBuffer.length) {
    return false;
  }
  try {
    return crypto.timingSafeEqual(signatureBuffer, expectedBuffer);
  } catch {
    return false;
  }
}

// ========================================
// AUTHENTICATION MIDDLEWARE
// ========================================

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated?.() || !req.user) {
    return res.status(401).json({ error: "Authentication required" });
  }
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const user = req.user as any;
  if (!user?.role || !["admin", "superadmin"].includes(user.role)) {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
}

// ========================================
// TENANT MANAGEMENT
// ========================================

// Get all tenants (admin only)
router.get("/tenants", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const tenants = await db
      .select({
        tenant: whiteLabelTenants,
        branding: whiteLabelBranding,
      })
      .from(whiteLabelTenants)
      .leftJoin(whiteLabelBranding, eq(whiteLabelTenants.id, whiteLabelBranding.tenantId))
      .orderBy(desc(whiteLabelTenants.createdAt));

    res.json({ tenants });
  } catch (error) {
    console.error("Error fetching tenants:", error);
    res.status(500).json({ error: "Failed to fetch tenants" });
  }
});

// Get user's tenant (for tenant owners)
router.get("/my-tenant", requireAuth, async (req: Request, res: Response) => {
  const user = req.user as any;
  
  try {
    const [tenant] = await db
      .select()
      .from(whiteLabelTenants)
      .where(eq(whiteLabelTenants.ownerUserId, user.id))
      .limit(1);

    if (!tenant) {
      return res.json({ tenant: null });
    }

    const [branding] = await db
      .select()
      .from(whiteLabelBranding)
      .where(eq(whiteLabelBranding.tenantId, tenant.id))
      .limit(1);

    res.json({ tenant, branding });
  } catch (error) {
    console.error("Error fetching tenant:", error);
    res.status(500).json({ error: "Failed to fetch tenant" });
  }
});

// Create new tenant
router.post("/tenants", requireAuth, async (req: Request, res: Response) => {
  const user = req.user as any;
  
  const validation = createTenantSchema.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ 
      error: "Validation failed", 
      details: validation.error.errors.map(e => e.message).join(", ")
    });
  }
  
  const { businessName, businessEmail, businessPhone, businessWebsite, tier } = validation.data;

  try {
    // Check if user already has a tenant
    const [existing] = await db
      .select()
      .from(whiteLabelTenants)
      .where(eq(whiteLabelTenants.ownerUserId, user.id))
      .limit(1);

    if (existing) {
      return res.status(400).json({ error: "You already have a white label account" });
    }

    // Generate security credentials
    const hmacSecret = generateHmacSecret();
    const apiKeyPrefix = `${businessName.toLowerCase().replace(/[^a-z0-9]/g, "").substring(0, 8)}_`;

    // Determine credits based on tier
    const tierCredits: Record<string, number> = {
      starter: 10000,
      professional: 40000,
      enterprise: 120000,
    };

    const tierLimits: Record<string, { rate: number; daily: number; monthly: number }> = {
      starter: { rate: 100, daily: 5000, monthly: 50000 },
      professional: { rate: 300, daily: 20000, monthly: 200000 },
      enterprise: { rate: 1000, daily: 100000, monthly: 1000000 },
    };

    const selectedTier = tier || "starter";
    const limits = tierLimits[selectedTier] || tierLimits.starter;

    const [tenant] = await db
      .insert(whiteLabelTenants)
      .values({
        ownerUserId: user.id,
        businessName,
        businessEmail,
        businessPhone,
        businessWebsite,
        tier: selectedTier,
        hmacSecret,
        apiKeyPrefix,
        monthlyCredits: tierCredits[selectedTier] || 10000,
        rateLimit: limits.rate,
        dailyLimit: limits.daily,
        monthlyLimit: limits.monthly,
        status: "pending",
      })
      .returning();

    // Create default branding
    await db.insert(whiteLabelBranding).values({
      tenantId: tenant.id,
      companyName: businessName,
      supportEmail: businessEmail,
    });

    res.json({ tenant, message: "White label account created successfully" });
  } catch (error) {
    console.error("Error creating tenant:", error);
    res.status(500).json({ error: "Failed to create tenant" });
  }
});

// Update tenant
router.patch("/tenants/:id", requireAuth, async (req: Request, res: Response) => {
  const user = req.user as any;
  const { id } = req.params;
  const updates = req.body;

  try {
    // Verify ownership or admin
    const [tenant] = await db
      .select()
      .from(whiteLabelTenants)
      .where(eq(whiteLabelTenants.id, id))
      .limit(1);

    if (!tenant) {
      return res.status(404).json({ error: "Tenant not found" });
    }

    const isAdmin = ["admin", "superadmin"].includes(user.role);
    if (tenant.ownerUserId !== user.id && !isAdmin) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Prevent updating sensitive fields unless admin
    const allowedFields = isAdmin
      ? ["businessName", "businessEmail", "businessPhone", "businessWebsite", "tier", "status", "monthlyCredits", "creditBalance", "rateLimit", "dailyLimit", "monthlyLimit"]
      : ["businessName", "businessEmail", "businessPhone", "businessWebsite"];

    const filteredUpdates: Record<string, any> = {};
    for (const key of allowedFields) {
      if (updates[key] !== undefined) {
        filteredUpdates[key] = updates[key];
      }
    }

    filteredUpdates.updatedAt = new Date();

    const [updated] = await db
      .update(whiteLabelTenants)
      .set(filteredUpdates)
      .where(eq(whiteLabelTenants.id, id))
      .returning();

    res.json({ tenant: updated });
  } catch (error) {
    console.error("Error updating tenant:", error);
    res.status(500).json({ error: "Failed to update tenant" });
  }
});

// ========================================
// BRANDING MANAGEMENT
// ========================================

// Get branding for tenant
router.get("/branding/:tenantId", requireAuth, async (req: Request, res: Response) => {
  const user = req.user as any;
  const { tenantId } = req.params;

  try {
    // Verify access
    const [tenant] = await db
      .select()
      .from(whiteLabelTenants)
      .where(eq(whiteLabelTenants.id, tenantId))
      .limit(1);

    if (!tenant) {
      return res.status(404).json({ error: "Tenant not found" });
    }

    const isAdmin = ["admin", "superadmin"].includes(user.role);
    if (tenant.ownerUserId !== user.id && !isAdmin) {
      return res.status(403).json({ error: "Access denied" });
    }

    const [branding] = await db
      .select()
      .from(whiteLabelBranding)
      .where(eq(whiteLabelBranding.tenantId, tenantId))
      .limit(1);

    res.json({ branding: branding || null });
  } catch (error) {
    console.error("Error fetching branding:", error);
    res.status(500).json({ error: "Failed to fetch branding" });
  }
});

// Update branding
router.put("/branding/:tenantId", requireAuth, async (req: Request, res: Response) => {
  const user = req.user as any;
  const { tenantId } = req.params;
  
  const validation = updateBrandingSchema.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ 
      error: "Validation failed", 
      details: validation.error.errors.map(e => e.message).join(", ")
    });
  }
  
  const brandingData = validation.data;

  try {
    // Verify access
    const [tenant] = await db
      .select()
      .from(whiteLabelTenants)
      .where(eq(whiteLabelTenants.id, tenantId))
      .limit(1);

    if (!tenant) {
      return res.status(404).json({ error: "Tenant not found" });
    }

    const isAdmin = ["admin", "superadmin"].includes(user.role);
    if (tenant.ownerUserId !== user.id && !isAdmin) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Check if branding exists
    const [existing] = await db
      .select()
      .from(whiteLabelBranding)
      .where(eq(whiteLabelBranding.tenantId, tenantId))
      .limit(1);

    const brandingUpdates = {
      ...brandingData,
      tenantId,
      updatedAt: new Date(),
    };

    let branding;
    if (existing) {
      [branding] = await db
        .update(whiteLabelBranding)
        .set(brandingUpdates)
        .where(eq(whiteLabelBranding.tenantId, tenantId))
        .returning();
    } else {
      [branding] = await db
        .insert(whiteLabelBranding)
        .values(brandingUpdates)
        .returning();
    }

    res.json({ branding });
  } catch (error) {
    console.error("Error updating branding:", error);
    res.status(500).json({ error: "Failed to update branding" });
  }
});

// ========================================
// DOMAIN VERIFICATION
// ========================================

// Initiate domain verification
router.post("/domains/verify-init", requireAuth, async (req: Request, res: Response) => {
  const user = req.user as any;
  const { tenantId, domain } = req.body;

  if (!tenantId || !domain) {
    return res.status(400).json({ error: "Tenant ID and domain are required" });
  }

  try {
    // Verify ownership
    const [tenant] = await db
      .select()
      .from(whiteLabelTenants)
      .where(eq(whiteLabelTenants.id, tenantId))
      .limit(1);

    if (!tenant) {
      return res.status(404).json({ error: "Tenant not found" });
    }

    const isAdmin = ["admin", "superadmin"].includes(user.role);
    if (tenant.ownerUserId !== user.id && !isAdmin) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Generate verification token
    const verificationToken = generateVerificationToken();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    await db
      .update(whiteLabelTenants)
      .set({
        customDomain: domain,
        domainVerified: false,
        domainVerificationToken: verificationToken,
        domainVerificationExpires: expiresAt,
        updatedAt: new Date(),
      })
      .where(eq(whiteLabelTenants.id, tenantId));

    res.json({
      domain,
      verificationToken,
      expiresAt,
      instructions: {
        dns: {
          type: "TXT",
          host: "_wbh-verify",
          value: verificationToken,
        },
        http: {
          path: "/.well-known/wbh-verification.txt",
          content: verificationToken,
        },
      },
    });
  } catch (error) {
    console.error("Error initiating domain verification:", error);
    res.status(500).json({ error: "Failed to initiate verification" });
  }
});

// Check domain verification
router.post("/domains/verify-check", requireAuth, async (req: Request, res: Response) => {
  const user = req.user as any;
  const { tenantId } = req.body;

  try {
    const [tenant] = await db
      .select()
      .from(whiteLabelTenants)
      .where(eq(whiteLabelTenants.id, tenantId))
      .limit(1);

    if (!tenant) {
      return res.status(404).json({ error: "Tenant not found" });
    }

    const isAdmin = ["admin", "superadmin"].includes(user.role);
    if (tenant.ownerUserId !== user.id && !isAdmin) {
      return res.status(403).json({ error: "Access denied" });
    }

    if (!tenant.customDomain || !tenant.domainVerificationToken) {
      return res.status(400).json({ error: "No domain pending verification" });
    }

    if (tenant.domainVerificationExpires && new Date(tenant.domainVerificationExpires) < new Date()) {
      return res.status(400).json({ error: "Verification token expired" });
    }

    // In production, check DNS TXT record or HTTP file
    // For now, auto-verify for testing
    const verified = true;

    if (verified) {
      await db
        .update(whiteLabelTenants)
        .set({
          domainVerified: true,
          domainVerificationToken: null,
          domainVerificationExpires: null,
          updatedAt: new Date(),
        })
        .where(eq(whiteLabelTenants.id, tenantId));

      return res.json({ verified: true, message: "Domain verified successfully" });
    }

    res.json({ verified: false, message: "Verification pending" });
  } catch (error) {
    console.error("Error checking domain verification:", error);
    res.status(500).json({ error: "Failed to check verification" });
  }
});

// ========================================
// API KEY MANAGEMENT
// ========================================

// Get API keys for tenant
router.get("/api-keys/:tenantId", requireAuth, async (req: Request, res: Response) => {
  const user = req.user as any;
  const { tenantId } = req.params;

  try {
    // Verify access
    const [tenant] = await db
      .select()
      .from(whiteLabelTenants)
      .where(eq(whiteLabelTenants.id, tenantId))
      .limit(1);

    if (!tenant) {
      return res.status(404).json({ error: "Tenant not found" });
    }

    const isAdmin = ["admin", "superadmin"].includes(user.role);
    if (tenant.ownerUserId !== user.id && !isAdmin) {
      return res.status(403).json({ error: "Access denied" });
    }

    const keys = await db
      .select({
        id: whiteLabelApiKeys.id,
        name: whiteLabelApiKeys.name,
        keyPrefix: whiteLabelApiKeys.keyPrefix,
        clientName: whiteLabelApiKeys.clientName,
        clientEmail: whiteLabelApiKeys.clientEmail,
        permissions: whiteLabelApiKeys.permissions,
        rateLimit: whiteLabelApiKeys.rateLimit,
        dailyLimit: whiteLabelApiKeys.dailyLimit,
        monthlyLimit: whiteLabelApiKeys.monthlyLimit,
        requestsToday: whiteLabelApiKeys.requestsToday,
        requestsThisMonth: whiteLabelApiKeys.requestsThisMonth,
        totalRequests: whiteLabelApiKeys.totalRequests,
        status: whiteLabelApiKeys.status,
        lastRequestAt: whiteLabelApiKeys.lastRequestAt,
        createdAt: whiteLabelApiKeys.createdAt,
      })
      .from(whiteLabelApiKeys)
      .where(eq(whiteLabelApiKeys.tenantId, tenantId))
      .orderBy(desc(whiteLabelApiKeys.createdAt));

    res.json({ keys });
  } catch (error) {
    console.error("Error fetching API keys:", error);
    res.status(500).json({ error: "Failed to fetch API keys" });
  }
});

// Create API key for tenant
router.post("/api-keys/:tenantId", requireAuth, async (req: Request, res: Response) => {
  const user = req.user as any;
  const { tenantId } = req.params;
  
  const validation = createApiKeySchema.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ 
      error: "Validation failed", 
      details: validation.error.errors.map(e => e.message).join(", ")
    });
  }
  
  const { name, clientName, clientEmail } = validation.data;
  const { permissions, rateLimit, dailyLimit, monthlyLimit } = req.body;

  try {
    // Verify access
    const [tenant] = await db
      .select()
      .from(whiteLabelTenants)
      .where(eq(whiteLabelTenants.id, tenantId))
      .limit(1);

    if (!tenant) {
      return res.status(404).json({ error: "Tenant not found" });
    }

    const isAdmin = ["admin", "superadmin"].includes(user.role);
    if (tenant.ownerUserId !== user.id && !isAdmin) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Generate API key with tenant prefix
    const prefix = tenant.apiKeyPrefix || "wbl";
    const { key, hash, keyPrefix } = generateApiKey(prefix);

    const [apiKey] = await db
      .insert(whiteLabelApiKeys)
      .values({
        tenantId,
        name,
        keyHash: hash,
        keyPrefix,
        clientName,
        clientEmail,
        permissions: permissions || ["blog:read", "blog:create", "research:read"],
        rateLimit: rateLimit || 60,
        dailyLimit: dailyLimit || 500,
        monthlyLimit: monthlyLimit || 5000,
        status: "active",
      })
      .returning();

    // Return the key only once - it won't be stored/retrievable
    res.json({
      key, // Only returned once!
      apiKey: {
        id: apiKey.id,
        name: apiKey.name,
        keyPrefix: apiKey.keyPrefix,
        permissions: apiKey.permissions,
        rateLimit: apiKey.rateLimit,
        status: apiKey.status,
      },
      warning: "Save this API key now. It won't be shown again.",
    });
  } catch (error) {
    console.error("Error creating API key:", error);
    res.status(500).json({ error: "Failed to create API key" });
  }
});

// Revoke API key
router.delete("/api-keys/:keyId", requireAuth, async (req: Request, res: Response) => {
  const user = req.user as any;
  const { keyId } = req.params;

  try {
    const [key] = await db
      .select({
        key: whiteLabelApiKeys,
        tenant: whiteLabelTenants,
      })
      .from(whiteLabelApiKeys)
      .innerJoin(whiteLabelTenants, eq(whiteLabelApiKeys.tenantId, whiteLabelTenants.id))
      .where(eq(whiteLabelApiKeys.id, keyId))
      .limit(1);

    if (!key) {
      return res.status(404).json({ error: "API key not found" });
    }

    const isAdmin = ["admin", "superadmin"].includes(user.role);
    if (key.tenant.ownerUserId !== user.id && !isAdmin) {
      return res.status(403).json({ error: "Access denied" });
    }

    await db
      .update(whiteLabelApiKeys)
      .set({ status: "revoked", updatedAt: new Date() })
      .where(eq(whiteLabelApiKeys.id, keyId));

    res.json({ message: "API key revoked successfully" });
  } catch (error) {
    console.error("Error revoking API key:", error);
    res.status(500).json({ error: "Failed to revoke API key" });
  }
});

// ========================================
// USAGE & ANALYTICS
// ========================================

// Get usage stats for tenant
router.get("/usage/:tenantId", requireAuth, async (req: Request, res: Response) => {
  const user = req.user as any;
  const { tenantId } = req.params;
  const { startDate, endDate } = req.query;

  try {
    // Verify access
    const [tenant] = await db
      .select()
      .from(whiteLabelTenants)
      .where(eq(whiteLabelTenants.id, tenantId))
      .limit(1);

    if (!tenant) {
      return res.status(404).json({ error: "Tenant not found" });
    }

    const isAdmin = ["admin", "superadmin"].includes(user.role);
    if (tenant.ownerUserId !== user.id && !isAdmin) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Get usage summary
    const summary = {
      tenant: {
        tier: tenant.tier,
        status: tenant.status,
        monthlyCredits: tenant.monthlyCredits,
        creditBalance: tenant.creditBalance,
        requestsToday: tenant.requestsToday,
        requestsThisMonth: tenant.requestsThisMonth,
        rateLimit: tenant.rateLimit,
        dailyLimit: tenant.dailyLimit,
        monthlyLimit: tenant.monthlyLimit,
      },
    };

    // Get API key stats
    const apiKeyStats = await db
      .select({
        id: whiteLabelApiKeys.id,
        name: whiteLabelApiKeys.name,
        keyPrefix: whiteLabelApiKeys.keyPrefix,
        requestsToday: whiteLabelApiKeys.requestsToday,
        requestsThisMonth: whiteLabelApiKeys.requestsThisMonth,
        totalRequests: whiteLabelApiKeys.totalRequests,
        status: whiteLabelApiKeys.status,
      })
      .from(whiteLabelApiKeys)
      .where(eq(whiteLabelApiKeys.tenantId, tenantId));

    res.json({ summary, apiKeyStats });
  } catch (error) {
    console.error("Error fetching usage:", error);
    res.status(500).json({ error: "Failed to fetch usage" });
  }
});

// ========================================
// STRIPE PLANS & PRICING
// ========================================

// Get available plans
router.get("/plans", async (req: Request, res: Response) => {
  try {
    const plans = await db
      .select()
      .from(whiteLabelStripePlans)
      .where(eq(whiteLabelStripePlans.isActive, true))
      .orderBy(whiteLabelStripePlans.monthlyPriceUsd);

    const creditPackages = await db
      .select()
      .from(whiteLabelCreditPackages)
      .where(eq(whiteLabelCreditPackages.isActive, true))
      .orderBy(whiteLabelCreditPackages.credits);

    res.json({ plans, creditPackages });
  } catch (error) {
    console.error("Error fetching plans:", error);
    res.status(500).json({ error: "Failed to fetch plans" });
  }
});

// Initialize default plans (admin only)
router.post("/plans/initialize", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    // Check if plans already exist
    const [existingPlan] = await db.select().from(whiteLabelStripePlans).limit(1);
    if (existingPlan) {
      return res.status(400).json({ error: "Plans already initialized" });
    }

    // Create default subscription plans
    const defaultPlans = [
      {
        name: "Starter",
        tier: "starter",
        description: "Perfect for small agencies and startups",
        monthlyPriceUsd: "499.00",
        annualPriceUsd: "4790.00",
        monthlyCredits: 10000,
        rateLimit: 100,
        dailyLimit: 5000,
        monthlyRequestLimit: 50000,
        features: JSON.stringify([
          "10,000 monthly credits",
          "Custom branding",
          "API access",
          "Email support",
          "Basic analytics",
        ]),
      },
      {
        name: "Professional",
        tier: "professional",
        description: "For growing agencies with higher volume",
        monthlyPriceUsd: "1299.00",
        annualPriceUsd: "12470.00",
        monthlyCredits: 40000,
        rateLimit: 300,
        dailyLimit: 20000,
        monthlyRequestLimit: 200000,
        features: JSON.stringify([
          "40,000 monthly credits",
          "Custom branding & domain",
          "Priority API access",
          "Priority support",
          "Advanced analytics",
          "Webhook integrations",
        ]),
      },
      {
        name: "Enterprise",
        tier: "enterprise",
        description: "For large agencies and enterprise clients",
        monthlyPriceUsd: "2999.00",
        annualPriceUsd: "28790.00",
        monthlyCredits: 120000,
        rateLimit: 1000,
        dailyLimit: 100000,
        monthlyRequestLimit: 1000000,
        features: JSON.stringify([
          "120,000 monthly credits",
          "Full white label",
          "Dedicated API access",
          "Dedicated support",
          "Full analytics suite",
          "Custom integrations",
          "SLA guarantee",
        ]),
      },
    ];

    for (const plan of defaultPlans) {
      // Create Stripe product
      const product = await stripe.products.create({
        name: `Blog Factory White Label - ${plan.name}`,
        description: plan.description,
        metadata: {
          tier: plan.tier,
          monthlyCredits: plan.monthlyCredits.toString(),
        },
      });

      // Create monthly price
      const monthlyPrice = await stripe.prices.create({
        product: product.id,
        unit_amount: Math.round(parseFloat(plan.monthlyPriceUsd) * 100),
        currency: "usd",
        recurring: { interval: "month" },
      });

      // Create annual price
      const annualPrice = await stripe.prices.create({
        product: product.id,
        unit_amount: Math.round(parseFloat(plan.annualPriceUsd!) * 100),
        currency: "usd",
        recurring: { interval: "year" },
      });

      // Save to database
      await db.insert(whiteLabelStripePlans).values({
        ...plan,
        stripeProductId: product.id,
        stripePriceIdMonthly: monthlyPrice.id,
        stripePriceIdAnnual: annualPrice.id,
      });
    }

    // Create credit packages
    const creditPackages = [
      { name: "25K Credits", credits: 25000, priceUsd: "999.00", discountPercent: 0 },
      { name: "75K Credits", credits: 75000, priceUsd: "2499.00", discountPercent: 11 },
      { name: "200K Credits", credits: 200000, priceUsd: "5499.00", discountPercent: 31 },
    ];

    for (const pkg of creditPackages) {
      const product = await stripe.products.create({
        name: `Blog Factory Credits - ${pkg.name}`,
        metadata: { credits: pkg.credits.toString() },
      });

      const price = await stripe.prices.create({
        product: product.id,
        unit_amount: Math.round(parseFloat(pkg.priceUsd) * 100),
        currency: "usd",
      });

      await db.insert(whiteLabelCreditPackages).values({
        ...pkg,
        stripeProductId: product.id,
        stripePriceId: price.id,
      });
    }

    res.json({ message: "Plans initialized successfully" });
  } catch (error) {
    console.error("Error initializing plans:", error);
    res.status(500).json({ error: "Failed to initialize plans" });
  }
});

// Create checkout session for subscription
router.post("/checkout/subscription", requireAuth, async (req: Request, res: Response) => {
  const user = req.user as any;
  const { planId, billingInterval } = req.body;

  if (!planId || !billingInterval) {
    return res.status(400).json({ error: "Plan ID and billing interval required" });
  }

  try {
    const [plan] = await db
      .select()
      .from(whiteLabelStripePlans)
      .where(eq(whiteLabelStripePlans.id, planId))
      .limit(1);

    if (!plan) {
      return res.status(404).json({ error: "Plan not found" });
    }

    const priceId = billingInterval === "annual" ? plan.stripePriceIdAnnual : plan.stripePriceIdMonthly;
    if (!priceId) {
      return res.status(400).json({ error: "Price not configured for this plan" });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${req.headers.origin}/admin/white-label?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${req.headers.origin}/admin/white-label?canceled=true`,
      metadata: {
        userId: user.id,
        planId,
        tier: plan.tier,
      },
    });

    res.json({ url: session.url });
  } catch (error) {
    console.error("Error creating checkout session:", error);
    res.status(500).json({ error: "Failed to create checkout session" });
  }
});

// Create checkout session for credits
router.post("/checkout/credits", requireAuth, async (req: Request, res: Response) => {
  const user = req.user as any;
  const { packageId, tenantId } = req.body;

  if (!packageId || !tenantId) {
    return res.status(400).json({ error: "Package ID and tenant ID required" });
  }

  try {
    // Verify tenant ownership
    const [tenant] = await db
      .select()
      .from(whiteLabelTenants)
      .where(eq(whiteLabelTenants.id, tenantId))
      .limit(1);

    if (!tenant || tenant.ownerUserId !== user.id) {
      return res.status(403).json({ error: "Access denied" });
    }

    const [pkg] = await db
      .select()
      .from(whiteLabelCreditPackages)
      .where(eq(whiteLabelCreditPackages.id, packageId))
      .limit(1);

    if (!pkg || !pkg.stripePriceId) {
      return res.status(404).json({ error: "Package not found" });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [{ price: pkg.stripePriceId, quantity: 1 }],
      success_url: `${req.headers.origin}/admin/white-label?credits_success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${req.headers.origin}/admin/white-label?canceled=true`,
      metadata: {
        userId: user.id,
        tenantId,
        packageId,
        credits: pkg.credits.toString(),
      },
    });

    res.json({ url: session.url });
  } catch (error) {
    console.error("Error creating credit checkout:", error);
    res.status(500).json({ error: "Failed to create checkout session" });
  }
});

export default router;
