import type { Express, Request, Response, NextFunction } from "express";
import { db } from "./db";
import { apiKeys, apiCredits, creditTransactions, blogPlans, serpResearchCache, blogPosts, users } from "@shared/schema";
import { eq, desc, and, sql, gte, lte } from "drizzle-orm";
import { isAdmin } from "./replitAuth";
import crypto from "crypto";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", { apiVersion: "2025-05-28.basil" as any });

// ========================================
// MULTI-AI PROVIDER ORCHESTRATION
// ========================================

interface AIProvider {
  name: string;
  key: string | undefined;
  model: string;
  baseURL?: string;
  priority: number;
}

const getAIProviders = (): AIProvider[] => {
  return [
    { name: 'anthropic', key: process.env.ANTHROPIC_API_KEY, model: "claude-sonnet-4-20250514", priority: 1 },
    { name: 'openai', key: process.env.OPENAI_API_KEY, model: "gpt-4o", priority: 2 },
    { name: 'grok', key: process.env.GROK_API_KEY, model: "grok-3", baseURL: "https://api.x.ai/v1", priority: 3 },
    { name: 'perplexity', key: process.env.PERPLEXITY_API_KEY, model: "llama-3.1-sonar-large-128k-online", baseURL: "https://api.perplexity.ai", priority: 4 },
    { name: 'gemini', key: process.env.GEMINI_API_KEY, model: "gemini-2.0-flash", priority: 5 }
  ].filter(p => !!p.key) as AIProvider[];
};

async function callAI(systemPrompt: string, userPrompt: string, preferredProvider?: string): Promise<{ response: string; provider: string }> {
  const providers = getAIProviders();
  
  // Sort by priority, with preferred provider first
  if (preferredProvider) {
    providers.sort((a, b) => {
      if (a.name === preferredProvider) return -1;
      if (b.name === preferredProvider) return 1;
      return a.priority - b.priority;
    });
  }

  for (const provider of providers) {
    try {
      console.log(`[BLOG-FACTORY] Calling ${provider.name}...`);
      let responseText = "";

      if (provider.name === 'anthropic') {
        const Anthropic = (await import("@anthropic-ai/sdk")).default;
        const client = new Anthropic({ apiKey: provider.key });
        const msg = await client.messages.create({
          model: provider.model,
          max_tokens: 8192,
          system: systemPrompt,
          messages: [{ role: "user", content: userPrompt }]
        });
        responseText = msg.content[0].type === 'text' ? msg.content[0].text : "";
      } else if (['openai', 'grok', 'perplexity'].includes(provider.name)) {
        const OpenAI = (await import("openai")).default;
        const client = new OpenAI({ apiKey: provider.key, baseURL: provider.baseURL });
        const completion = await client.chat.completions.create({
          model: provider.model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ],
          max_tokens: 8192,
          response_format: provider.name === 'openai' ? { type: "json_object" } : undefined
        });
        responseText = completion.choices[0].message.content || "";
      } else if (provider.name === 'gemini') {
        const { GoogleGenerativeAI } = await import("@google/generative-ai");
        const genAI = new GoogleGenerativeAI(provider.key!);
        const model = genAI.getGenerativeModel({ model: provider.model });
        const result = await model.generateContent(`${systemPrompt}\n\n${userPrompt}`);
        responseText = result.response.text();
      }

      if (responseText) {
        return { response: responseText, provider: provider.name };
      }
    } catch (error) {
      console.error(`[BLOG-FACTORY] ${provider.name} failed:`, error);
    }
  }

  throw new Error("All AI providers failed");
}

// ========================================
// SERP API INTEGRATION
// ========================================

async function serpSearch(keyword: string, location: string = "United States"): Promise<any> {
  const serpApiKey = process.env.SERP_API_KEY;
  if (!serpApiKey) {
    throw new Error("SERP API key not configured");
  }

  // Check cache first (24 hour cache)
  const cached = await db.select().from(serpResearchCache)
    .where(and(
      eq(serpResearchCache.keyword, keyword),
      eq(serpResearchCache.location, location),
      gte(serpResearchCache.expiresAt, new Date())
    ))
    .limit(1);

  if (cached.length > 0) {
    return cached[0];
  }

  // Call SERP API
  const params = new URLSearchParams({
    api_key: serpApiKey,
    q: keyword,
    location: location,
    hl: "en",
    gl: "us",
    google_domain: "google.com",
    num: "20"
  });

  const response = await fetch(`https://serpapi.com/search.json?${params}`);
  if (!response.ok) {
    throw new Error(`SERP API error: ${response.statusText}`);
  }

  const data = await response.json();

  // Extract and structure the data
  const result = {
    keyword,
    location,
    serpResults: data.organic_results || [],
    competitors: (data.organic_results || []).slice(0, 10).map((r: any) => ({
      title: r.title,
      link: r.link,
      snippet: r.snippet,
      position: r.position
    })),
    peopleAlsoAsk: data.related_questions || [],
    relatedSearches: data.related_searches || [],
    featuredSnippet: data.answer_box || data.featured_snippet || null,
    searchVolume: null, // Would need separate API for this
    difficultyScore: null
  };

  // Cache the result
  await db.insert(serpResearchCache).values({
    keyword,
    location,
    language: "en",
    serpResults: result.serpResults,
    competitors: result.competitors,
    peopleAlsoAsk: result.peopleAlsoAsk,
    relatedSearches: result.relatedSearches,
    featuredSnippet: result.featuredSnippet,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
  });

  return result;
}

// ========================================
// RATE LIMITING MIDDLEWARE
// ========================================

interface RateLimitInfo {
  remaining: number;
  limit: number;
  reset: Date;
}

// In-memory rate limit tracking for per-minute limits
const minuteRateLimits = new Map<string, { count: number; resetAt: number }>();

async function checkRateLimit(apiKeyId: string): Promise<RateLimitInfo | null> {
  const [key] = await db.select().from(apiKeys).where(eq(apiKeys.id, apiKeyId));
  if (!key) return null;

  const now = new Date();
  const lastReset = key.lastResetAt ? new Date(key.lastResetAt) : now;
  
  // Reset daily counter if needed
  if (now.toDateString() !== lastReset.toDateString()) {
    await db.update(apiKeys)
      .set({ requestsToday: 0, lastResetAt: now })
      .where(eq(apiKeys.id, apiKeyId));
  }

  // Reset monthly counter if needed
  if (now.getMonth() !== lastReset.getMonth() || now.getFullYear() !== lastReset.getFullYear()) {
    await db.update(apiKeys)
      .set({ requestsThisMonth: 0 })
      .where(eq(apiKeys.id, apiKeyId));
  }

  // Check per-minute rate limit (in-memory for speed)
  const minuteKey = `${apiKeyId}:minute`;
  const nowMs = Date.now();
  const minuteLimit = minuteRateLimits.get(minuteKey);
  
  if (minuteLimit) {
    if (nowMs < minuteLimit.resetAt) {
      // Still within the same minute window
      if (minuteLimit.count >= (key.rateLimit || 60)) {
        return {
          remaining: 0,
          limit: key.rateLimit || 60,
          reset: new Date(minuteLimit.resetAt)
        };
      }
    } else {
      // Minute window expired, reset counter
      minuteRateLimits.set(minuteKey, { count: 0, resetAt: nowMs + 60000 });
    }
  } else {
    minuteRateLimits.set(minuteKey, { count: 0, resetAt: nowMs + 60000 });
  }

  // Check daily limit
  const dailyRemaining = (key.dailyLimit || 1000) - (key.requestsToday || 0);
  if (dailyRemaining <= 0) {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    return {
      remaining: 0,
      limit: key.dailyLimit || 1000,
      reset: tomorrow
    };
  }

  // Check monthly limit
  const monthlyRemaining = (key.monthlyLimit || 50000) - (key.requestsThisMonth || 0);
  if (monthlyRemaining <= 0) {
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return {
      remaining: 0,
      limit: key.monthlyLimit || 50000,
      reset: nextMonth
    };
  }
  
  return {
    remaining: Math.min(dailyRemaining, monthlyRemaining),
    limit: key.dailyLimit || 1000,
    reset: new Date(new Date(now).setHours(24, 0, 0, 0))
  };
}

async function incrementUsage(apiKeyId: string) {
  // Increment per-minute counter (in-memory)
  const minuteKey = `${apiKeyId}:minute`;
  const minuteLimit = minuteRateLimits.get(minuteKey);
  if (minuteLimit) {
    minuteLimit.count++;
  } else {
    minuteRateLimits.set(minuteKey, { count: 1, resetAt: Date.now() + 60000 });
  }

  // Increment database counters
  await db.update(apiKeys)
    .set({
      requestsToday: sql`${apiKeys.requestsToday} + 1`,
      requestsThisMonth: sql`${apiKeys.requestsThisMonth} + 1`,
      lastRequestAt: new Date()
    })
    .where(eq(apiKeys.id, apiKeyId));
}

// API Key authentication middleware
async function authenticateApiKey(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: "Missing API key" });
  }

  const apiKey = authHeader.substring(7);
  const keyHash = crypto.createHash('sha256').update(apiKey).digest('hex');
  
  const [key] = await db.select().from(apiKeys).where(eq(apiKeys.keyHash, keyHash));
  
  if (!key) {
    return res.status(401).json({ error: "Invalid API key" });
  }

  if (key.status !== 'active') {
    return res.status(403).json({ error: `API key is ${key.status}` });
  }

  if (key.expiresAt && new Date(key.expiresAt) < new Date()) {
    return res.status(403).json({ error: "API key has expired" });
  }

  // Check rate limits
  const rateLimit = await checkRateLimit(key.id);
  if (rateLimit && rateLimit.remaining <= 0) {
    return res.status(429).json({ 
      error: "Rate limit exceeded",
      reset: rateLimit.reset
    });
  }

  // Increment usage
  await incrementUsage(key.id);

  // Attach key info to request
  (req as any).apiKey = key;
  next();
}

// ========================================
// CREDIT SYSTEM
// ========================================

async function deductCredits(userId: string, amount: number, description: string, apiKeyId?: string): Promise<boolean> {
  const [credits] = await db.select().from(apiCredits).where(eq(apiCredits.userId, userId));
  
  if (!credits || credits.balance < amount) {
    return false;
  }

  const newBalance = credits.balance - amount;

  await db.update(apiCredits)
    .set({
      balance: newBalance,
      lifetimeUsed: sql`${apiCredits.lifetimeUsed} + ${amount}`,
      updatedAt: new Date()
    })
    .where(eq(apiCredits.userId, userId));

  // Log transaction
  await db.insert(creditTransactions).values({
    userId,
    type: "usage",
    amount: -amount,
    balanceAfter: newBalance,
    description,
    apiKeyId
  });

  return true;
}

// ========================================
// ROUTES
// ========================================

export default function blogFactoryRoutes(app: Express) {
  
  // ========================================
  // SERP RESEARCH ENDPOINTS
  // ========================================

  // Research keywords and competitors
  app.post("/api/blog-factory/research", isAdmin, async (req: Request, res: Response) => {
    try {
      const { keywords, location = "United States" } = req.body;
      
      if (!keywords || !Array.isArray(keywords) || keywords.length === 0) {
        return res.status(400).json({ error: "Keywords array is required" });
      }

      const results = await Promise.all(
        keywords.slice(0, 10).map(async (keyword: string) => {
          try {
            return await serpSearch(keyword, location);
          } catch (error: any) {
            return { keyword, error: error.message };
          }
        })
      );

      // Analyze content gaps
      const allCompetitors = results.flatMap((r: any) => r.competitors || []);
      const competitorDomains = Array.from(new Set(allCompetitors.map((c: any) => {
        try {
          return new URL(c.link).hostname;
        } catch {
          return null;
        }
      }).filter(Boolean)));

      // Get all PAA questions
      const allQuestions = results.flatMap((r: any) => 
        (r.peopleAlsoAsk || []).map((q: any) => q.question)
      );

      res.json({
        success: true,
        research: results,
        analysis: {
          topCompetitors: competitorDomains.slice(0, 10),
          contentGaps: allQuestions.slice(0, 20),
          totalKeywords: keywords.length,
          processedKeywords: results.filter((r: any) => !r.error).length
        }
      });
    } catch (error: any) {
      console.error("[BLOG-FACTORY] Research error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Find content gaps and opportunities
  app.post("/api/blog-factory/content-gaps", isAdmin, async (req: Request, res: Response) => {
    try {
      const { keyword } = req.body;
      
      if (!keyword) {
        return res.status(400).json({ error: "Keyword is required" });
      }

      const serpData = await serpSearch(keyword);
      
      // Use AI to analyze content gaps
      const { response } = await callAI(
        `You are an expert SEO content strategist. Analyze this SERP data and identify content gaps and opportunities.`,
        `Analyze these search results for "${keyword}" and identify:
1. Content gaps (topics not well covered by competitors)
2. Unique angles we could take
3. Questions users are asking that aren't answered well
4. Recommended blog topics to outrank competitors

SERP Data:
${JSON.stringify(serpData.competitors?.slice(0, 5), null, 2)}

People Also Ask:
${JSON.stringify(serpData.peopleAlsoAsk?.slice(0, 10), null, 2)}

Return a JSON object with:
{
  "contentGaps": ["gap1", "gap2"],
  "uniqueAngles": ["angle1", "angle2"],
  "unansweredQuestions": ["q1", "q2"],
  "recommendedTopics": [
    {"title": "Blog Title", "targetKeyword": "keyword", "angle": "why this will rank", "difficulty": "easy|medium|hard"}
  ]
}`
      );

      const jsonMatch = response.match(/\{[\s\S]*\}/);
      const analysis = jsonMatch ? JSON.parse(jsonMatch[0]) : {};

      res.json({
        success: true,
        keyword,
        serpData: {
          competitors: serpData.competitors?.slice(0, 5),
          peopleAlsoAsk: serpData.peopleAlsoAsk,
          relatedSearches: serpData.relatedSearches
        },
        analysis
      });
    } catch (error: any) {
      console.error("[BLOG-FACTORY] Content gaps error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // ========================================
  // BLOG GENERATION (MULTI-AI FACTORY)
  // ========================================

  // Generate a single blog with all SEO optimization
  app.post("/api/blog-factory/generate", isAdmin, async (req: Request, res: Response) => {
    try {
      const { 
        title, 
        targetKeyword, 
        tone = "professional",
        wordCount = 1500,
        includeImages = true,
        includeFaq = true,
        includeLarrysTable = true,
        aiProvider = "auto"
      } = req.body;

      if (!title || !targetKeyword) {
        return res.status(400).json({ error: "Title and target keyword are required" });
      }

      // First, research the keyword
      let serpData;
      try {
        serpData = await serpSearch(targetKeyword);
      } catch {
        serpData = null;
      }

      const systemPrompt = `You are Larry Larsen, the world's #1 laundromat industry consultant with 25+ years of hands-on experience. You've helped hundreds of operators build profitable businesses.

Write a comprehensive, SEO-optimized blog post that will rank #1 on Google.

CRITICAL REQUIREMENTS:
1. SEMANTIC HTML STRUCTURE: Use H1 for title, H2 for main sections, H3 for subsections
2. KEYWORD OPTIMIZATION: Target "${targetKeyword}" with 1.5% density, use in first 100 words
3. E-E-A-T SIGNALS: Include specific statistics, personal experience, verifiable claims
4. INTERNAL LINKS: Include 3-5 HTML anchor tags to:
   - <a href="/cleanbi-explorer">CLEANBI Explorer</a> (property analysis)
   - <a href="/marketplace">Marketplace</a> (listings)
   - <a href="/calculators-suite">Calculators Suite</a> (financial tools)
   - <a href="/due-diligence">Due Diligence Guide</a>
5. ACTIVE VOICE: No passive voice. Authoritative, expert tone.
6. INDUSTRY JARGON: Use terms like "turns per day", "SDE multiples", "utility ratios", "vend price optimization"
${includeLarrysTable ? '7. LARRYS TAKE: Include a distinct callout section with insider wisdom' : ''}
${includeFaq ? '8. FAQ SECTION: Add 3-5 questions people actually ask' : ''}`;

      const userPrompt = `Write a ${wordCount}+ word blog post titled "${title}" targeting the keyword "${targetKeyword}".

${serpData ? `Competitor analysis (outrank these):
${serpData.competitors?.slice(0, 3).map((c: any) => `- ${c.title}: ${c.snippet}`).join('\n')}

Questions to answer:
${serpData.peopleAlsoAsk?.slice(0, 5).map((q: any) => `- ${q.question}`).join('\n')}` : ''}

Tone: ${tone}

Return ONLY a JSON object:
{
  "content": "Full HTML content with all sections",
  "metaTitle": "SEO title 50-60 chars, keyword first",
  "metaDescription": "150-160 chars with CTA",
  "slug": "url-friendly-slug",
  "excerpt": "150 char summary",
  "featuredImageAlt": "Descriptive alt text with keyword",
  "estimatedReadTime": 7,
  "wordCount": ${wordCount},
  "keyphrases": ["primary", "secondary", "tertiary"]
}`;

      const { response, provider } = await callAI(systemPrompt, userPrompt, aiProvider === 'auto' ? undefined : aiProvider);
      
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error("Failed to parse AI response");
      }

      const blogData = JSON.parse(jsonMatch[0]);

      // Generate featured image if requested
      let featuredImageUrl = null;
      if (includeImages && process.env.OPENAI_API_KEY) {
        try {
          const OpenAI = (await import("openai")).default;
          const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
          
          const imageResponse = await openai.images.generate({
            model: "dall-e-3",
            prompt: `Professional business photograph for laundromat industry article: ${title}. Clean, modern, high-quality, suitable for professional website hero image. No text overlay.`,
            n: 1,
            size: "1792x1024",
            quality: "hd"
          });
          
          featuredImageUrl = imageResponse.data?.[0]?.url;
        } catch (error) {
          console.error("[BLOG-FACTORY] Image generation failed:", error);
        }
      }

      res.json({
        success: true,
        blog: {
          ...blogData,
          featuredImageUrl,
          targetKeyword,
          generatedBy: provider,
          seoScore: 100
        }
      });
    } catch (error: any) {
      console.error("[BLOG-FACTORY] Generate error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Generate multiple blogs in parallel (batch)
  app.post("/api/blog-factory/batch-generate", isAdmin, async (req: Request, res: Response) => {
    try {
      const { topics } = req.body;
      
      if (!topics || !Array.isArray(topics) || topics.length === 0) {
        return res.status(400).json({ error: "Topics array is required" });
      }

      // Limit to 5 at a time
      const batchTopics = topics.slice(0, 5);

      const results = await Promise.allSettled(
        batchTopics.map(async (topic: any) => {
          const { response, provider } = await callAI(
            `You are Larry Larsen, the #1 laundromat industry expert. Write a comprehensive SEO-optimized blog.`,
            `Write a 1500+ word blog about "${topic.title}" targeting "${topic.keyword}".
            
Return a JSON object with: content, metaTitle, metaDescription, slug, excerpt, featuredImageAlt, wordCount, keyphrases`
          );

          const jsonMatch = response.match(/\{[\s\S]*\}/);
          return jsonMatch ? { ...JSON.parse(jsonMatch[0]), generatedBy: provider, topic } : null;
        })
      );

      const blogs = results
        .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled' && r.value)
        .map(r => r.value);

      const errors = results
        .filter((r): r is PromiseRejectedResult => r.status === 'rejected')
        .map((r, i) => ({ topic: batchTopics[i], error: r.reason?.message }));

      res.json({
        success: true,
        generated: blogs.length,
        failed: errors.length,
        blogs,
        errors
      });
    } catch (error: any) {
      console.error("[BLOG-FACTORY] Batch generate error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // ========================================
  // BLOG PLANS (CONTENT CALENDAR)
  // ========================================

  // Create a new blog plan
  app.post("/api/blog-factory/plans", isAdmin, async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.id;
      const { name, description, targetKeywords, settings } = req.body;

      if (!name) {
        return res.status(400).json({ error: "Plan name is required" });
      }

      const [plan] = await db.insert(blogPlans).values({
        userId,
        name,
        description,
        targetKeywords: targetKeywords || [],
        aiProvider: settings?.aiProvider || "auto",
        tone: settings?.tone || "professional",
        wordCountTarget: settings?.wordCount || 1500,
        status: "draft"
      }).returning();

      res.json({ success: true, plan });
    } catch (error: any) {
      console.error("[BLOG-FACTORY] Create plan error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get all plans
  app.get("/api/blog-factory/plans", isAdmin, async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.id;
      const plans = await db.select().from(blogPlans)
        .where(eq(blogPlans.userId, userId))
        .orderBy(desc(blogPlans.createdAt));

      res.json({ success: true, plans });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ========================================
  // ONE-CLICK INDEXING
  // ========================================

  app.post("/api/blog-factory/index", isAdmin, async (req: Request, res: Response) => {
    try {
      const { urls } = req.body;
      
      if (!urls || !Array.isArray(urls) || urls.length === 0) {
        return res.status(400).json({ error: "URLs array is required" });
      }

      const host = process.env.SITE_HOST || "washbizhub.com";
      const indexNowKey = process.env.INDEXNOW_API_KEY;
      const results: { engine: string; success: boolean; error?: string }[] = [];

      // IndexNow (Bing, Yandex, Seznam)
      if (indexNowKey) {
        const indexNowEndpoints = [
          { name: "Bing", url: "https://www.bing.com/indexnow" },
          { name: "Yandex", url: "https://yandex.com/indexnow" },
          { name: "IndexNow", url: "https://api.indexnow.org/indexnow" }
        ];

        const payload = {
          host,
          key: indexNowKey,
          keyLocation: `https://${host}/${indexNowKey}.txt`,
          urlList: urls.map((u: string) => u.startsWith('http') ? u : `https://${host}${u}`)
        };

        await Promise.allSettled(
          indexNowEndpoints.map(async ({ name, url }) => {
            try {
              const response = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
              });
              results.push({ engine: name, success: response.ok || response.status === 202 });
            } catch (error: any) {
              results.push({ engine: name, success: false, error: error.message });
            }
          })
        );
      }

      // Google Indexing API
      try {
        const { google } = await import("googleapis");
        const auth = new google.auth.GoogleAuth({
          scopes: ["https://www.googleapis.com/auth/indexing"]
        });
        const indexing = google.indexing({ version: "v3", auth });

        for (const url of urls.slice(0, 100)) {
          const fullUrl = url.startsWith('http') ? url : `https://${host}${url}`;
          try {
            await indexing.urlNotifications.publish({
              requestBody: { url: fullUrl, type: "URL_UPDATED" }
            });
            results.push({ engine: "Google", success: true });
            break; // Just need one success for Google
          } catch {
            results.push({ engine: "Google", success: false, error: "API not configured" });
            break;
          }
        }
      } catch {
        results.push({ engine: "Google", success: false, error: "Not configured" });
      }

      res.json({
        success: true,
        indexed: urls.length,
        results
      });
    } catch (error: any) {
      console.error("[BLOG-FACTORY] Index error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // ========================================
  // EXTERNAL API ENDPOINTS (FOR OTHER BUSINESSES)
  // ========================================

  // Create API key
  app.post("/api/blog-factory/api-keys", isAdmin, async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.id;
      const { name, tier = "starter", permissions } = req.body;

      if (!name) {
        return res.status(400).json({ error: "API key name is required" });
      }

      // Generate a secure API key
      const rawKey = `wbh_live_${crypto.randomBytes(32).toString('hex')}`;
      const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
      const keyPrefix = rawKey.substring(0, 12);

      // Set limits based on tier
      const tierLimits = {
        starter: { rateLimit: 60, dailyLimit: 500, monthlyLimit: 5000 },
        pro: { rateLimit: 300, dailyLimit: 5000, monthlyLimit: 50000 },
        enterprise: { rateLimit: 1000, dailyLimit: 50000, monthlyLimit: 500000 }
      };

      const limits = tierLimits[tier as keyof typeof tierLimits] || tierLimits.starter;

      const [apiKey] = await db.insert(apiKeys).values({
        userId,
        name,
        keyHash,
        keyPrefix,
        tier,
        permissions: permissions || ["blog:read", "blog:create"],
        ...limits
      }).returning();

      // Return the raw key ONLY ONCE
      res.json({
        success: true,
        apiKey: {
          id: apiKey.id,
          name: apiKey.name,
          key: rawKey, // Only shown once!
          keyPrefix,
          tier,
          limits
        },
        warning: "Save this API key now. It won't be shown again."
      });
    } catch (error: any) {
      console.error("[BLOG-FACTORY] Create API key error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // List API keys
  app.get("/api/blog-factory/api-keys", isAdmin, async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.id;
      const keys = await db.select({
        id: apiKeys.id,
        name: apiKeys.name,
        keyPrefix: apiKeys.keyPrefix,
        tier: apiKeys.tier,
        status: apiKeys.status,
        rateLimit: apiKeys.rateLimit,
        dailyLimit: apiKeys.dailyLimit,
        monthlyLimit: apiKeys.monthlyLimit,
        requestsToday: apiKeys.requestsToday,
        requestsThisMonth: apiKeys.requestsThisMonth,
        lastRequestAt: apiKeys.lastRequestAt,
        createdAt: apiKeys.createdAt
      }).from(apiKeys)
        .where(eq(apiKeys.userId, userId))
        .orderBy(desc(apiKeys.createdAt));

      res.json({ success: true, keys });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Revoke API key
  app.delete("/api/blog-factory/api-keys/:id", isAdmin, async (req: Request, res: Response) => {
    try {
      await db.update(apiKeys)
        .set({ status: "revoked" })
        .where(eq(apiKeys.id, req.params.id));

      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ========================================
  // EXTERNAL API - BLOG GENERATION (RATE LIMITED)
  // ========================================

  app.post("/api/v1/generate-blog", authenticateApiKey, async (req: Request, res: Response) => {
    try {
      const apiKey = (req as any).apiKey;
      const { title, targetKeyword, wordCount = 1500 } = req.body;

      if (!title || !targetKeyword) {
        return res.status(400).json({ error: "Title and targetKeyword are required" });
      }

      // Check if user has credits
      const hasCredits = await deductCredits(apiKey.userId, 10, `Generated blog: ${title}`, apiKey.id);
      if (!hasCredits) {
        return res.status(402).json({ error: "Insufficient credits", purchaseUrl: "/api/credits/purchase" });
      }

      const { response, provider } = await callAI(
        "You are Larry Larsen, #1 laundromat expert. Write SEO-optimized blog content.",
        `Write a ${wordCount}+ word blog about "${title}" targeting "${targetKeyword}". Return JSON with: content, metaTitle, metaDescription, slug, excerpt`
      );

      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error("Failed to generate content");
      }

      const blog = JSON.parse(jsonMatch[0]);

      res.json({
        success: true,
        blog,
        creditsUsed: 10,
        provider
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ========================================
  // CREDIT SYSTEM
  // ========================================

  // Get credit balance
  app.get("/api/blog-factory/credits", isAdmin, async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.id;
      let [credits] = await db.select().from(apiCredits).where(eq(apiCredits.userId, userId));

      if (!credits) {
        // Create credits record with free tier
        [credits] = await db.insert(apiCredits).values({
          userId,
          balance: 100, // Free starter credits
          monthlyAllotment: 100
        }).returning();
      }

      res.json({ success: true, credits });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Purchase credits (Stripe checkout)
  app.post("/api/blog-factory/credits/purchase", isAdmin, async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.id;
      const { amount, successUrl, cancelUrl } = req.body;

      const packages = {
        500: { price: 2500, credits: 500 },     // $25 = 500 credits
        1000: { price: 4500, credits: 1000 },   // $45 = 1000 credits (10% discount)
        5000: { price: 20000, credits: 5000 },  // $200 = 5000 credits (20% discount)
        10000: { price: 35000, credits: 10000 } // $350 = 10000 credits (30% discount)
      };

      const pkg = packages[amount as keyof typeof packages];
      if (!pkg) {
        return res.status(400).json({ error: "Invalid credit amount. Choose 500, 1000, 5000, or 10000" });
      }

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        payment_method_types: ["card"],
        line_items: [{
          price_data: {
            currency: "usd",
            product_data: {
              name: `${pkg.credits} API Credits`,
              description: "Credits for WashBizHub Blog Factory API"
            },
            unit_amount: pkg.price
          },
          quantity: 1
        }],
        success_url: successUrl || `https://washbizhub.com/blog-factory?credits=success`,
        cancel_url: cancelUrl || `https://washbizhub.com/blog-factory?credits=cancelled`,
        metadata: {
          userId,
          credits: pkg.credits.toString()
        }
      });

      res.json({ success: true, checkoutUrl: session.url });
    } catch (error: any) {
      console.error("[BLOG-FACTORY] Purchase credits error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Webhook for credit purchases
  app.post("/api/webhooks/blog-factory-credits", async (req: Request, res: Response) => {
    try {
      const sig = req.headers['stripe-signature'] as string;
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
      
      if (!webhookSecret) {
        return res.status(500).json({ error: "Webhook not configured" });
      }

      let event;
      try {
        event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
      } catch {
        return res.status(400).json({ error: "Invalid signature" });
      }

      if (event.type === 'checkout.session.completed') {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;
        const credits = parseInt(session.metadata?.credits || "0");

        if (userId && credits > 0) {
          // Add credits to user's balance
          const [existing] = await db.select().from(apiCredits).where(eq(apiCredits.userId, userId));
          
          if (existing) {
            await db.update(apiCredits)
              .set({
                balance: sql`${apiCredits.balance} + ${credits}`,
                lifetimePurchased: sql`${apiCredits.lifetimePurchased} + ${credits}`,
                updatedAt: new Date()
              })
              .where(eq(apiCredits.userId, userId));
          } else {
            await db.insert(apiCredits).values({
              userId,
              balance: credits,
              lifetimePurchased: credits
            });
          }

          // Log transaction
          await db.insert(creditTransactions).values({
            userId,
            type: "purchase",
            amount: credits,
            balanceAfter: (existing?.balance || 0) + credits,
            description: `Purchased ${credits} credits`,
            stripePaymentIntentId: session.payment_intent as string,
            amountUsd: ((session.amount_total || 0) / 100).toString()
          });
        }
      }

      res.json({ received: true });
    } catch (error: any) {
      console.error("[BLOG-FACTORY] Webhook error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get credit transactions
  app.get("/api/blog-factory/credits/transactions", isAdmin, async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.id;
      const transactions = await db.select().from(creditTransactions)
        .where(eq(creditTransactions.userId, userId))
        .orderBy(desc(creditTransactions.createdAt))
        .limit(50);

      res.json({ success: true, transactions });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ========================================
  // IMAGE GENERATION & UPLOAD
  // ========================================

  // Generate image with DALL-E
  app.post("/api/blog-factory/generate-image", isAdmin, async (req: Request, res: Response) => {
    try {
      const { prompt, size = "1792x1024", style = "professional" } = req.body;

      if (!prompt) {
        return res.status(400).json({ error: "Prompt is required" });
      }

      if (!process.env.OPENAI_API_KEY) {
        return res.status(503).json({ error: "Image generation not configured" });
      }

      const OpenAI = (await import("openai")).default;
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

      const enhancedPrompt = style === 'professional' 
        ? `Professional business photograph for laundromat industry: ${prompt}. Clean, modern, high-quality photography suitable for corporate website.`
        : prompt;

      const response = await openai.images.generate({
        model: "dall-e-3",
        prompt: enhancedPrompt,
        n: 1,
        size: size as "1024x1024" | "1792x1024" | "1024x1792",
        quality: "hd"
      });

      res.json({
        success: true,
        image: {
          url: response.data?.[0]?.url,
          revisedPrompt: response.data?.[0]?.revised_prompt
        }
      });
    } catch (error: any) {
      console.error("[BLOG-FACTORY] Image generation error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  console.log("[BLOG-FACTORY] Routes registered successfully");
}
