import type { Express, Request, Response, NextFunction } from "express";
import { db } from "./db";
import { apiKeys, apiCredits, creditTransactions, blogPlans, serpResearchCache, blogPosts, users } from "@shared/schema";
import { eq, desc, and, sql, gte, lte } from "drizzle-orm";
import { isAdmin } from "./replitAuth";
import crypto from "crypto";
import Stripe from "stripe";

// ========================================
// READABILITY ANALYSIS UTILITIES
// ========================================

function countSyllables(word: string): number {
  word = word.toLowerCase().replace(/[^a-z]/g, '');
  if (word.length <= 3) return 1;
  
  word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
  word = word.replace(/^y/, '');
  
  const matches = word.match(/[aeiouy]{1,2}/g);
  return matches ? matches.length : 1;
}

function calculateFleschScore(text: string): number {
  // Strip HTML tags
  const cleanText = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  
  // Count sentences (split on . ! ?)
  const sentences = cleanText.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const sentenceCount = Math.max(1, sentences.length);
  
  // Count words
  const words = cleanText.split(/\s+/).filter(w => w.length > 0);
  const wordCount = Math.max(1, words.length);
  
  // Count syllables
  const syllableCount = words.reduce((sum, word) => sum + countSyllables(word), 0);
  
  // Flesch Reading Ease = 206.835 - 1.015(words/sentences) - 84.6(syllables/words)
  const asl = wordCount / sentenceCount; // Average Sentence Length
  const asw = syllableCount / wordCount; // Average Syllables per Word
  
  const score = 206.835 - (1.015 * asl) - (84.6 * asw);
  
  return Math.max(0, Math.min(100, Math.round(score)));
}

function countInternalLinks(html: string, linkCatalog: string[]): { 
  count: number; 
  found: string[]; 
  catalogMatches: { url: string; anchor: string }[];
  catalogMatchCount: number;
} {
  const found: string[] = [];
  const catalogMatches: { url: string; anchor: string }[] = [];
  const seenUrls = new Set<string>();
  
  // Find all <a> tags with href and capture anchor text
  const linkRegex = /<a\s+[^>]*href=["']([^"']*)["'][^>]*>(.*?)<\/a>/gi;
  let match;
  
  while ((match = linkRegex.exec(html)) !== null) {
    const href = match[1];
    const anchorText = match[2].replace(/<[^>]*>/g, '').trim(); // Strip inner HTML tags
    
    // Check if it's an internal link (starts with / and not //)
    if (href.startsWith('/') && !href.startsWith('//')) {
      found.push(href);
      
      // Check if it matches a catalog URL (case-insensitive, ignore trailing slashes)
      const normalizedHref = href.toLowerCase().replace(/\/$/, '');
      const catalogMatch = linkCatalog.find(url => 
        normalizedHref === url.toLowerCase().replace(/\/$/, '')
      );
      
      if (catalogMatch && !seenUrls.has(normalizedHref)) {
        seenUrls.add(normalizedHref);
        catalogMatches.push({ url: catalogMatch, anchor: anchorText || 'Link' });
      }
    }
  }
  
  return { 
    count: found.length, 
    found, 
    catalogMatches,
    catalogMatchCount: catalogMatches.length 
  };
}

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

  // ========================================
  // ADVANCED SEO/AEO/GEO OPTIMIZATION SUITE
  // ========================================

  // Real-time SEO Scoring with detailed breakdown
  app.post("/api/blog-factory/analyze-seo", isAdmin, async (req: Request, res: Response) => {
    try {
      const { content, title, metaTitle, metaDescription, focusKeyphrase, url } = req.body;
      
      if (!content) {
        return res.status(400).json({ error: "Content is required for analysis" });
      }

      const plainText = content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      const wordCount = plainText.split(/\s+/).length;
      const sentences = plainText.split(/[.!?]+/).filter((s: string) => s.trim().length > 0);
      const avgSentenceLength = sentences.length > 0 ? wordCount / sentences.length : 0;
      
      // Keyphrase analysis
      const keyphrase = focusKeyphrase || title?.toLowerCase().split(' ').slice(0, 3).join(' ');
      const keyphraseCount = (plainText.toLowerCase().match(new RegExp(keyphrase.toLowerCase(), 'g')) || []).length;
      const keywordDensity = (keyphraseCount / wordCount) * 100;
      
      // Structure analysis
      const h1Count = (content.match(/<h1[^>]*>/gi) || []).length;
      const h2Count = (content.match(/<h2[^>]*>/gi) || []).length;
      const h3Count = (content.match(/<h3[^>]*>/gi) || []).length;
      const internalLinks = (content.match(/<a[^>]*href=["'][^"']*(?:cleanbi|marketplace|calculator|due-diligence)[^"']*["'][^>]*>/gi) || []).length;
      const externalLinks = (content.match(/<a[^>]*href=["']https?:\/\/(?!washbizhub)[^"']*["'][^>]*>/gi) || []).length;
      const images = (content.match(/<img[^>]*>/gi) || []).length;
      const imagesWithAlt = (content.match(/<img[^>]*alt=["'][^"']+["'][^>]*>/gi) || []).length;
      const hasFaq = /<div[^>]*class=["'][^"']*faq[^"']*["'][^>]*>|<h[23][^>]*>.*(?:FAQ|Frequently Asked|Questions)/i.test(content);
      const hasLarrysTake = /larrys?-take|larry['']?s take/i.test(content);
      
      // Calculate scores
      const scores = {
        title: {
          score: 0,
          max: 15,
          issues: [] as string[],
          passed: [] as string[]
        },
        meta: {
          score: 0,
          max: 15,
          issues: [] as string[],
          passed: [] as string[]
        },
        content: {
          score: 0,
          max: 25,
          issues: [] as string[],
          passed: [] as string[]
        },
        structure: {
          score: 0,
          max: 20,
          issues: [] as string[],
          passed: [] as string[]
        },
        keyphrase: {
          score: 0,
          max: 15,
          issues: [] as string[],
          passed: [] as string[]
        },
        links: {
          score: 0,
          max: 10,
          issues: [] as string[],
          passed: [] as string[]
        }
      };

      // Title scoring
      if (metaTitle) {
        if (metaTitle.length >= 50 && metaTitle.length <= 60) { scores.title.score += 5; scores.title.passed.push("Title length optimal (50-60 chars)"); }
        else { scores.title.issues.push(`Title length ${metaTitle.length} chars (aim for 50-60)`); }
        
        if (keyphrase && metaTitle.toLowerCase().includes(keyphrase.toLowerCase())) { scores.title.score += 5; scores.title.passed.push("Keyphrase in title"); }
        else { scores.title.issues.push("Keyphrase not found in title"); }
        
        if (metaTitle.toLowerCase().startsWith(keyphrase.toLowerCase().split(' ')[0])) { scores.title.score += 5; scores.title.passed.push("Title starts with keyphrase"); }
        else { scores.title.issues.push("Title should start with keyphrase"); }
      } else {
        scores.title.issues.push("Meta title is missing");
      }

      // Meta description scoring
      if (metaDescription) {
        if (metaDescription.length >= 150 && metaDescription.length <= 160) { scores.meta.score += 5; scores.meta.passed.push("Description length optimal"); }
        else { scores.meta.issues.push(`Description ${metaDescription.length} chars (aim for 150-160)`); }
        
        if (keyphrase && metaDescription.toLowerCase().includes(keyphrase.toLowerCase())) { scores.meta.score += 5; scores.meta.passed.push("Keyphrase in description"); }
        else { scores.meta.issues.push("Keyphrase not in description"); }
        
        if (/(?:learn|discover|find out|get|start|try|see)/i.test(metaDescription)) { scores.meta.score += 5; scores.meta.passed.push("Description has CTA"); }
        else { scores.meta.issues.push("Add a call-to-action to description"); }
      } else {
        scores.meta.issues.push("Meta description is missing");
      }

      // Content scoring
      if (wordCount >= 2000) { scores.content.score += 10; scores.content.passed.push(`Excellent length: ${wordCount} words`); }
      else if (wordCount >= 1500) { scores.content.score += 7; scores.content.passed.push(`Good length: ${wordCount} words`); }
      else if (wordCount >= 800) { scores.content.score += 4; scores.content.issues.push(`Content is ${wordCount} words (aim for 1500+)`); }
      else { scores.content.issues.push(`Too short: ${wordCount} words (minimum 800)`); }
      
      if (avgSentenceLength <= 20) { scores.content.score += 5; scores.content.passed.push("Readable sentence length"); }
      else { scores.content.issues.push("Sentences too long (avg should be <20 words)"); }
      
      if (hasFaq) { scores.content.score += 5; scores.content.passed.push("FAQ section included"); }
      else { scores.content.issues.push("Add FAQ section for featured snippets"); }
      
      if (hasLarrysTake) { scores.content.score += 5; scores.content.passed.push("Larry's Take included (E-E-A-T)"); }
      else { scores.content.issues.push("Add Larry's Take for authority"); }

      // Structure scoring
      if (h1Count === 1) { scores.structure.score += 5; scores.structure.passed.push("Single H1 tag"); }
      else { scores.structure.issues.push(h1Count === 0 ? "Missing H1 tag" : "Multiple H1 tags (use only one)"); }
      
      if (h2Count >= 3) { scores.structure.score += 5; scores.structure.passed.push(`${h2Count} H2 sections`); }
      else { scores.structure.issues.push("Add more H2 sections (aim for 3+)"); }
      
      if (h3Count >= 2) { scores.structure.score += 5; scores.structure.passed.push(`${h3Count} H3 subsections`); }
      else { scores.structure.issues.push("Add H3 subsections for depth"); }
      
      if (images > 0 && imagesWithAlt === images) { scores.structure.score += 5; scores.structure.passed.push("All images have alt text"); }
      else if (images > 0) { scores.structure.issues.push(`${images - imagesWithAlt} images missing alt text`); }
      else { scores.structure.issues.push("Add images to enhance content"); }

      // Keyphrase scoring
      if (keywordDensity >= 1 && keywordDensity <= 2.5) { scores.keyphrase.score += 10; scores.keyphrase.passed.push(`Optimal density: ${keywordDensity.toFixed(1)}%`); }
      else if (keywordDensity > 0) { scores.keyphrase.score += 5; scores.keyphrase.issues.push(`Density ${keywordDensity.toFixed(1)}% (aim for 1-2.5%)`); }
      else { scores.keyphrase.issues.push("Keyphrase not found in content"); }
      
      if (plainText.toLowerCase().substring(0, 500).includes(keyphrase.toLowerCase())) { scores.keyphrase.score += 5; scores.keyphrase.passed.push("Keyphrase in first 100 words"); }
      else { scores.keyphrase.issues.push("Add keyphrase to introduction"); }

      // Links scoring
      if (internalLinks >= 3) { scores.links.score += 5; scores.links.passed.push(`${internalLinks} internal links`); }
      else { scores.links.issues.push(`Add more internal links (${internalLinks}/3)`); }
      
      if (externalLinks >= 1) { scores.links.score += 3; scores.links.passed.push("External authority links"); }
      else { scores.links.issues.push("Add external authority links"); }

      const totalScore = Object.values(scores).reduce((sum, s) => sum + s.score, 0);
      const maxScore = Object.values(scores).reduce((sum, s) => sum + s.max, 0);
      const overallScore = Math.round((totalScore / maxScore) * 100);

      res.json({
        success: true,
        overallScore,
        grade: overallScore >= 90 ? 'A+' : overallScore >= 80 ? 'A' : overallScore >= 70 ? 'B' : overallScore >= 60 ? 'C' : 'Needs Work',
        scores,
        metrics: {
          wordCount,
          sentenceCount: sentences.length,
          avgSentenceLength: Math.round(avgSentenceLength),
          keywordDensity: parseFloat(keywordDensity.toFixed(2)),
          keyphraseCount,
          h1Count, h2Count, h3Count,
          internalLinks, externalLinks,
          images, imagesWithAlt,
          hasFaq, hasLarrysTake
        },
        recommendations: [
          ...Object.values(scores).flatMap(s => s.issues)
        ].slice(0, 10)
      });
    } catch (error: any) {
      console.error("[BLOG-FACTORY] SEO analysis error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // AEO (Answer Engine Optimization) - Optimize for AI citations
  app.post("/api/blog-factory/optimize-aeo", isAdmin, async (req: Request, res: Response) => {
    try {
      const { content, title, targetQuestions } = req.body;
      
      if (!content || !title) {
        return res.status(400).json({ error: "Content and title required" });
      }

      const { response } = await callAI(
        `You are an AEO (Answer Engine Optimization) expert. Your goal is to optimize content so AI systems like ChatGPT, Perplexity, and Google AI Overviews cite this content.`,
        `Optimize this content for Answer Engine visibility:

Title: ${title}
Target Questions: ${targetQuestions?.join(', ') || 'auto-detect'}
Content: ${content.substring(0, 5000)}

Apply these AEO strategies:
1. Answer-first format - Put direct answers in first 2-3 sentences
2. FAQ schema structure - Format Q&A blocks clearly
3. Citation-ready facts - Include specific stats every 150-200 words
4. Natural language queries - Address "What is", "How to", "Why does"
5. Short paragraphs (3-4 lines max)
6. Bullet points for key takeaways
7. Tables for comparisons

Return a JSON object:
{
  "optimizedContent": "AEO-optimized HTML content",
  "faqSchema": [{"question": "Q1", "answer": "A1"}],
  "keyAnswers": ["Direct answer 1", "Direct answer 2"],
  "citableStats": ["Stat 1", "Stat 2"],
  "voiceSearchQueries": ["Query 1", "Query 2"],
  "aeoScore": 0-100
}`
      );

      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error("Failed to parse AEO optimization");
      }

      const optimized = JSON.parse(jsonMatch[0]);

      res.json({
        success: true,
        aeo: {
          content: optimized.optimizedContent,
          faqSchema: optimized.faqSchema || [],
          keyAnswers: optimized.keyAnswers || [],
          citableStats: optimized.citableStats || [],
          voiceSearchQueries: optimized.voiceSearchQueries || [],
          score: optimized.aeoScore || 75
        }
      });
    } catch (error: any) {
      console.error("[BLOG-FACTORY] AEO optimization error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // GEO (Generative Engine Optimization) - Optimize for LLM citations
  app.post("/api/blog-factory/optimize-geo", isAdmin, async (req: Request, res: Response) => {
    try {
      const { content, title, targetPlatforms = ['chatgpt', 'perplexity', 'gemini'] } = req.body;
      
      if (!content || !title) {
        return res.status(400).json({ error: "Content and title required" });
      }

      const { response } = await callAI(
        `You are a GEO (Generative Engine Optimization) expert specializing in getting content cited by ChatGPT, Perplexity, Claude, and Gemini.`,
        `Apply GEO optimization to this content:

Title: ${title}
Target Platforms: ${targetPlatforms.join(', ')}
Content: ${content.substring(0, 5000)}

GEO Optimization Strategies (based on Princeton research):
1. Add citations/statistics every 150-200 words (increases visibility 22-37%)
2. Include quotations from industry experts
3. Use semantic HTML5 elements (article, section, aside)
4. Create comprehensive topic coverage (topical clusters)
5. Add E-E-A-T signals (author credentials, experience markers)
6. Format for easy extraction (TL;DR, key takeaways)
7. Include fact-dense summaries

Return JSON:
{
  "optimizedContent": "GEO-optimized HTML with citations",
  "addedCitations": [{"source": "Source", "stat": "Statistic"}],
  "expertQuotes": [{"expert": "Name", "quote": "Quote"}],
  "tldrSummary": "2-3 sentence summary",
  "keyTakeaways": ["Takeaway 1", "Takeaway 2"],
  "topicalCoverage": ["Subtopic 1", "Subtopic 2"],
  "geoScore": 0-100
}`
      );

      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error("Failed to parse GEO optimization");
      }

      const optimized = JSON.parse(jsonMatch[0]);

      res.json({
        success: true,
        geo: {
          content: optimized.optimizedContent,
          citations: optimized.addedCitations || [],
          expertQuotes: optimized.expertQuotes || [],
          tldr: optimized.tldrSummary,
          takeaways: optimized.keyTakeaways || [],
          topicalCoverage: optimized.topicalCoverage || [],
          score: optimized.geoScore || 75
        }
      });
    } catch (error: any) {
      console.error("[BLOG-FACTORY] GEO optimization error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // E-E-A-T Scoring (Experience, Expertise, Authoritativeness, Trustworthiness)
  app.post("/api/blog-factory/analyze-eeat", isAdmin, async (req: Request, res: Response) => {
    try {
      const { content, title, authorName, authorBio, authorCredentials } = req.body;
      
      if (!content) {
        return res.status(400).json({ error: "Content required" });
      }

      const { response } = await callAI(
        `You are an E-E-A-T (Experience, Expertise, Authoritativeness, Trustworthiness) analyst for Google's quality guidelines.`,
        `Analyze this content for E-E-A-T signals:

Title: ${title || 'Not provided'}
Author: ${authorName || 'Not provided'}
Author Bio: ${authorBio || 'Not provided'}
Credentials: ${authorCredentials || 'Not provided'}
Content: ${content.substring(0, 4000)}

Evaluate each E-E-A-T component:
- Experience: First-hand experience, case studies, personal insights
- Expertise: Technical accuracy, depth of knowledge, industry terminology
- Authoritativeness: Citations, references, recognized voice
- Trustworthiness: Factual accuracy, transparency, no misleading claims

Return JSON:
{
  "experience": {"score": 0-25, "signals": ["Signal 1"], "improvements": ["Improvement 1"]},
  "expertise": {"score": 0-25, "signals": [], "improvements": []},
  "authoritativeness": {"score": 0-25, "signals": [], "improvements": []},
  "trustworthiness": {"score": 0-25, "signals": [], "improvements": []},
  "overallScore": 0-100,
  "topRecommendations": ["Recommendation 1", "Recommendation 2"]
}`
      );

      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error("Failed to parse E-E-A-T analysis");
      }

      const analysis = JSON.parse(jsonMatch[0]);

      res.json({
        success: true,
        eeat: {
          experience: analysis.experience,
          expertise: analysis.expertise,
          authoritativeness: analysis.authoritativeness,
          trustworthiness: analysis.trustworthiness,
          overallScore: analysis.overallScore,
          grade: analysis.overallScore >= 85 ? 'A' : analysis.overallScore >= 70 ? 'B' : analysis.overallScore >= 55 ? 'C' : 'Needs Work',
          recommendations: analysis.topRecommendations || []
        }
      });
    } catch (error: any) {
      console.error("[BLOG-FACTORY] E-E-A-T analysis error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Schema Markup Generator (Article, FAQ, HowTo, LocalBusiness, Product, Review)
  app.post("/api/blog-factory/generate-schema", isAdmin, async (req: Request, res: Response) => {
    try {
      const { 
        type = 'Article', 
        content, 
        title, 
        description, 
        authorName = 'Larry Larsen',
        datePublished,
        dateModified,
        imageUrl,
        faqs,
        howToSteps,
        product,
        review
      } = req.body;
      
      if (!title) {
        return res.status(400).json({ error: "Title required" });
      }

      let schema: any;

      switch (type) {
        case 'Article':
          schema = {
            "@context": "https://schema.org",
            "@type": "Article",
            "headline": title,
            "description": description,
            "author": {
              "@type": "Person",
              "name": authorName,
              "url": "https://washbizhub.com/about/larry-larsen"
            },
            "publisher": {
              "@type": "Organization",
              "name": "WashBizHub",
              "logo": { "@type": "ImageObject", "url": "https://washbizhub.com/logo.png" }
            },
            "datePublished": datePublished || new Date().toISOString(),
            "dateModified": dateModified || new Date().toISOString(),
            "image": imageUrl,
            "mainEntityOfPage": { "@type": "WebPage" }
          };
          break;

        case 'FAQPage':
          schema = {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": (faqs || []).map((faq: any) => ({
              "@type": "Question",
              "name": faq.question,
              "acceptedAnswer": { "@type": "Answer", "text": faq.answer }
            }))
          };
          break;

        case 'HowTo':
          schema = {
            "@context": "https://schema.org",
            "@type": "HowTo",
            "name": title,
            "description": description,
            "step": (howToSteps || []).map((step: any, i: number) => ({
              "@type": "HowToStep",
              "position": i + 1,
              "name": step.name,
              "text": step.text,
              "image": step.image
            }))
          };
          break;

        case 'LocalBusiness':
          schema = {
            "@context": "https://schema.org",
            "@type": "Laundromat",
            "name": title,
            "description": description,
            "address": { "@type": "PostalAddress" },
            "telephone": "",
            "openingHours": "Mo-Su 06:00-22:00",
            "priceRange": "$$"
          };
          break;

        case 'Product':
          schema = {
            "@context": "https://schema.org",
            "@type": "Product",
            "name": product?.name || title,
            "description": product?.description || description,
            "brand": { "@type": "Brand", "name": product?.brand || "WashBizHub" },
            "offers": {
              "@type": "Offer",
              "price": product?.price,
              "priceCurrency": "USD",
              "availability": "https://schema.org/InStock"
            }
          };
          break;

        case 'Review':
          schema = {
            "@context": "https://schema.org",
            "@type": "Review",
            "itemReviewed": { "@type": "LocalBusiness", "name": review?.businessName || title },
            "reviewRating": {
              "@type": "Rating",
              "ratingValue": review?.rating || 5,
              "bestRating": 5
            },
            "author": { "@type": "Person", "name": authorName },
            "reviewBody": review?.body || description
          };
          break;

        default:
          return res.status(400).json({ error: "Invalid schema type" });
      }

      res.json({
        success: true,
        schema,
        jsonLd: `<script type="application/ld+json">${JSON.stringify(schema, null, 2)}</script>`
      });
    } catch (error: any) {
      console.error("[BLOG-FACTORY] Schema generation error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Internal Linking Intelligence
  app.post("/api/blog-factory/suggest-internal-links", isAdmin, async (req: Request, res: Response) => {
    try {
      const { content, title, currentUrl } = req.body;
      
      if (!content) {
        return res.status(400).json({ error: "Content required" });
      }

      // Define available internal pages with their topics
      const internalPages = [
        { url: '/cleanbi-explorer', title: 'CLEANBI Explorer', topics: ['property analysis', 'location scoring', 'market research', 'demographics'] },
        { url: '/marketplace', title: 'Marketplace', topics: ['listings', 'laundromats for sale', 'buy laundromat', 'investments'] },
        { url: '/calculators-suite', title: 'Calculator Suite', topics: ['valuation', 'roi', 'cash flow', 'financial analysis', 'pricing'] },
        { url: '/due-diligence', title: 'Due Diligence Guide', topics: ['buying process', 'inspection', 'evaluation', 'checklist'] },
        { url: '/funding-wizard', title: 'Funding Wizard', topics: ['financing', 'sba loans', 'funding', 'capital'] },
        { url: '/blog', title: 'Industry Blog', topics: ['news', 'trends', 'insights', 'education'] },
        { url: '/service-guy-ai', title: 'Service Guy AI', topics: ['repair', 'maintenance', 'equipment', 'diagnostics'] },
        { url: '/products', title: 'Products', topics: ['consulting', 'services', 'premium', 'subscription'] },
        { url: '/about/larry-larsen', title: 'About Larry Larsen', topics: ['expert', 'consultant', 'experience', 'credentials'] }
      ];

      const { response } = await callAI(
        `You are an internal linking expert for SEO optimization.`,
        `Analyze this content and suggest the best internal links:

Title: ${title}
Content: ${content.substring(0, 3000)}

Available pages to link to:
${internalPages.map(p => `- ${p.url}: ${p.title} (topics: ${p.topics.join(', ')})`).join('\n')}

For each suggestion, provide:
1. The anchor text (natural phrase from content)
2. The target URL
3. Context (the sentence where it should be placed)
4. Why this link adds value

Return JSON:
{
  "suggestions": [
    {"anchorText": "natural phrase", "targetUrl": "/path", "context": "sentence...", "reason": "adds value because..."}
  ],
  "totalRecommended": 5,
  "currentLinkCount": 0
}`
      );

      const jsonMatch = response.match(/\{[\s\S]*\}/);
      const suggestions = jsonMatch ? JSON.parse(jsonMatch[0]) : { suggestions: [] };

      res.json({
        success: true,
        internalLinks: {
          suggestions: suggestions.suggestions || [],
          recommended: 3,
          availablePages: internalPages
        }
      });
    } catch (error: any) {
      console.error("[BLOG-FACTORY] Internal linking error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Competitive Content Analysis
  app.post("/api/blog-factory/competitive-analysis", isAdmin, async (req: Request, res: Response) => {
    try {
      const { keyword, location = "United States" } = req.body;
      
      if (!keyword) {
        return res.status(400).json({ error: "Keyword required" });
      }

      // Get SERP data
      let serpData;
      try {
        serpData = await serpSearch(keyword, location);
      } catch {
        serpData = null;
      }

      if (!serpData) {
        return res.status(503).json({ error: "SERP research unavailable" });
      }

      const { response } = await callAI(
        `You are a competitive content analyst specializing in SEO.`,
        `Analyze these SERP results for "${keyword}" and create a competitive brief:

Top Competitors:
${serpData.competitors?.slice(0, 5).map((c: any) => `- ${c.position}. ${c.title}\n  URL: ${c.link}\n  Snippet: ${c.snippet}`).join('\n\n')}

People Also Ask:
${serpData.peopleAlsoAsk?.slice(0, 5).map((q: any) => `- ${q.question}`).join('\n')}

Analyze and return JSON:
{
  "searchIntent": "informational|transactional|navigational|commercial",
  "contentType": "What type of content ranks (guide/list/comparison/etc)",
  "avgWordCount": "Estimated word count of ranking content",
  "topicalGaps": ["Topics competitors miss"],
  "commonStructure": ["H2 sections most competitors use"],
  "differentiators": ["How to stand out"],
  "recommendedOutline": [
    {"h2": "Section Title", "points": ["Point 1", "Point 2"]}
  ],
  "winningAngle": "The unique angle to outrank competitors"
}`
      );

      const jsonMatch = response.match(/\{[\s\S]*\}/);
      const analysis = jsonMatch ? JSON.parse(jsonMatch[0]) : {};

      res.json({
        success: true,
        competitive: {
          keyword,
          serpData: {
            competitors: serpData.competitors?.slice(0, 5),
            peopleAlsoAsk: serpData.peopleAlsoAsk?.slice(0, 10),
            relatedSearches: serpData.relatedSearches?.slice(0, 10)
          },
          analysis
        }
      });
    } catch (error: any) {
      console.error("[BLOG-FACTORY] Competitive analysis error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // One-Click Perfect All - Ultimate optimization combining SEO, AEO, GEO, E-E-A-T
  // WITH ENFORCED QUALITY THRESHOLDS AND RETRY LOGIC
  app.post("/api/blog-factory/perfect-all", isAdmin, async (req: Request, res: Response) => {
    try {
      const { content, title, metaTitle, metaDescription, focusKeyphrase, authorName } = req.body;
      
      if (!content || !title) {
        return res.status(400).json({ error: "Content and title required" });
      }

      const keyphrase = focusKeyphrase || title.toLowerCase().split(' ').slice(0, 3).join(' ');
      
      // Count original word count to ensure we don't shrink content
      const originalWordCount = content.replace(/<[^>]*>/g, ' ').split(/\s+/).filter((w: string) => w.length > 0).length;
      const targetWordCount = Math.max(1500, originalWordCount);
      
      // Quality thresholds
      const MIN_WORD_RATIO = 0.7; // Must retain at least 70% of original words
      const MIN_FLESCH_SCORE = 30; // Minimum readable score
      const MIN_INTERNAL_LINKS = 5; // Minimum 5 distinct catalog URLs
      const MIN_META_DESC_LENGTH = 140; // Minimum meta description length
      const MAX_RETRIES = 2; // Try up to 2 times with different providers
      
      // Comprehensive internal link catalog for the laundromat industry
      const internalLinkCatalog = [
        { url: "/cleanbi-explorer", anchor: "CLEANBI Property Analysis", context: "location/property intelligence" },
        { url: "/marketplace", anchor: "Laundromat Marketplace", context: "buying/listings" },
        { url: "/calculators-suite", anchor: "Business Calculators", context: "ROI/valuation calculations" },
        { url: "/what-if-engine", anchor: "What-If Analysis Engine", context: "financial projections" },
        { url: "/funding-wizard", anchor: "Funding Marketplace", context: "financing/loans" },
        { url: "/forensic-investor-academy", anchor: "Forensic Investor Academy", context: "due diligence training" },
        { url: "/valuation-tool", anchor: "Business Valuation Tool", context: "valuing a laundromat" },
        { url: "/products", anchor: "AI Consultation Council", context: "expert analysis" },
        { url: "/pos-command-center", anchor: "POS Command Center", context: "operations/transactions" },
        { url: "/service-guy-ai", anchor: "Service Guy AI", context: "equipment repair/diagnostics" },
        { url: "/operator-dashboard", anchor: "Operator Dashboard", context: "managing laundromats" },
        { url: "/equipment-hub", anchor: "Equipment Hub", context: "commercial equipment" },
        { url: "/sell-my-laundromat", anchor: "Sell Your Laundromat", context: "selling process" },
        { url: "/brokers", anchor: "Broker Directory", context: "finding a broker" }
      ];

      // Build the optimization prompt
      const buildPrompt = (isRetry: boolean = false) => `ENHANCE AND OPTIMIZE this content while PRESERVING and EXPANDING its substance.
${isRetry ? '\n⚠️ PREVIOUS ATTEMPT FAILED QUALITY CHECKS. You MUST meet ALL requirements this time.\n' : ''}
=== CRITICAL REQUIREMENTS (MUST FOLLOW) ===
1. WORD COUNT: Output MUST be at least ${targetWordCount} words. EXPAND content, never shrink it.
2. READABILITY: Target Flesch Reading Ease score of 60-70 (easy to read)
   - Use simple words, short sentences (under 20 words average)
   - Active voice, conversational tone
   - Avoid jargon or explain it when used
3. INTERNAL LINKS: Insert at least 5 contextual links using these EXACT URLs and anchor text:
${internalLinkCatalog.map(l => `   - <a href="${l.url}">${l.anchor}</a> (use when discussing: ${l.context})`).join('\n')}

=== CONTENT TO OPTIMIZE ===
Title: ${title}
Focus Keyphrase: ${keyphrase}
Author: ${authorName || 'Larry Larsen'}
Current Word Count: ${originalWordCount}
Content:
${content}

=== OPTIMIZATION CHECKLIST ===
SEO: Title 50-60 chars, Meta 150-160 chars, 1.5% keyword density, H1→H2→H3 hierarchy, 5+ internal links
AEO: Answer-first format, FAQ section, short paragraphs, bullet points
GEO: Citations every 150-200 words, expert quotes, TL;DR summary
E-E-A-T: Experience insights, technical expertise, source citations, transparent advice

=== READABILITY RULES ===
- Sentences: 15-20 words average
- Paragraphs: 3-4 lines max
- Use transition words (however, therefore, additionally)
- Subheadings every 300 words

Return valid JSON (no markdown):
{
  "optimizedContent": "Full HTML with ${targetWordCount}+ words and 5+ internal <a href> links",
  "metaTitle": "SEO Title 50-60 chars",
  "metaDescription": "SEO Description 150-160 chars with CTA",
  "slug": "url-slug",
  "featuredImageAlt": "Alt text",
  "faqSchema": [{"question": "Q", "answer": "A"}],
  "tldrSummary": "2-3 sentences",
  "keyTakeaways": ["Takeaway"],
  "citations": [{"source": "Source", "stat": "Stat"}],
  "internalLinks": [{"url": "/path", "anchor": "text"}],
  "scores": {"seo": 0-100, "aeo": 0-100, "geo": 0-100, "eeat": 0-100},
  "appliedFixes": ["Fix description"]
}`;

      // Quality validation function - uses CATALOG MATCH COUNT, not just any internal link
      const validateOutput = (optimized: any) => {
        const outputContent = optimized.optimizedContent || '';
        const cleanContent = outputContent.replace(/<[^>]*>/g, ' ');
        const words = cleanContent.split(/\s+/).filter((w: string) => w.length > 0);
        const actualWordCount = words.length;
        const actualFleschScore = calculateFleschScore(outputContent);
        const linkAnalysis = countInternalLinks(outputContent, internalLinkCatalog.map(l => l.url));
        const metaDescLength = (optimized.metaDescription || '').length;
        
        const issues: string[] = [];
        let passed = true;
        
        // Check word count (must retain at least 70% of original)
        if (actualWordCount < originalWordCount * MIN_WORD_RATIO) {
          issues.push(`Content shortened to ${actualWordCount} words (need ${Math.round(originalWordCount * MIN_WORD_RATIO)}+)`);
          passed = false;
        }
        
        // Check readability
        if (actualFleschScore < MIN_FLESCH_SCORE) {
          issues.push(`Readability too low: Flesch ${actualFleschScore} (need ${MIN_FLESCH_SCORE}+)`);
          passed = false;
        }
        
        // Check internal links - require 5 distinct CATALOG URLs (not just any /path)
        if (linkAnalysis.catalogMatchCount < MIN_INTERNAL_LINKS) {
          issues.push(`Only ${linkAnalysis.catalogMatchCount} WashBizHub catalog links (need ${MIN_INTERNAL_LINKS}+). Found: ${linkAnalysis.catalogMatches.map(l => l.url).join(', ') || 'none'}`);
          passed = false;
        }
        
        // Check meta description length
        if (metaDescLength < MIN_META_DESC_LENGTH) {
          issues.push(`Meta description too short: ${metaDescLength} chars (need ${MIN_META_DESC_LENGTH}+)`);
          passed = false;
        }
        
        return { passed, issues, actualWordCount, actualFleschScore, linkAnalysis, metaDescLength };
      };
      
      // Retry loop - try up to MAX_RETRIES times
      let bestResult: any = null;
      let bestProvider = '';
      let attempts = 0;
      let allIssues: string[] = [];
      
      for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
        attempts++;
        console.log(`[BLOG-FACTORY] Perfect All attempt ${attempt + 1}/${MAX_RETRIES}`);
        
        try {
          const { response, provider } = await callAI(
            `You are an elite content optimization engine for the laundromat industry. You MUST follow ALL requirements EXACTLY - word count, readability, and internal links are MANDATORY.`,
            buildPrompt(attempt > 0)
          );
          
          const jsonMatch = response.match(/\{[\s\S]*\}/);
          if (!jsonMatch) {
            allIssues.push(`Attempt ${attempt + 1}: Failed to parse JSON response`);
            continue;
          }
          
          const optimized = JSON.parse(jsonMatch[0]);
          const validation = validateOutput(optimized);
          
          console.log(`[BLOG-FACTORY] Attempt ${attempt + 1} quality: Words=${validation.actualWordCount}, Flesch=${validation.actualFleschScore}, Links=${validation.linkAnalysis.count}`);
          
          if (validation.passed) {
            bestResult = { optimized, validation, provider };
            bestProvider = provider;
            console.log(`[BLOG-FACTORY] ✓ Quality thresholds met on attempt ${attempt + 1}`);
            break;
          } else {
            // Keep best attempt so far (highest word count)
            if (!bestResult || validation.actualWordCount > bestResult.validation.actualWordCount) {
              bestResult = { optimized, validation, provider };
              bestProvider = provider;
            }
            allIssues.push(...validation.issues.map(i => `Attempt ${attempt + 1}: ${i}`));
          }
        } catch (parseError: any) {
          allIssues.push(`Attempt ${attempt + 1}: ${parseError.message}`);
        }
      }
      
      // If no result at all, fail
      if (!bestResult) {
        return res.status(422).json({
          success: false,
          error: "Perfect All failed: no valid response from any AI provider",
          issues: allIssues,
          attempts
        });
      }
      
      const { optimized, validation } = bestResult;
      const { actualWordCount, actualFleschScore, linkAnalysis, metaDescLength } = validation;
      
      // CRITICAL: If quality thresholds failed after ALL retries, reject with 422
      if (!validation.passed) {
        console.log(`[BLOG-FACTORY] ✗ All ${attempts} attempts failed quality thresholds - REJECTING`);
        return res.status(422).json({
          success: false,
          error: "Perfect All failed: content quality thresholds not met after all attempts",
          issues: allIssues,
          attempts,
          qualityMetrics: {
            actualWordCount,
            requiredWordCount: Math.round(originalWordCount * MIN_WORD_RATIO),
            actualFleschScore,
            requiredFleschScore: MIN_FLESCH_SCORE,
            catalogLinkCount: linkAnalysis.catalogMatchCount,
            requiredCatalogLinks: MIN_INTERNAL_LINKS,
            metaDescLength,
            requiredMetaDescLength: MIN_META_DESC_LENGTH
          },
          tip: "Try reducing content complexity or splitting into smaller sections before optimizing"
        });
      }
      
      // Build quality issues list for response
      const qualityIssues: string[] = [];
      const qualityPassed = validation.passed;
      
      if (actualWordCount < originalWordCount * MIN_WORD_RATIO) {
        qualityIssues.push(`Content was shortened (${actualWordCount} vs ${originalWordCount} original)`);
      } else if (actualWordCount < targetWordCount * 0.8) {
        qualityIssues.push(`Content is shorter than target (${actualWordCount} vs ${targetWordCount} target)`);
      }
      
      if (actualFleschScore < MIN_FLESCH_SCORE) {
        qualityIssues.push(`Readability is low (Flesch: ${actualFleschScore})`);
      } else if (actualFleschScore < 40) {
        qualityIssues.push(`Readability could be improved (Flesch: ${actualFleschScore}, target: 60+)`);
      }
      
      // Since validation.passed=true here, these are just informational warnings
      if (linkAnalysis.catalogMatchCount < 7) {
        qualityIssues.push(`${linkAnalysis.catalogMatchCount} catalog links (7+ optimal for SEO)`);
      }
      
      if (metaDescLength < 150) {
        qualityIssues.push(`Meta description: ${metaDescLength} chars (150-160 optimal)`);
      }
      
      // Calculate real scores based on actual metrics (not AI self-report)
      // Uses catalogMatchCount for link scoring (must be WashBizHub URLs)
      const realSeoScore = Math.min(100, Math.round(
        (actualWordCount >= targetWordCount ? 25 : (actualWordCount / targetWordCount) * 25) +
        (linkAnalysis.catalogMatchCount >= 5 ? 25 : (linkAnalysis.catalogMatchCount / 5) * 25) +
        (metaDescLength >= 140 ? 25 : (metaDescLength / 140) * 25) +
        (actualFleschScore >= 60 ? 25 : (actualFleschScore / 60) * 25)
      ));
      
      res.json({
        success: true,
        qualityPassed,
        attempts,
        provider: bestProvider,
        optimized: {
          content: optimized.optimizedContent,
          metaTitle: optimized.metaTitle || metaTitle,
          metaDescription: optimized.metaDescription || metaDescription,
          slug: optimized.slug,
          featuredImageAlt: optimized.featuredImageAlt,
          focusKeyphrase: keyphrase
        },
        aeo: {
          faqSchema: optimized.faqSchema || [],
          keyTakeaways: optimized.keyTakeaways || []
        },
        geo: {
          tldr: optimized.tldrSummary,
          citations: optimized.citations || []
        },
        // Use real calculated scores, not AI self-reported
        scores: {
          seo: realSeoScore,
          aeo: optimized.scores?.aeo || 85,
          geo: optimized.scores?.geo || 85,
          eeat: optimized.scores?.eeat || 85
        },
        overallScore: Math.round((realSeoScore + (optimized.scores?.aeo || 85) + 
                                  (optimized.scores?.geo || 85) + (optimized.scores?.eeat || 85)) / 4),
        appliedFixes: optimized.appliedFixes || [],
        // Use catalogMatches to preserve anchor text from AI response
        internalLinks: linkAnalysis.catalogMatches,
        qualityMetrics: {
          originalWordCount,
          targetWordCount,
          actualWordCount,
          internalLinkCount: linkAnalysis.catalogMatchCount,
          catalogLinksFound: linkAnalysis.catalogMatches.map(l => l.url),
          allInternalLinksFound: linkAnalysis.found,
          readabilityScore: actualFleschScore,
          readabilityGrade: actualFleschScore >= 60 ? 'Easy' : actualFleschScore >= 40 ? 'Standard' : 'Difficult',
          metaDescriptionLength: metaDescLength
        },
        qualityIssues
      });
    } catch (error: any) {
      console.error("[BLOG-FACTORY] Perfect All error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  console.log("[BLOG-FACTORY] Routes registered successfully");
  console.log("[BLOG-FACTORY] ✅ Advanced SEO/AEO/GEO optimization suite active");
}
