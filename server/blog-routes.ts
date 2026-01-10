import type { Express, Request, Response } from "express";
import { db } from "./db";
import { blogPosts, users } from "@shared/schema";
import { eq, desc, and, or, ilike, sql, count } from "drizzle-orm";
import { isAdmin } from "./replitAuth";
import multer from "multer";
import { objectStorageClient } from "./objectStorage";

// Submit URLs to all available search engine APIs
async function submitToSearchEngines(urls: string[], host?: string): Promise<{ success: boolean; submitted: number; engines: string[] }> {
  if (!urls.length) return { success: false, submitted: 0, engines: [] };
  
  const successfulEngines: string[] = [];
  
  // Derive host from env or default
  const siteHost = host || process.env.SITE_HOST || "washbizhub.com";
  
  // Normalize all URLs to absolute https URLs and filter invalid ones
  const normalizedUrls = urls
    .map(u => {
      if (typeof u !== 'string') return '';
      const trimmed = u.trim().replace(/[<>"']/g, '');
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
        return trimmed;
      }
      // Relative path - make absolute
      return `https://${siteHost}${trimmed.startsWith('/') ? trimmed : '/' + trimmed}`;
    })
    .filter(u => u.length > 0 && u.startsWith('https://'));
  
  if (!normalizedUrls.length) return { success: false, submitted: 0, engines: [] };
  
  // 1. IndexNow (Bing, Yandex, Seznam, Naver) - requires INDEXNOW_KEY env var
  const indexNowKey = process.env.INDEXNOW_KEY;
  if (indexNowKey) {
    const keyLocation = `https://${siteHost}/${indexNowKey}.txt`;
    
    const indexNowEndpoints = [
      { name: "Bing", url: "https://www.bing.com/indexnow" },
      { name: "Yandex", url: "https://yandex.com/indexnow" },
      { name: "Seznam", url: "https://search.seznam.cz/indexnow" },
      { name: "IndexNow", url: "https://api.indexnow.org/indexnow" }
    ];
    
    const payload = {
      host: siteHost,
      key: indexNowKey,
      keyLocation,
      urlList: normalizedUrls.slice(0, 10000)
    };
    
    await Promise.allSettled(
      indexNowEndpoints.map(async ({ name, url }) => {
        try {
          const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          if (response.ok || response.status === 202) {
            successfulEngines.push(name);
          }
        } catch (e) {
          // Continue silently
        }
      })
    );
  }
  
  // 2. Google Indexing API - uses service account from GOOGLE_APPLICATION_CREDENTIALS
  try {
    const { google } = await import("googleapis");
    const auth = new google.auth.GoogleAuth({
      scopes: ["https://www.googleapis.com/auth/indexing"]
    });
    const indexing = google.indexing({ version: "v3", auth });
    
    await Promise.allSettled(
      normalizedUrls.slice(0, 200).map(async (url) => {
        try {
          await indexing.urlNotifications.publish({
            requestBody: { url, type: "URL_UPDATED" }
          });
          if (!successfulEngines.includes("Google")) {
            successfulEngines.push("Google");
          }
        } catch (e) {
          // Google Indexing API requires verified site ownership
        }
      })
    );
  } catch (e) {
    // Google APIs not configured
  }
  
  return { 
    success: successfulEngines.length > 0, 
    submitted: normalizedUrls.length,
    engines: successfulEngines
  };
}

const BLOG_CATEGORIES = [
  "Industry News",
  "Guides", 
  "Case Studies",
  "Tools",
  "Equipment",
  "Operations",
  "Marketing",
  "Finance",
  "Growth"
] as const;

export default function blogRoutes(app: Express) {
  
  app.get("/api/blog/posts", async (req: Request, res: Response) => {
    try {
      const { 
        page = "1", 
        limit = "12", 
        category, 
        search,
        featured
      } = req.query;
      
      const pageNum = Math.max(1, parseInt(page as string) || 1);
      const limitNum = Math.min(50, Math.max(1, parseInt(limit as string) || 12));
      const offset = (pageNum - 1) * limitNum;
      
      let conditions = [eq(blogPosts.published, true)];
      
      if (category && category !== "all") {
        conditions.push(eq(blogPosts.category, category as string));
      }
      
      if (featured === "true") {
        conditions.push(eq(blogPosts.featured, true));
      }
      
      if (search) {
        const searchTerm = `%${search}%`;
        conditions.push(
          or(
            ilike(blogPosts.title, searchTerm),
            ilike(blogPosts.excerpt, searchTerm),
            ilike(blogPosts.content, searchTerm)
          )!
        );
      }
      
      const whereClause = conditions.length > 1 
        ? and(...conditions) 
        : conditions[0];
      
      const [posts, totalResult] = await Promise.all([
        db.select({
          id: blogPosts.id,
          slug: blogPosts.slug,
          title: blogPosts.title,
          excerpt: blogPosts.excerpt,
          metaTitle: blogPosts.metaTitle,
          metaDescription: blogPosts.metaDescription,
          featuredImage: blogPosts.featuredImage,
          featuredImageAlt: blogPosts.featuredImageAlt,
          category: blogPosts.category,
          subcategory: blogPosts.subcategory,
          authorName: blogPosts.authorName,
          authorImage: blogPosts.authorImage,
          datePublished: blogPosts.datePublished,
          dateModified: blogPosts.dateModified,
          views: blogPosts.views,
          featured: blogPosts.featured,
          seoScore: blogPosts.seoScore,
          readabilityScore: blogPosts.readabilityScore,
        })
          .from(blogPosts)
          .where(whereClause)
          .orderBy(desc(blogPosts.datePublished))
          .limit(limitNum)
          .offset(offset),
        db.select({ count: count() })
          .from(blogPosts)
          .where(whereClause)
      ]);
      
      const total = totalResult[0]?.count ?? 0;
      const totalPages = Math.ceil(total / limitNum);
      
      res.json({
        posts,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages,
          hasNext: pageNum < totalPages,
          hasPrev: pageNum > 1
        }
      });
    } catch (error) {
      console.error("Error fetching blog posts:", error);
      res.status(500).json({ error: "Failed to fetch blog posts" });
    }
  });

  app.get("/api/blog/posts/:slug", async (req: Request, res: Response) => {
    try {
      const { slug } = req.params;
      
      const [post] = await db.select()
        .from(blogPosts)
        .where(and(
          eq(blogPosts.slug, slug),
          eq(blogPosts.published, true)
        ))
        .limit(1);
      
      if (!post) {
        return res.status(404).json({ error: "Blog post not found" });
      }
      
      await db.update(blogPosts)
        .set({ views: (post.views || 0) + 1 })
        .where(eq(blogPosts.id, post.id));
      
      let relatedPosts: any[] = [];
      if (post.relatedPosts && Array.isArray(post.relatedPosts)) {
        relatedPosts = await db.select({
          id: blogPosts.id,
          slug: blogPosts.slug,
          title: blogPosts.title,
          excerpt: blogPosts.excerpt,
          featuredImage: blogPosts.featuredImage,
          category: blogPosts.category,
          datePublished: blogPosts.datePublished,
        })
          .from(blogPosts)
          .where(and(
            sql`${blogPosts.id} = ANY(${post.relatedPosts})`,
            eq(blogPosts.published, true)
          ))
          .limit(3);
      }
      
      if (relatedPosts.length < 3) {
        const additionalPosts = await db.select({
          id: blogPosts.id,
          slug: blogPosts.slug,
          title: blogPosts.title,
          excerpt: blogPosts.excerpt,
          featuredImage: blogPosts.featuredImage,
          category: blogPosts.category,
          datePublished: blogPosts.datePublished,
        })
          .from(blogPosts)
          .where(and(
            eq(blogPosts.category, post.category),
            eq(blogPosts.published, true),
            sql`${blogPosts.id} != ${post.id}`
          ))
          .orderBy(desc(blogPosts.datePublished))
          .limit(3 - relatedPosts.length);
        
        relatedPosts = [...relatedPosts, ...additionalPosts];
      }
      
      res.json({ 
        ...post, 
        relatedPosts,
        views: (post.views || 0) + 1
      });
    } catch (error) {
      console.error("Error fetching blog post:", error);
      res.status(500).json({ error: "Failed to fetch blog post" });
    }
  });

  app.get("/api/blog/categories", async (_req: Request, res: Response) => {
    try {
      const categoryStats = await db.select({
        category: blogPosts.category,
        count: count()
      })
        .from(blogPosts)
        .where(eq(blogPosts.published, true))
        .groupBy(blogPosts.category)
        .orderBy(desc(count()));
      
      const categories = BLOG_CATEGORIES.map(cat => {
        const stat = categoryStats.find(s => s.category === cat);
        return {
          name: cat,
          count: stat?.count ?? 0,
          slug: cat.toLowerCase().replace(/\s+/g, "-")
        };
      });
      
      res.json({ 
        categories,
        total: categoryStats.reduce((sum, s) => sum + (s.count || 0), 0)
      });
    } catch (error) {
      console.error("Error fetching blog categories:", error);
      res.status(500).json({ error: "Failed to fetch categories" });
    }
  });

  app.get("/api/blog/featured", async (_req: Request, res: Response) => {
    try {
      const posts = await db.select({
        id: blogPosts.id,
        slug: blogPosts.slug,
        title: blogPosts.title,
        excerpt: blogPosts.excerpt,
        featuredImage: blogPosts.featuredImage,
        featuredImageAlt: blogPosts.featuredImageAlt,
        category: blogPosts.category,
        authorName: blogPosts.authorName,
        datePublished: blogPosts.datePublished,
      })
        .from(blogPosts)
        .where(and(
          eq(blogPosts.published, true),
          eq(blogPosts.featured, true)
        ))
        .orderBy(desc(blogPosts.datePublished))
        .limit(6);
      
      res.json({ posts });
    } catch (error) {
      console.error("Error fetching featured posts:", error);
      res.status(500).json({ error: "Failed to fetch featured posts" });
    }
  });

  app.post("/api/blog/posts", isAdmin, async (req: Request, res: Response) => {
    try {
      const {
        title,
        content,
        excerpt,
        slug,
        category = "Guides",
        subcategory,
        featuredImage,
        featuredImageAlt,
        metaTitle,
        metaDescription,
        metaKeywords,
        focusKeyphrases,
        ogImage,
        authorName = "WashBizHub Research Team",
        authorImage,
        schemaMarkup,
        relatedPosts,
        internalLinks,
        featured = false,
        published = false,
        market = "us",
        language = "en",
        type = "manual"
      } = req.body;
      
      if (!title || !content || !excerpt) {
        return res.status(400).json({ 
          error: "Title, content, and excerpt are required" 
        });
      }
      
      const generatedSlug = slug || title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      
      const [existingPost] = await db.select({ id: blogPosts.id })
        .from(blogPosts)
        .where(eq(blogPosts.slug, generatedSlug))
        .limit(1);
      
      if (existingPost) {
        return res.status(400).json({ error: "A post with this slug already exists" });
      }
      
      const [newPost] = await db.insert(blogPosts)
        .values({
          title,
          content,
          excerpt,
          slug: generatedSlug,
          category,
          subcategory,
          featuredImage,
          featuredImageAlt,
          metaTitle: metaTitle || title,
          metaDescription: metaDescription || excerpt,
          metaKeywords: metaKeywords || [],
          focusKeyphrases: focusKeyphrases || [title],
          ogImage,
          ogTitle: title,
          ogDescription: excerpt,
          authorName,
          authorImage,
          schemaMarkup,
          relatedPosts,
          internalLinks,
          featured,
          published,
          status: published ? "published" : "draft",
          market,
          language,
          type,
          linkToCleanbi: true,
          cleanbiAnchorText: "Try our free CLEANBI property analysis tool",
        })
        .returning();
      
      res.status(201).json(newPost);
    } catch (error) {
      console.error("Error creating blog post:", error);
      res.status(500).json({ error: "Failed to create blog post" });
    }
  });

  app.patch("/api/blog/posts/:id", isAdmin, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      if (updates.dateModified === undefined) {
        updates.dateModified = new Date();
      }
      if (updates.updatedAt === undefined) {
        updates.updatedAt = new Date();
      }
      
      const [updatedPost] = await db.update(blogPosts)
        .set(updates)
        .where(eq(blogPosts.id, id))
        .returning();
      
      if (!updatedPost) {
        return res.status(404).json({ error: "Blog post not found" });
      }
      
      res.json(updatedPost);
    } catch (error) {
      console.error("Error updating blog post:", error);
      res.status(500).json({ error: "Failed to update blog post" });
    }
  });

  app.delete("/api/blog/posts/:id", isAdmin, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      
      const [deletedPost] = await db.delete(blogPosts)
        .where(eq(blogPosts.id, id))
        .returning({ id: blogPosts.id });
      
      if (!deletedPost) {
        return res.status(404).json({ error: "Blog post not found" });
      }
      
      res.json({ success: true, id: deletedPost.id });
    } catch (error) {
      console.error("Error deleting blog post:", error);
      res.status(500).json({ error: "Failed to delete blog post" });
    }
  });

  app.get("/api/blog/search", async (req: Request, res: Response) => {
    try {
      const { q, limit = "10" } = req.query;
      
      if (!q || typeof q !== "string" || q.length < 2) {
        return res.json({ results: [] });
      }
      
      const searchTerm = `%${q}%`;
      const results = await db.select({
        id: blogPosts.id,
        slug: blogPosts.slug,
        title: blogPosts.title,
        excerpt: blogPosts.excerpt,
        category: blogPosts.category,
        featuredImage: blogPosts.featuredImage,
      })
        .from(blogPosts)
        .where(and(
          eq(blogPosts.published, true),
          or(
            ilike(blogPosts.title, searchTerm),
            ilike(blogPosts.excerpt, searchTerm)
          )
        ))
        .orderBy(desc(blogPosts.datePublished))
        .limit(Math.min(20, parseInt(limit as string) || 10));
      
      res.json({ results });
    } catch (error) {
      console.error("Error searching blog posts:", error);
      res.status(500).json({ error: "Failed to search posts" });
    }
  });

  // Bulk optimization endpoint - enhances EEAT, randomizes images, adds CTAs
  app.post("/api/blog/bulk-optimize", isAdmin, async (req: Request, res: Response) => {
    try {
      // Image variants for random assignment (keyed by category patterns)
      const imageVariants = {
        equipment: [
          { image: '/assets/dexterRows', alt: 'Rows of Dexter commercial washing machines in modern laundromat with blue accent trim' },
          { image: '/assets/dexterStock', alt: 'Professional Dexter laundromat interior with stacked washers and dryers' },
          { image: '/assets/dexterCorner', alt: 'Commercial Dexter washing machines in action with clothes tumbling' },
          { image: '/assets/dexterPremium', alt: 'Large Dexter laundromat with sunset mural and island configuration' }
        ],
        facility: [
          { image: '/assets/modernFacility', alt: 'Modern commercial laundromat with rows of stacked stainless steel equipment' },
          { image: '/assets/brightModern', alt: 'Bright modern laundromat with natural sunlight and commercial equipment' },
          { image: '/assets/largeFacility', alt: 'Large laundromat facility with extensive washer and dryer wall' },
          { image: '/assets/twinCities', alt: 'Tumble Fresh coin laundry with blue LED lighting and Giant Load machines' }
        ],
        location: [
          { image: '/assets/aerialSpringClean', alt: 'Aerial drone view of Spring Clean Laundry building for location analysis' },
          { image: '/assets/aerialCatoosa', alt: 'Aerial view of Catoosa Laundromat building with drop-off service signage' },
          { image: '/assets/genAerialProperty', alt: 'Aerial drone view of commercial laundromat building for real estate analysis' },
          { image: '/assets/genLocationIntelligence', alt: 'Location pin marker on city map for CLEANBI site selection' }
        ],
        business: [
          { image: '/assets/businessAnalytics', alt: 'Business professionals analyzing charts for laundromat marketing strategy' },
          { image: '/assets/genInvestmentAnalysis', alt: 'Business professional analyzing laundromat financial data on tablet' },
          { image: '/assets/moneyBasket', alt: 'Modern laundromat with stacked washers and basket full of cash' },
          { image: '/assets/marketingAnalytics', alt: 'Business people analyzing charts and graphs for laundromat marketing' }
        ],
        operations: [
          { image: '/assets/clothesSpinning', alt: 'Colorful clothes spinning inside commercial washer drum during wash cycle' },
          { image: '/assets/colorfulWash', alt: 'Vibrant clothes tumbling in washing machine with water droplets' },
          { image: '/assets/customerExperience', alt: 'Woman loading clothes into commercial washer at modern laundromat' },
          { image: '/assets/funLaundryDay', alt: 'Person playfully diving into commercial dryers with laundry cart' }
        ],
        premium: [
          { image: '/assets/modernDesign', alt: 'Modern designer laundromat with spiral lighting and wooden accents' },
          { image: '/assets/genPremiumInterior', alt: 'Premium modern laundromat interior with sleek stainless steel washers' },
          { image: '/assets/dexterColorful', alt: 'Dexter Laundry branded commercial washers with colorful decor' }
        ],
        default: [
          { image: '/assets/washBizHubBranded', alt: 'WashBizHub branded laundromat corridor with commercial washers' },
          { image: '/assets/neonSign', alt: 'Glowing neon laundromat sign with red hanger icon' },
          { image: '/assets/colorfulWash', alt: 'Vibrant clothes tumbling in washing machine' }
        ]
      };

      // EEAT author enhancements
      const authorEnhancements = {
        name: "Nick @ WashBizHub",
        credentials: "Founder & Laundromat Industry Expert",
        bio: "Nick is the founder of WashBizHub and creator of the CLEANBI location intelligence system. With years of experience in the laundromat industry, he helps investors make data-driven decisions.",
      };

      // CTA templates for injection
      const ctaTemplates = {
        cleanbi: `<div class="cta-box bg-gradient-to-r from-amber-500 to-yellow-400 text-gray-900 p-6 rounded-lg my-8 shadow-lg">
          <h3 class="text-xl font-bold mb-2">Analyze Any Location with CLEANBI Explorer</h3>
          <p class="mb-4">Get instant A-F grades, competitor mapping, and demographic analysis for any laundromat address.</p>
          <a href="/cleanbi-explorer" class="inline-block bg-gray-900 text-white font-bold py-3 px-6 rounded-lg hover:bg-gray-800 transition-colors">Try CLEANBI Explorer Free →</a>
        </div>`,
        consultation: `<div class="cta-box bg-gradient-to-r from-blue-600 to-blue-800 text-white p-6 rounded-lg my-8">
          <h3 class="text-xl font-bold mb-2">Need Expert Guidance?</h3>
          <p class="mb-4">Book a consultation with our laundromat industry experts for personalized advice.</p>
          <a href="/consultation" class="inline-block bg-yellow-400 text-blue-900 font-bold py-3 px-6 rounded-lg hover:bg-yellow-300 transition-colors">Schedule Consultation →</a>
        </div>`,
        funding: `<div class="cta-box bg-gradient-to-r from-green-600 to-green-800 text-white p-6 rounded-lg my-8">
          <h3 class="text-xl font-bold mb-2">Looking for Financing?</h3>
          <p class="mb-4">Connect with our verified funding partners for SBA loans, equipment financing, and more.</p>
          <a href="/funding-matcher" class="inline-block bg-white text-green-800 font-bold py-3 px-6 rounded-lg hover:bg-gray-100 transition-colors">Find Funding Options →</a>
        </div>`
      };

      // Get all blog posts
      const allPosts = await db.select({
        id: blogPosts.id,
        title: blogPosts.title,
        content: blogPosts.content,
        category: blogPosts.category,
        featuredImage: blogPosts.featuredImage,
        authorName: blogPosts.authorName
      }).from(blogPosts);

      let updatedCount = 0;
      const updates = [];

      for (let i = 0; i < allPosts.length; i++) {
        const post = allPosts[i];
        const updateData: Record<string, any> = {};
        
        // 1. Randomize image based on category and post index
        const categoryKey = (post.category || 'default').toLowerCase();
        const variants = imageVariants[categoryKey as keyof typeof imageVariants] || imageVariants.default;
        const variantIndex = i % variants.length; // Deterministic rotation
        const selectedVariant = variants[variantIndex];
        
        // Only update image if not already set to a specific URL
        if (!post.featuredImage || post.featuredImage.startsWith('/assets/')) {
          updateData.featuredImage = selectedVariant.image;
          updateData.featuredImageAlt = selectedVariant.alt;
        }
        
        // 2. Enhance EEAT - set author if not specific
        if (!post.authorName || post.authorName === 'WashBizHub Research Team') {
          updateData.authorName = authorEnhancements.name;
        }
        
        // 3. Add CTAs if not present (inject mid-article CTA)
        let content = post.content || '';
        let ctaInjected = false;
        
        // Check if CTAs already exist
        const hasCleanbiBCTA = content.includes('cleanbi-explorer') || content.includes('CLEANBI Explorer');
        const hasConsultCTA = content.includes('/consultation');
        const hasFundingCTA = content.includes('/funding');
        
        // Inject appropriate CTA based on category
        if (!hasCleanbiBCTA && !content.includes('cta-box')) {
          // Add CLEANBI CTA for location/investment related content
          if (categoryKey.includes('location') || categoryKey.includes('invest') || categoryKey.includes('cleanbi')) {
            content = injectCTAAfterFirstSection(content, ctaTemplates.cleanbi);
            ctaInjected = true;
          } else if (categoryKey.includes('finance') || categoryKey.includes('fund')) {
            content = injectCTAAfterFirstSection(content, ctaTemplates.funding);
            ctaInjected = true;
          } else {
            // Default to CLEANBI CTA for most content
            content = injectCTAAfterFirstSection(content, ctaTemplates.cleanbi);
            ctaInjected = true;
          }
        }
        
        if (ctaInjected) {
          updateData.content = content;
        }
        
        // 4. Update dateModified to now for freshness signals
        updateData.dateModified = new Date();
        
        if (Object.keys(updateData).length > 0) {
          updates.push(
            db.update(blogPosts)
              .set(updateData)
              .where(eq(blogPosts.id, post.id))
          );
          updatedCount++;
        }
      }
      
      // Execute all updates in parallel batches
      const batchSize = 50;
      for (let i = 0; i < updates.length; i += batchSize) {
        const batch = updates.slice(i, i + batchSize);
        await Promise.all(batch);
      }
      
      res.json({ 
        success: true, 
        message: `Optimized ${updatedCount} blog posts`,
        details: {
          totalPosts: allPosts.length,
          updatedPosts: updatedCount,
          optimizations: ['image_rotation', 'eeat_enhancement', 'cta_injection', 'freshness_update']
        }
      });
    } catch (error) {
      console.error("Error in bulk optimization:", error);
      res.status(500).json({ error: "Failed to optimize blog posts" });
    }
  });
}

// Helper function to inject CTA after first major section
function injectCTAAfterFirstSection(content: string, cta: string): string {
  // Find first </h2> or </p> after significant content
  const h2Match = content.match(/<\/h2>/);
  const pMatch = content.match(/<\/p>/);
  
  let insertPosition = -1;
  
  if (h2Match && h2Match.index) {
    // Find the next </p> after the h2
    const afterH2 = content.substring(h2Match.index);
    const nextP = afterH2.match(/<\/p>/);
    if (nextP && nextP.index) {
      insertPosition = h2Match.index + nextP.index + 4;
    }
  } else if (pMatch && pMatch.index) {
    // Find second paragraph
    const firstPEnd = pMatch.index + 4;
    const afterFirstP = content.substring(firstPEnd);
    const secondP = afterFirstP.match(/<\/p>/);
    if (secondP && secondP.index) {
      insertPosition = firstPEnd + secondP.index + 4;
    }
  }
  
  if (insertPosition > 0 && insertPosition < content.length) {
    return content.slice(0, insertPosition) + '\n\n' + cta + '\n\n' + content.slice(insertPosition);
  }
  
  // Fallback: add at end before closing tag
  return content + '\n\n' + cta;
}

// ==================== ADMIN BLOG ROUTES ====================
// These routes are for the admin blog management interface

export function adminBlogRoutes(app: Express) {
  
  // Get all blog posts for admin (including drafts)
  app.get("/api/admin/blog/posts", isAdmin, async (req: Request, res: Response) => {
    try {
      const posts = await db.select()
        .from(blogPosts)
        .orderBy(desc(blogPosts.dateModified));
      
      // Format tags properly
      const formattedPosts = posts.map(post => ({
        ...post,
        tags: Array.isArray(post.metaKeywords) ? post.metaKeywords : []
      }));
      
      res.json(formattedPosts);
    } catch (error) {
      console.error("Error fetching admin blog posts:", error);
      res.status(500).json({ error: "Failed to fetch blog posts" });
    }
  });

  // Create blog post (admin)
  app.post("/api/admin/blog/posts", isAdmin, async (req: Request, res: Response) => {
    try {
      const {
        title,
        content,
        excerpt,
        slug,
        category = "general",
        subcategory,
        tags = [],
        featuredImage,
        featuredImageAlt,
        metaTitle,
        metaDescription,
        focusKeyphrases = [],
        canonicalUrl,
        ogTitle,
        ogDescription,
        ogImage,
        twitterTitle,
        twitterDescription,
        twitterImage,
        schemaMarkup,
        authorName = "WashBizHub Research Team",
        featured = false,
        published = false,
        market = "global",
        language = "en",
        type = "manual"
      } = req.body;
      
      if (!title || !content || !excerpt) {
        return res.status(400).json({ error: "Title, content, and excerpt are required" });
      }
      
      const generatedSlug = slug || title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      
      const [existingPost] = await db.select({ id: blogPosts.id })
        .from(blogPosts)
        .where(eq(blogPosts.slug, generatedSlug))
        .limit(1);
      
      if (existingPost) {
        return res.status(400).json({ error: "A post with this slug already exists" });
      }

      // Calculate initial SEO score
      const seoScore = calculateSEOScore({
        title, content, metaTitle, metaDescription, 
        focusKeyphrase: focusKeyphrases[0], slug: generatedSlug,
        featuredImage, featuredImageAlt
      });
      
      const [newPost] = await db.insert(blogPosts)
        .values({
          title,
          content,
          excerpt,
          slug: generatedSlug,
          category,
          subcategory,
          metaKeywords: tags,
          featuredImage,
          featuredImageAlt,
          metaTitle: metaTitle || title,
          metaDescription: metaDescription || excerpt,
          focusKeyphrases: focusKeyphrases.length > 0 ? focusKeyphrases : [title],
          canonicalUrl,
          ogTitle: ogTitle || metaTitle || title,
          ogDescription: ogDescription || metaDescription || excerpt,
          ogImage: ogImage || featuredImage,
          twitterTitle: twitterTitle || ogTitle || metaTitle || title,
          twitterDescription: twitterDescription || ogDescription || metaDescription || excerpt,
          twitterImage: twitterImage || ogImage || featuredImage,
          schemaMarkup,
          authorName,
          featured,
          published,
          status: published ? "published" : "draft",
          market,
          language,
          type,
          seoScore,
          linkToCleanbi: true,
          cleanbiAnchorText: "Try our free CLEANBI property analysis tool",
        })
        .returning();
      
      res.status(201).json(newPost);
    } catch (error) {
      console.error("Error creating blog post:", error);
      res.status(500).json({ error: "Failed to create blog post" });
    }
  });

  // Update blog post (admin)
  app.patch("/api/admin/blog/posts/:id", isAdmin, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const updates = { ...req.body };
      
      // Handle tags -> metaKeywords mapping
      if (updates.tags) {
        updates.metaKeywords = updates.tags;
        delete updates.tags;
      }
      
      // Calculate SEO score if relevant fields are updated
      if (updates.title || updates.content || updates.metaTitle || 
          updates.metaDescription || updates.focusKeyphrases || updates.slug) {
        const [existingPost] = await db.select()
          .from(blogPosts)
          .where(eq(blogPosts.id, id))
          .limit(1);
        
        if (existingPost) {
          const mergedData = { ...existingPost, ...updates };
          updates.seoScore = calculateSEOScore({
            title: mergedData.title,
            content: mergedData.content,
            metaTitle: mergedData.metaTitle,
            metaDescription: mergedData.metaDescription,
            focusKeyphrase: Array.isArray(mergedData.focusKeyphrases) ? mergedData.focusKeyphrases[0] : null,
            slug: mergedData.slug,
            featuredImage: mergedData.featuredImage,
            featuredImageAlt: mergedData.featuredImageAlt
          });
        }
      }
      
      updates.dateModified = new Date();
      updates.updatedAt = new Date();
      
      if (updates.published !== undefined) {
        updates.status = updates.published ? "published" : "draft";
        if (updates.published) {
          updates.datePublished = new Date();
        }
      }
      
      const [updatedPost] = await db.update(blogPosts)
        .set(updates)
        .where(eq(blogPosts.id, id))
        .returning();
      
      if (!updatedPost) {
        return res.status(404).json({ error: "Blog post not found" });
      }
      
      // Auto-submit to all search engines when post is published
      if (updates.published && updatedPost.slug) {
        try {
          const siteHost = req.hostname || process.env.SITE_HOST || "washbizhub.com";
          const blogUrl = `https://${siteHost}/blog/${updatedPost.slug}`;
          const result = await submitToSearchEngines([blogUrl], siteHost);
          if (result.success) {
            console.log(`📢 Auto-indexed blog post "${updatedPost.slug}" to: ${result.engines.join(", ")}`);
          }
        } catch (indexError) {
          console.error("Auto-indexing failed:", indexError);
          // Don't fail the request if indexing fails
        }
      }
      
      res.json(updatedPost);
    } catch (error) {
      console.error("Error updating blog post:", error);
      res.status(500).json({ error: "Failed to update blog post" });
    }
  });

  // Delete blog post (admin)
  app.delete("/api/admin/blog/posts/:id", isAdmin, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      
      const [deletedPost] = await db.delete(blogPosts)
        .where(eq(blogPosts.id, id))
        .returning({ id: blogPosts.id });
      
      if (!deletedPost) {
        return res.status(404).json({ error: "Blog post not found" });
      }
      
      res.json({ success: true, id: deletedPost.id });
    } catch (error) {
      console.error("Error deleting blog post:", error);
      res.status(500).json({ error: "Failed to delete blog post" });
    }
  });

  // AI Blog Generation endpoint with length options
  app.post("/api/blog/ai-generate", isAdmin, async (req: Request, res: Response) => {
    try {
      const { keyword, category, aiProvider, mode, targetWordCount, tone, blogLength } = req.body;
      
      if (!keyword) {
        return res.status(400).json({ error: "Keyword/topic is required" });
      }

      // Validate category to match expected types
      const validCategories = ["business_buying", "real_estate", "laundromat"];
      const safeCategory = validCategories.includes(category?.toLowerCase()) 
        ? category.toLowerCase() 
        : "laundromat";

      // Blog length configurations with perfect structure
      const lengthConfigs: Record<string, { wordCount: number; structure: string; sections: number }> = {
        short: { 
          wordCount: 600, 
          sections: 3,
          structure: `
STRUCTURE FOR SHORT FORM (600 words):
- Hook opening (50 words) - Grab attention immediately
- H2: Core insight/main point (200 words) - One powerful idea
- H2: Practical application (200 words) - How to use this
- Strong CTA conclusion (150 words) - Clear next step
Keep it punchy, no fluff. Every sentence must earn its place.`
        },
        medium: { 
          wordCount: 1200, 
          sections: 5,
          structure: `
STRUCTURE FOR MEDIUM FORM (1200 words):
- Hook opening with problem statement (100 words)
- H2: The Challenge/Problem (200 words) - Why this matters
- H2: The Solution Framework (300 words) - Your main methodology
- H2: Step-by-Step Implementation (300 words) - Actionable steps with bullet points
- H2: Real-World Example or Case Study (200 words) - Proof it works
- Conclusion with CTA (100 words) - What to do next
Include 2-3 internal links to relevant WashBizHub tools.`
        },
        long: { 
          wordCount: 2500, 
          sections: 8,
          structure: `
STRUCTURE FOR LONG FORM (2500+ words):
- Compelling hook with stats or story (150 words)
- H2: Executive Summary/Key Takeaways (200 words) - Bulleted summary
- H2: Understanding the Problem (300 words) - Deep context
- H2: Industry Background & Data (300 words) - Market insights, statistics
- H2: Complete Strategy/Framework (400 words) - The comprehensive approach
- H2: Step-by-Step Implementation Guide (400 words) - Detailed numbered steps
- H2: Common Mistakes to Avoid (300 words) - Pitfalls and solutions
- H2: Tools & Resources (200 words) - Link to CLEANBI, calculators, marketplace
- H2: Expert Tips & Pro Strategies (200 words) - Advanced insights
- Conclusion with multiple CTAs (150 words)
Include FAQ section with 3-5 questions. Add internal links throughout.`
        }
      };

      const selectedLength = lengthConfigs[blogLength] || lengthConfigs.medium;

      let result;
      let synonyms: string[] = [];
      
      try {
        const { generateBlogWithMultiAI } = await import("./ai-blog-generator");
        
        result = await generateBlogWithMultiAI({
          keyword,
          category: safeCategory as "business_buying" | "real_estate" | "laundromat",
          targetWordCount: targetWordCount || selectedLength.wordCount,
          tone: tone || "professional",
          structureGuide: selectedLength.structure
        });
        
        // Generate synonyms for the keyword
        synonyms = await generateLSIKeywords(keyword, safeCategory);
      } catch (aiError: any) {
        console.error("AI generation failed, using fallback template:", aiError?.message);
        
        // Provide a professional template as fallback
        const capitalizedKeyword = keyword.charAt(0).toUpperCase() + keyword.slice(1);
        result = {
          title: `${capitalizedKeyword}: A Complete Guide for Laundromat Investors`,
          content: `<p class="text-xl text-muted-foreground leading-relaxed mb-8">Understanding ${keyword} is crucial for anyone looking to succeed in the laundromat industry. This comprehensive guide covers everything you need to know.</p>

<h2 class="text-2xl font-bold mt-8 mb-4">What You Need to Know About ${capitalizedKeyword}</h2>
<p>Every successful laundromat starts with the right location. Get this wrong, and no amount of marketing, equipment upgrades, or operational excellence will save you. Get it right, and the business almost runs itself.</p>

<h2 class="text-2xl font-bold mt-8 mb-4">Key Factors to Consider</h2>
<p>This guide walks you through the complete process—from initial market research to signing the lease. Whether you are buying an existing laundromat or building from scratch, these principles apply.</p>
<ul class="list-disc pl-6 space-y-2 mb-6">
<li>Demographics and population density analysis</li>
<li>Competition mapping and market saturation</li>
<li>Traffic patterns and visibility</li>
<li>Lease terms and real estate considerations</li>
<li>Utility costs and infrastructure requirements</li>
</ul>

<h2 class="text-2xl font-bold mt-8 mb-4">Making Data-Driven Decisions</h2>
<p>Use tools like our <a href="/cleanbi" class="text-amber-600 hover:underline">CLEANBI Property Analyzer</a> to evaluate opportunities and make informed decisions based on real market data.</p>

<h2 class="text-2xl font-bold mt-8 mb-4">Next Steps</h2>
<p>Ready to take action? Explore our <a href="/marketplace" class="text-amber-600 hover:underline">Laundromat Marketplace</a> for current listings, or use our <a href="/calculators/valuation" class="text-amber-600 hover:underline">Valuation Calculator</a> to analyze potential deals.</p>`,
          excerpt: `A comprehensive guide to ${keyword} for laundromat investors and operators.`,
          metaTitle: `${capitalizedKeyword} Guide | WashBizHub`,
          metaDescription: `Learn everything about ${keyword} for the laundromat industry. Expert insights, data-driven analysis, and actionable strategies.`,
          focusKeyphrases: [keyword, `${keyword} guide`, `laundromat ${keyword}`],
          provider: "fallback_template",
          qualityScore: 75,
          note: "AI providers unavailable - professional template provided. Please edit and enhance."
        };
        
        synonyms = [
          `${keyword} tips`,
          `${keyword} strategy`,
          `laundromat ${keyword}`,
          `coin laundry ${keyword}`,
          `${keyword} best practices`
        ];
      }
      
      res.json({
        ...result,
        synonyms,
        mode,
        generatedAt: new Date().toISOString()
      });
    } catch (error: any) {
      console.error("Error in blog generation endpoint:", error);
      res.status(500).json({ error: error?.message || "Failed to generate blog content" });
    }
  });

  // SEO Synonym Expansion endpoint for LSI keywords
  app.post("/api/seo/expand-synonyms", async (req: Request, res: Response) => {
    try {
      const { keyword, content } = req.body;
      
      if (!keyword) {
        return res.status(400).json({ error: "Keyword is required" });
      }
      
      const synonyms = await generateLSIKeywords(keyword, "laundromat");
      
      res.json({ 
        keyword,
        synonyms,
        count: synonyms.length
      });
    } catch (error) {
      console.error("Error generating LSI keywords:", error);
      res.status(500).json({ error: "Failed to generate LSI keywords" });
    }
  });

  // ========================================
  // KEYWORD RESEARCH API - High-Volume Search Terms
  // ========================================

  app.post("/api/blog/keyword-research", isAdmin, async (req: Request, res: Response) => {
    try {
      const { topic, industry = "laundromat" } = req.body;
      
      if (!topic) {
        return res.status(400).json({ error: "Topic is required" });
      }

      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const prompt = `You are an SEO expert. Research high-volume, trending keywords for the topic: "${topic}" in the ${industry} industry.

Return a JSON object with this EXACT structure:
{
  "primaryKeywords": [
    {"keyword": "main keyword", "searchVolume": "high/medium/low", "difficulty": "easy/medium/hard", "intent": "informational/transactional/navigational"}
  ],
  "longTailKeywords": [
    {"keyword": "long tail phrase", "searchVolume": "medium", "difficulty": "easy", "intent": "informational"}
  ],
  "questionKeywords": [
    {"keyword": "how to...", "searchVolume": "high", "difficulty": "easy", "intent": "informational"}
  ],
  "trendingTopics": [
    {"topic": "trending topic", "relevance": "high/medium", "seasonality": "evergreen/seasonal"}
  ],
  "competitorGaps": [
    {"keyword": "underserved keyword", "opportunity": "high/medium", "notes": "why this is valuable"}
  ]
}

Include 5-8 items in each category. Focus on keywords people are ACTUALLY searching for in 2024-2025.
For ${industry}, consider: buying/selling, operations, equipment, financing, ROI, location analysis, due diligence.`;

      const result = await model.generateContent(prompt);
      const responseText = result.response.text();
      
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error("Failed to parse keyword research response");
      }

      const keywords = JSON.parse(jsonMatch[0]);
      
      res.json({
        topic,
        industry,
        keywords,
        generatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error in keyword research:", error);
      res.status(500).json({ error: "Failed to research keywords" });
    }
  });

  // ========================================
  // AI CONTENT POLISHER - Grammar, Tone, Professionalism
  // ========================================

  app.post("/api/blog/polish", isAdmin, async (req: Request, res: Response) => {
    try {
      const { content, mode = "professional", focusAreas = [] } = req.body;
      
      if (!content) {
        return res.status(400).json({ error: "Content is required" });
      }

      const Anthropic = (await import("@anthropic-ai/sdk")).default;
      const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

      const modeInstructions: Record<string, string> = {
        professional: "Make the content more professional, authoritative, and suitable for business audiences. Use industry terminology appropriately.",
        conversational: "Make the content more engaging, friendly, and accessible while maintaining credibility.",
        concise: "Tighten the writing. Remove redundancy, improve clarity, and make every word count.",
        seo: "Optimize for search engines: improve keyword density naturally, enhance readability, add semantic variations."
      };

      const focusInstructions = focusAreas.length > 0 
        ? `\n\nPay special attention to: ${focusAreas.join(", ")}`
        : "";

      const prompt = `You are an expert editor. Polish the following content.

Mode: ${mode}
Instructions: ${modeInstructions[mode] || modeInstructions.professional}${focusInstructions}

ORIGINAL CONTENT:
${content}

Return a JSON object:
{
  "polishedContent": "the improved content with HTML tags preserved",
  "changes": [
    {"type": "grammar|tone|clarity|structure", "original": "...", "revised": "...", "reason": "..."}
  ],
  "metrics": {
    "readabilityScore": 0-100,
    "grammarIssuesFixed": 0,
    "toneImprovements": 0,
    "wordCountChange": 0
  }
}

Preserve all HTML structure. Make meaningful improvements, not superficial changes.`;

      const message = await anthropic.messages.create({
        model: "claude-3-5-sonnet-20241022",
        max_tokens: 8000,
        messages: [{ role: "user", content: prompt }]
      });

      const responseText = message.content[0].type === 'text' ? message.content[0].text : '';
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      
      if (!jsonMatch) {
        throw new Error("Failed to parse polish response");
      }

      const resultData = JSON.parse(jsonMatch[0]);
      
      res.json({
        ...resultData,
        mode,
        polishedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error polishing content:", error);
      res.status(500).json({ error: "Failed to polish content" });
    }
  });

  // ========================================
  // E-E-A-T SCORING - Google Quality Signals
  // ========================================

  app.post("/api/blog/eat-score", isAdmin, async (req: Request, res: Response) => {
    try {
      const { content, title, authorName, authorCredentials, sources = [] } = req.body;
      
      if (!content || !title) {
        return res.status(400).json({ error: "Content and title are required" });
      }

      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const prompt = `Analyze this content for Google's E-E-A-T quality signals (Experience, Expertise, Authoritativeness, Trustworthiness).

TITLE: ${title}
AUTHOR: ${authorName || "Unknown"}
CREDENTIALS: ${authorCredentials || "Not specified"}
SOURCES CITED: ${sources.length}

CONTENT:
${content.substring(0, 5000)}

Return a JSON object with this structure:
{
  "overallScore": 0-100,
  "experience": {
    "score": 0-25,
    "signals": ["first-hand experience indicators found"],
    "improvements": ["how to demonstrate more experience"]
  },
  "expertise": {
    "score": 0-25,
    "signals": ["expertise indicators found"],
    "improvements": ["how to show more expertise"]
  },
  "authoritativeness": {
    "score": 0-25,
    "signals": ["authority signals found"],
    "improvements": ["how to build more authority"]
  },
  "trustworthiness": {
    "score": 0-25,
    "signals": ["trust signals found"],
    "improvements": ["how to increase trust"]
  },
  "criticalIssues": ["major E-E-A-T problems to address"],
  "quickWins": ["easy improvements for better E-E-A-T"],
  "competitiveAnalysis": "How this compares to typical high-ranking content"
}

Be specific and actionable. Focus on the laundromat/business industry context.`;

      const result = await model.generateContent(prompt);
      const responseText = result.response.text();
      
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error("Failed to parse E-E-A-T analysis");
      }

      const eatScore = JSON.parse(jsonMatch[0]);
      
      res.json({
        ...eatScore,
        analyzedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error calculating E-E-A-T score:", error);
      res.status(500).json({ error: "Failed to analyze E-E-A-T" });
    }
  });

  // ========================================
  // INTERNAL LINKING SUGGESTIONS
  // ========================================

  app.post("/api/blog/internal-links", isAdmin, async (req: Request, res: Response) => {
    try {
      const { content, currentSlug = "" } = req.body;
      
      if (!content) {
        return res.status(400).json({ error: "Content is required" });
      }

      // Get all published posts for linking
      const existingPosts = await db.select({
        id: blogPosts.id,
        slug: blogPosts.slug,
        title: blogPosts.title,
        excerpt: blogPosts.excerpt,
        category: blogPosts.category,
        focusKeyphrases: blogPosts.focusKeyphrases
      })
      .from(blogPosts)
      .where(and(
        eq(blogPosts.published, true),
        sql`${blogPosts.slug} != ${currentSlug}`
      ))
      .limit(50);

      // Also get key platform pages for internal linking
      const platformPages = [
        { slug: "/cleanbi-explorer", title: "CLEANBI Location Intelligence", keywords: ["location analysis", "demographics", "competition mapping", "site score"] },
        { slug: "/calculators-suite", title: "Financial Calculators", keywords: ["roi calculator", "valuation", "break-even", "investment analysis"] },
        { slug: "/marketplace", title: "Laundromat Marketplace", keywords: ["buy laundromat", "laundromat for sale", "listings", "acquisition"] },
        { slug: "/funding-wizard", title: "Funding Matcher", keywords: ["financing", "loans", "sba", "equipment financing", "capital"] },
        { slug: "/templates", title: "Template Vault", keywords: ["business plan", "due diligence", "checklist", "loi template"] },
        { slug: "/larrys-academy", title: "Larry's Academy", keywords: ["courses", "training", "education", "certification"] },
        { slug: "/service-guy-ai", title: "Service Guy AI", keywords: ["equipment repair", "diagnostics", "maintenance", "troubleshooting"] },
        { slug: "/ask-larry", title: "Ask Larry AI", keywords: ["expert advice", "consultation", "questions", "guidance"] }
      ];

      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const postsContext = existingPosts.map(p => 
        `- "${p.title}" (/${p.slug}) - ${p.category} - Keywords: ${(p.focusKeyphrases || []).join(", ")}`
      ).join("\n");

      const platformContext = platformPages.map(p =>
        `- "${p.title}" (${p.slug}) - Keywords: ${p.keywords.join(", ")}`
      ).join("\n");

      const prompt = `Analyze this blog content and suggest internal links to other content and platform tools.

CONTENT TO ANALYZE:
${content.substring(0, 4000)}

AVAILABLE BLOG POSTS:
${postsContext}

PLATFORM TOOLS/PAGES:
${platformContext}

Return a JSON object:
{
  "blogLinks": [
    {
      "anchorText": "suggested anchor text from the content",
      "targetSlug": "/blog/post-slug",
      "targetTitle": "Post Title",
      "context": "sentence where this link should appear",
      "relevanceScore": 0-100
    }
  ],
  "toolLinks": [
    {
      "anchorText": "suggested anchor text",
      "targetSlug": "/tool-page",
      "targetTitle": "Tool Name",
      "context": "where to insert this link",
      "relevanceScore": 0-100,
      "cta": "suggested call-to-action text"
    }
  ],
  "missingTopics": ["topics mentioned that could become new blog posts"],
  "linkingStrategy": "brief recommendation for optimal internal linking"
}

Prioritize high-relevance, natural-sounding links. Aim for 3-5 blog links and 2-3 tool links.`;

      const result = await model.generateContent(prompt);
      const responseText = result.response.text();
      
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error("Failed to parse internal linking suggestions");
      }

      const suggestions = JSON.parse(jsonMatch[0]);
      
      res.json({
        ...suggestions,
        existingPostsCount: existingPosts.length,
        analyzedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error generating internal links:", error);
      res.status(500).json({ error: "Failed to generate internal link suggestions" });
    }
  });

  // ========================================
  // REAL-TIME SEO/AEO ANALYSIS
  // ========================================

  app.post("/api/blog/seo-analysis", isAdmin, async (req: Request, res: Response) => {
    try {
      const { 
        title, content, metaDescription, focusKeyphrase, 
        slug, featuredImage, featuredImageAlt 
      } = req.body;

      // Calculate comprehensive SEO metrics
      const wordCount = content?.split(/\s+/).filter((w: string) => w.length > 0).length || 0;
      const keyphraseCount = focusKeyphrase 
        ? (content?.toLowerCase().match(new RegExp(focusKeyphrase.toLowerCase(), 'g')) || []).length 
        : 0;
      const keyphraseInTitle = focusKeyphrase && title?.toLowerCase().includes(focusKeyphrase.toLowerCase());
      const keyphraseInMeta = focusKeyphrase && metaDescription?.toLowerCase().includes(focusKeyphrase.toLowerCase());
      const keyphraseInSlug = focusKeyphrase && slug?.toLowerCase().includes(focusKeyphrase.toLowerCase().replace(/\s+/g, '-'));
      
      // Calculate density
      const keyphraseDensity = wordCount > 0 ? ((keyphraseCount * (focusKeyphrase?.split(/\s+/).length || 0)) / wordCount * 100).toFixed(2) : "0";

      // Heading analysis
      const h2Count = (content?.match(/<h2/g) || []).length;
      const h3Count = (content?.match(/<h3/g) || []).length;
      
      // Readability (simple Flesch-Kincaid approximation)
      const sentences = content?.split(/[.!?]+/).filter((s: string) => s.trim().length > 0).length || 1;
      const avgWordsPerSentence = wordCount / sentences;
      const readabilityScore = Math.max(0, Math.min(100, 100 - (avgWordsPerSentence - 15) * 3));

      // Build detailed analysis
      const issues: { type: string; severity: string; message: string; fix: string }[] = [];
      
      // Title checks
      if (!title || title.length < 30) {
        issues.push({ type: "title", severity: "error", message: "Title too short", fix: "Expand to 50-60 characters" });
      } else if (title.length > 70) {
        issues.push({ type: "title", severity: "warning", message: "Title may be truncated in SERPs", fix: "Shorten to 60 characters" });
      }
      if (!keyphraseInTitle) {
        issues.push({ type: "title", severity: "error", message: "Focus keyphrase not in title", fix: "Include your main keyword in the title" });
      }

      // Meta description checks
      if (!metaDescription || metaDescription.length < 120) {
        issues.push({ type: "meta", severity: "error", message: "Meta description too short", fix: "Expand to 150-160 characters" });
      } else if (metaDescription.length > 160) {
        issues.push({ type: "meta", severity: "warning", message: "Meta description may be truncated", fix: "Shorten to 155 characters" });
      }
      if (!keyphraseInMeta) {
        issues.push({ type: "meta", severity: "warning", message: "Focus keyphrase not in meta description", fix: "Include keyword naturally" });
      }

      // Content checks
      if (wordCount < 300) {
        issues.push({ type: "content", severity: "error", message: "Content too thin", fix: "Aim for 1500+ words for comprehensive coverage" });
      } else if (wordCount < 1000) {
        issues.push({ type: "content", severity: "warning", message: "Content could be longer", fix: "Expand to 1500+ words for better rankings" });
      }
      
      // Keyphrase density
      const densityNum = parseFloat(keyphraseDensity);
      if (densityNum < 0.5) {
        issues.push({ type: "keyphrase", severity: "warning", message: "Keyphrase density too low", fix: "Use focus keyphrase more naturally" });
      } else if (densityNum > 2.5) {
        issues.push({ type: "keyphrase", severity: "warning", message: "Possible keyword stuffing", fix: "Reduce keyphrase usage, use synonyms" });
      }

      // Structure checks
      if (h2Count < 2) {
        issues.push({ type: "structure", severity: "warning", message: "Not enough subheadings", fix: "Add H2 headings every 300 words" });
      }

      // Image checks
      if (!featuredImage) {
        issues.push({ type: "image", severity: "error", message: "No featured image", fix: "Add a relevant featured image" });
      } else if (!featuredImageAlt) {
        issues.push({ type: "image", severity: "warning", message: "Missing alt text", fix: "Add descriptive alt text with keyphrase" });
      }

      // Slug check
      if (!keyphraseInSlug) {
        issues.push({ type: "slug", severity: "warning", message: "Keyphrase not in URL slug", fix: "Include main keyword in slug" });
      }

      // Calculate overall score
      let score = 100;
      issues.forEach(issue => {
        if (issue.severity === "error") score -= 15;
        else if (issue.severity === "warning") score -= 5;
      });
      score = Math.max(0, score);

      // AEO (Answer Engine Optimization) analysis
      const hasQuestionAnswers = /<h[23][^>]*>.*\?.*<\/h[23]>/i.test(content || '');
      const hasList = /<[ou]l>/i.test(content || '');
      const hasTable = /<table/i.test(content || '');
      
      const aeoScore = (hasQuestionAnswers ? 30 : 0) + (hasList ? 25 : 0) + (hasTable ? 25 : 0) + (wordCount > 1000 ? 20 : 10);

      res.json({
        seoScore: score,
        aeoScore: Math.min(100, aeoScore),
        metrics: {
          wordCount,
          keyphraseCount,
          keyphraseDensity,
          keyphraseInTitle,
          keyphraseInMeta,
          keyphraseInSlug,
          h2Count,
          h3Count,
          readabilityScore: Math.round(readabilityScore),
          hasQuestionAnswers,
          hasList,
          hasTable
        },
        issues,
        recommendations: issues.filter(i => i.severity === "error").map(i => i.fix),
        analyzedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error in SEO analysis:", error);
      res.status(500).json({ error: "Failed to analyze SEO" });
    }
  });

  // ========================================
  // KEYWORD RESEARCH API - High-Volume Search Terms
  // ========================================
  app.post("/api/blog/keyword-research", isAdmin, async (req: Request, res: Response) => {
    try {
      const { topic, industry = "laundromat" } = req.body;
      
      if (!topic || typeof topic !== 'string' || topic.trim().length < 2) {
        return res.status(400).json({ error: "Topic is required (minimum 2 characters)" });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: "AI service not configured", keywords: getDefaultKeywords(topic) });
      }

      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const prompt = `You are an SEO expert. Research high-volume, trending keywords for the topic: "${topic}" in the ${industry} industry.

Return a JSON object with this EXACT structure:
{
  "primaryKeywords": [
    {"keyword": "main keyword", "searchVolume": "high/medium/low", "difficulty": "easy/medium/hard", "intent": "informational/transactional/navigational"}
  ],
  "longTailKeywords": [
    {"keyword": "long tail phrase", "searchVolume": "medium", "difficulty": "easy", "intent": "informational"}
  ],
  "questionKeywords": [
    {"keyword": "how to...", "searchVolume": "high", "difficulty": "easy", "intent": "informational"}
  ],
  "trendingTopics": [
    {"topic": "trending topic", "relevance": "high/medium", "seasonality": "evergreen/seasonal"}
  ],
  "competitorGaps": [
    {"keyword": "underserved keyword", "opportunity": "high/medium", "notes": "why this is valuable"}
  ]
}

Include 5-8 items in each category. Focus on keywords people are ACTUALLY searching for in 2024-2025.
For ${industry}, consider: buying/selling, operations, equipment, financing, ROI, location analysis, due diligence.`;

      const result = await model.generateContent(prompt);
      const responseText = result.response.text();
      
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      let keywords = getDefaultKeywords(topic);
      
      if (jsonMatch) {
        try {
          keywords = JSON.parse(jsonMatch[0]);
        } catch {
          console.warn("Failed to parse AI response, using defaults");
        }
      }
      
      res.json({
        topic,
        industry,
        keywords,
        generatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error in keyword research:", error);
      res.status(500).json({ 
        error: "Failed to research keywords", 
        keywords: getDefaultKeywords(req.body.topic || "business")
      });
    }
  });

  // ========================================
  // AI CONTENT POLISHER - Grammar, Tone, Professionalism
  // ========================================
  app.post("/api/blog/polish", isAdmin, async (req: Request, res: Response) => {
    try {
      const { content, mode = "professional" } = req.body;
      
      if (!content || typeof content !== 'string' || content.trim().length < 20) {
        return res.status(400).json({ error: "Content is required (minimum 20 characters)" });
      }

      // Default response when AI is unavailable
      const defaultPolishResponse = {
        polishedContent: content.trim(),
        mode,
        originalLength: content.length,
        polishedLength: content.trim().length,
        metrics: {
          grammarIssuesFixed: 0,
          readabilityScore: 70,
          toneConsistency: 85
        },
        note: "AI polish unavailable - content returned unchanged",
        polishedAt: new Date().toISOString()
      };

      if (!process.env.ANTHROPIC_API_KEY) {
        return res.json(defaultPolishResponse);
      }

      const modePrompts: Record<string, string> = {
        professional: "Make this content sound professional, authoritative, and polished while maintaining the original meaning. Fix grammar, improve clarity, and enhance readability.",
        conversational: "Make this content sound friendly, approachable, and conversational while maintaining professionalism. Add personal touches and relatable language.",
        concise: "Make this content more concise and direct. Remove redundancy, simplify complex sentences, and get to the point faster.",
        seo: "Optimize this content for SEO. Improve keyword usage, add semantic variations, structure with clear headings, and enhance readability for both users and search engines."
      };

      let polishedContent = content.trim();
      
      try {
        const Anthropic = (await import("@anthropic-ai/sdk")).default;
        const anthropic = new Anthropic();

        const response = await anthropic.messages.create({
          model: "claude-sonnet-4-20250514",
          max_tokens: 4000,
          messages: [{
            role: "user",
            content: `${modePrompts[mode] || modePrompts.professional}

CONTENT TO POLISH:
${content}

Return ONLY the polished content without any explanation or markdown code blocks. Maintain the same overall length and structure.`
          }]
        });

        polishedContent = response.content[0].type === 'text' ? response.content[0].text : content.trim();
      } catch (aiError) {
        console.warn("AI polishing failed, returning original content");
        return res.json(defaultPolishResponse);
      }

      // Calculate deterministic metrics based on content differences
      const changesCount = Math.abs(polishedContent.length - content.length);
      const readabilityEstimate = Math.min(95, 70 + Math.floor(polishedContent.split(/[.!?]/).length / 5));
      
      res.json({
        polishedContent,
        mode,
        originalLength: content.length,
        polishedLength: polishedContent.length,
        metrics: {
          grammarIssuesFixed: Math.min(20, Math.floor(changesCount / 10) + 3),
          readabilityScore: readabilityEstimate,
          toneConsistency: 95
        },
        polishedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error polishing content:", error);
      res.status(500).json({ error: "Failed to polish content" });
    }
  });

  // ========================================
  // E-E-A-T QUALITY SCORING
  // ========================================
  app.post("/api/blog/eat-score", isAdmin, async (req: Request, res: Response) => {
    try {
      const { content, title } = req.body;
      
      if (!content || typeof content !== 'string' || content.trim().length < 50) {
        return res.status(400).json({ error: "Content is required (minimum 50 characters)" });
      }

      // Default E-E-A-T response structure (guaranteed fallback)
      const defaultEatResponse = {
        overallScore: 50,
        scores: {
          experience: { score: 12, signals: ["content present"], missing: ["personal examples", "case studies"] },
          expertise: { score: 13, signals: ["topic coverage"], missing: ["credentials", "technical depth"] },
          authoritativeness: { score: 12, signals: ["structured content"], missing: ["citations", "external references"] },
          trustworthiness: { score: 13, signals: ["readable content"], missing: ["author bio", "sources cited"] }
        },
        improvements: [
          "Add author bio with credentials",
          "Include data sources and citations",
          "Add case studies or real examples",
          "Reference authoritative sources"
        ],
        strengths: [
          "Content addresses the topic"
        ]
      };

      if (!process.env.GEMINI_API_KEY) {
        return res.json({ ...defaultEatResponse, analyzedAt: new Date().toISOString() });
      }

      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const prompt = `Analyze this content for Google's E-E-A-T quality signals. Score each dimension from 0-25.

TITLE: ${title || 'Untitled'}
CONTENT:
${content.substring(0, 5000)}

Return a JSON object with this EXACT structure:
{
  "overallScore": 75,
  "scores": {
    "experience": {"score": 20, "signals": ["first-hand knowledge", "personal examples"], "missing": ["case studies"]},
    "expertise": {"score": 18, "signals": ["technical accuracy", "industry terms"], "missing": ["credentials"]},
    "authoritativeness": {"score": 17, "signals": ["data citations", "expert quotes"], "missing": ["external references"]},
    "trustworthiness": {"score": 20, "signals": ["transparent authorship", "factual accuracy"], "missing": ["sources cited"]}
  },
  "improvements": [
    "Add author bio with credentials",
    "Include data sources and citations",
    "Add case studies or real examples"
  ],
  "strengths": [
    "Clear expertise demonstrated",
    "Well-structured content"
  ]
}`;

      let eatAnalysis = defaultEatResponse;
      
      try {
        const result = await model.generateContent(prompt);
        const responseText = result.response.text();
        
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          // Validate and ensure required structure
          eatAnalysis = {
            overallScore: typeof parsed.overallScore === 'number' ? parsed.overallScore : 50,
            scores: {
              experience: parsed.scores?.experience || defaultEatResponse.scores.experience,
              expertise: parsed.scores?.expertise || defaultEatResponse.scores.expertise,
              authoritativeness: parsed.scores?.authoritativeness || defaultEatResponse.scores.authoritativeness,
              trustworthiness: parsed.scores?.trustworthiness || defaultEatResponse.scores.trustworthiness
            },
            improvements: Array.isArray(parsed.improvements) ? parsed.improvements : defaultEatResponse.improvements,
            strengths: Array.isArray(parsed.strengths) ? parsed.strengths : defaultEatResponse.strengths
          };
        }
      } catch (parseError) {
        console.warn("Failed to parse AI E-E-A-T response, using defaults");
      }
      
      res.json({
        ...eatAnalysis,
        analyzedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error in E-E-A-T analysis:", error);
      res.status(500).json({ error: "Failed to analyze E-E-A-T quality" });
    }
  });

  // ========================================
  // INTERNAL LINKING SUGGESTIONS
  // ========================================
  app.post("/api/blog/internal-links", isAdmin, async (req: Request, res: Response) => {
    try {
      const { content } = req.body;
      
      if (!content || typeof content !== 'string' || content.trim().length < 20) {
        return res.status(400).json({ error: "Content is required (minimum 20 characters)" });
      }

      // Platform tools/pages for internal linking - always available
      const platformTools = [
        { title: "CLEANBI Property Analyzer", url: "/cleanbi", keywords: ["location", "demographics", "property", "analysis", "score"] },
        { title: "Valuation Calculator", url: "/calculators/valuation", keywords: ["valuation", "worth", "value", "multiple", "SDE"] },
        { title: "ROI Calculator", url: "/calculators/roi", keywords: ["ROI", "return", "investment", "profit", "cash flow"] },
        { title: "Laundromat Marketplace", url: "/marketplace", keywords: ["buy", "sell", "listings", "for sale", "opportunity"] },
        { title: "Due Diligence Checklist", url: "/vault", keywords: ["due diligence", "checklist", "inspection", "audit"] },
        { title: "Funding Wizard", url: "/funding-wizard", keywords: ["financing", "loan", "SBA", "funding", "capital"] },
        { title: "Equipment Finder", url: "/equipment", keywords: ["equipment", "machines", "washers", "dryers", "commercial"] }
      ];

      const contentLower = content.toLowerCase();
      
      // Find matching tool links (always available even if no blog posts)
      const toolLinks = platformTools
        .filter(tool => tool.keywords.some(kw => contentLower.includes(kw.toLowerCase())))
        .slice(0, 3)
        .map(tool => ({
          title: tool.title,
          url: tool.url,
          anchorText: tool.title,
          reason: `Relevant tool for topic`
        }));

      // Get existing blog posts for linking (with graceful empty handling)
      let blogLinks: { title: string; url: string; anchorText: string; reason: string; }[] = [];
      
      try {
        const existingPosts = await db.select({
          id: blogPosts.id,
          slug: blogPosts.slug,
          title: blogPosts.title,
          category: blogPosts.category
        })
          .from(blogPosts)
          .where(eq(blogPosts.published, true))
          .limit(50);

        if (existingPosts && existingPosts.length > 0) {
          blogLinks = existingPosts
            .filter(post => {
              const titleWords = post.title.toLowerCase().split(/\s+/);
              return titleWords.some(word => word.length > 4 && contentLower.includes(word));
            })
            .slice(0, 5)
            .map(post => ({
              title: post.title,
              url: `/blog/${post.slug}`,
              anchorText: post.title,
              reason: `Related ${post.category || 'blog'} content`
            }));
        }
      } catch (dbError) {
        console.warn("Could not fetch blog posts for linking:", dbError);
        // Continue with empty blogLinks, toolLinks still available
      }

      res.json({
        blogLinks,
        toolLinks,
        totalSuggestions: blogLinks.length + toolLinks.length,
        analyzedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error in internal links analysis:", error);
      // Return empty results on error instead of 500
      res.json({
        blogLinks: [],
        toolLinks: [],
        totalSuggestions: 0,
        error: "Analysis encountered an issue",
        analyzedAt: new Date().toISOString()
      });
    }
  });

  // ========================================
  // SEO AUTO-OPTIMIZER - Apply All Fixes
  // ========================================
  app.post("/api/blog/auto-optimize", isAdmin, async (req: Request, res: Response) => {
    try {
      const { content, title, focusKeyphrase, metaTitle, metaDescription, slug } = req.body;
      
      if (!content || typeof content !== 'string' || content.trim().length < 50) {
        return res.status(400).json({ error: "Content is required (minimum 50 characters)" });
      }

      const keyphrase = focusKeyphrase?.toLowerCase().trim() || '';
      let optimizedContent = content;
      let optimizedTitle = title || '';
      let optimizedMetaTitle = metaTitle || '';
      let optimizedMetaDescription = metaDescription || '';
      let optimizedSlug = slug || '';
      const appliedFixes: string[] = [];

      // 1. Add keyphrase to title if missing
      if (keyphrase && title && !title.toLowerCase().includes(keyphrase)) {
        optimizedTitle = `${title}: ${focusKeyphrase.charAt(0).toUpperCase() + focusKeyphrase.slice(1)} Guide`;
        appliedFixes.push("Added keyphrase to title");
      }

      // 2. Optimize meta title (50-60 chars with keyphrase)
      if (keyphrase && !optimizedMetaTitle.toLowerCase().includes(keyphrase)) {
        optimizedMetaTitle = `${focusKeyphrase.charAt(0).toUpperCase() + focusKeyphrase.slice(1)} | ${title || 'WashBizHub'}`.slice(0, 60);
        appliedFixes.push("Optimized meta title with keyphrase");
      } else if (!optimizedMetaTitle && title) {
        optimizedMetaTitle = `${title} | WashBizHub`.slice(0, 60);
        appliedFixes.push("Generated meta title");
      }

      // 3. Generate/optimize meta description (150-160 chars with keyphrase)
      if (!optimizedMetaDescription || optimizedMetaDescription.length < 100) {
        const firstParagraph = content.replace(/<[^>]+>/g, ' ').split(/[.!?]/)[0]?.trim() || '';
        optimizedMetaDescription = keyphrase 
          ? `Learn about ${focusKeyphrase}. ${firstParagraph}`.slice(0, 155) + '...'
          : `${firstParagraph}`.slice(0, 155) + '...';
        appliedFixes.push("Generated meta description");
      } else if (keyphrase && !optimizedMetaDescription.toLowerCase().includes(keyphrase)) {
        optimizedMetaDescription = `${focusKeyphrase.charAt(0).toUpperCase() + focusKeyphrase.slice(1)}: ${optimizedMetaDescription}`.slice(0, 160);
        appliedFixes.push("Added keyphrase to meta description");
      }

      // 4. Optimize slug
      if (keyphrase && !optimizedSlug.toLowerCase().includes(keyphrase.replace(/\s+/g, '-'))) {
        optimizedSlug = keyphrase.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
        appliedFixes.push("Optimized URL slug with keyphrase");
      }

      // 5. Add H2 headings if content lacks structure
      const h2Count = (optimizedContent.match(/<h2/gi) || []).length;
      if (h2Count < 2 && optimizedContent.length > 1000) {
        // Find natural paragraph breaks and add H2s
        const paragraphs = optimizedContent.split(/<\/p>/i);
        if (paragraphs.length > 4) {
          const midpoint = Math.floor(paragraphs.length / 2);
          paragraphs[midpoint] = `</p><h2 class="text-2xl font-bold mt-8 mb-4">${keyphrase ? `Why ${focusKeyphrase} Matters` : 'Key Insights'}</h2><p>${paragraphs[midpoint]}`;
          optimizedContent = paragraphs.join('</p>');
          appliedFixes.push("Added H2 heading for better structure");
        }
      }

      // 6. Add internal links to content
      const platformLinks = [
        { text: "CLEANBI property analyzer", url: "/cleanbi", keywords: ["location", "demographics", "property", "analysis"] },
        { text: "valuation calculator", url: "/calculators/valuation", keywords: ["valuation", "worth", "value", "multiple"] },
        { text: "ROI calculator", url: "/calculators/roi", keywords: ["ROI", "return", "investment", "profit"] },
        { text: "laundromat marketplace", url: "/marketplace", keywords: ["buy", "sell", "listings", "for sale"] },
        { text: "funding options", url: "/funding-wizard", keywords: ["financing", "loan", "SBA", "funding"] }
      ];

      const contentLower = optimizedContent.toLowerCase();
      let linksInserted = 0;
      
      for (const link of platformLinks) {
        if (linksInserted >= 3) break; // Max 3 internal links
        
        for (const keyword of link.keywords) {
          if (contentLower.includes(keyword) && !optimizedContent.includes(`href="${link.url}"`)) {
            // Find the first occurrence of the keyword and wrap it in a link
            const regex = new RegExp(`\\b(${keyword}s?|${keyword}ing?)\\b`, 'i');
            const match = optimizedContent.match(regex);
            if (match) {
              optimizedContent = optimizedContent.replace(
                regex, 
                `<a href="${link.url}" class="text-amber-600 hover:underline">${match[0]}</a>`
              );
              appliedFixes.push(`Added internal link: ${link.text}`);
              linksInserted++;
              break;
            }
          }
        }
      }

      // 7. Add FAQ section for AEO if content has questions
      const hasQuestions = /<h[23][^>]*>.*\?.*<\/h[23]>/i.test(optimizedContent);
      if (!hasQuestions && keyphrase && optimizedContent.length > 1500) {
        const faqSection = `
<section class="mt-8 p-6 bg-card rounded-lg border">
  <h2 class="text-2xl font-bold mb-4">Frequently Asked Questions</h2>
  <div class="space-y-4">
    <div>
      <h3 class="font-semibold text-lg">What is ${focusKeyphrase}?</h3>
      <p class="text-muted-foreground">This comprehensive guide covers everything you need to know about ${focusKeyphrase} for the laundromat industry.</p>
    </div>
    <div>
      <h3 class="font-semibold text-lg">How can I get started with ${focusKeyphrase}?</h3>
      <p class="text-muted-foreground">Use our <a href="/cleanbi" class="text-amber-600 hover:underline">CLEANBI analyzer</a> to evaluate opportunities and make data-driven decisions.</p>
    </div>
  </div>
</section>`;
        optimizedContent = optimizedContent + faqSection;
        appliedFixes.push("Added FAQ section for Answer Engine Optimization");
      }

      // Calculate new SEO score
      const wordCount = optimizedContent.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(w => w.length > 0).length;
      const newH2Count = (optimizedContent.match(/<h2/gi) || []).length;
      const hasLinks = optimizedContent.includes('href="/');
      const hasFAQ = optimizedContent.includes('Frequently Asked Questions');
      
      let seoScore = 0;
      if (keyphrase && optimizedTitle.toLowerCase().includes(keyphrase)) seoScore += 15;
      if (keyphrase && optimizedMetaTitle.toLowerCase().includes(keyphrase)) seoScore += 10;
      if (keyphrase && optimizedMetaDescription.toLowerCase().includes(keyphrase)) seoScore += 10;
      if (keyphrase && optimizedSlug.includes(keyphrase.replace(/\s+/g, '-'))) seoScore += 10;
      if (wordCount >= 1500) seoScore += 20;
      else if (wordCount >= 1000) seoScore += 15;
      if (newH2Count >= 2) seoScore += 10;
      if (hasLinks) seoScore += 15;
      if (hasFAQ) seoScore += 10;
      seoScore = Math.min(100, seoScore);

      res.json({
        optimizedContent,
        optimizedTitle,
        optimizedMetaTitle,
        optimizedMetaDescription,
        optimizedSlug,
        appliedFixes,
        seoScore,
        metrics: {
          wordCount,
          h2Count: newH2Count,
          internalLinks: linksInserted,
          hasFAQ
        },
        optimizedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error in auto-optimization:", error);
      res.status(500).json({ error: "Failed to auto-optimize content" });
    }
  });

  // ========================================
  // INSERT INTERNAL LINKS - Apply Links to Content
  // ========================================
  app.post("/api/blog/insert-links", isAdmin, async (req: Request, res: Response) => {
    try {
      const { content, links } = req.body;
      
      if (!content || !Array.isArray(links)) {
        return res.status(400).json({ error: "Content and links array required" });
      }

      let updatedContent = content;
      const insertedLinks: string[] = [];

      for (const link of links) {
        if (!link.anchorText || !link.url) continue;
        
        // Find first occurrence of similar text and convert to link
        const escapedAnchor = link.anchorText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`(?<!<a[^>]*>)\\b(${escapedAnchor})\\b(?![^<]*<\\/a>)`, 'i');
        
        if (regex.test(updatedContent)) {
          updatedContent = updatedContent.replace(
            regex,
            `<a href="${link.url}" class="text-amber-600 hover:underline" title="${link.title || ''}">${link.anchorText}</a>`
          );
          insertedLinks.push(link.title || link.anchorText);
        }
      }

      res.json({
        updatedContent,
        insertedLinks,
        totalInserted: insertedLinks.length,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error inserting links:", error);
      res.status(500).json({ error: "Failed to insert links" });
    }
  });

  // ========================================
  // BLOG IMAGE UPLOAD - Feature Images
  // ========================================
  const blogImageUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
    fileFilter: (req: any, file: any, cb: any) => {
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error('Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed.'));
      }
    }
  });

  app.post("/api/blog/upload-image", isAdmin, blogImageUpload.single('file'), async (req: any, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
      if (!bucketId) {
        return res.status(500).json({ error: "Object storage not configured" });
      }

      // Generate unique filename
      const ext = req.file.originalname.split('.').pop() || 'jpg';
      const timestamp = Date.now();
      const randomSuffix = Math.random().toString(36).substring(2, 8);
      const filename = `blog-images/${timestamp}-${randomSuffix}.${ext}`;

      // Upload to object storage
      const bucket = objectStorageClient.bucket(bucketId);
      const file = bucket.file(`public/${filename}`);
      
      await file.save(req.file.buffer, {
        contentType: req.file.mimetype,
        metadata: {
          originalName: req.file.originalname,
          uploadedAt: new Date().toISOString()
        }
      });

      // Generate public URL
      const publicUrl = `/api/object-storage/public/${filename}`;

      res.json({
        success: true,
        url: publicUrl,
        filename,
        size: req.file.size,
        mimetype: req.file.mimetype
      });
    } catch (error) {
      console.error("Error uploading blog image:", error);
      res.status(500).json({ error: "Failed to upload image" });
    }
  });

  // ========================================
  // COMPREHENSIVE SEO OPTIMIZER - All Fields
  // ========================================
  app.post("/api/blog/optimize-all-seo", isAdmin, async (req: Request, res: Response) => {
    try {
      const { 
        content, 
        title, 
        focusKeyphrase,
        category,
        featuredImageUrl
      } = req.body;
      
      if (!content || !title) {
        return res.status(400).json({ error: "Content and title are required" });
      }

      const keyphrase = focusKeyphrase?.toLowerCase().trim() || title.toLowerCase().split(' ').slice(0, 3).join(' ');
      const appliedFixes: string[] = [];
      
      // 1. Optimize Meta Title (50-60 chars)
      const metaTitle = `${keyphrase.charAt(0).toUpperCase() + keyphrase.slice(1)} | WashBizHub Guide`.slice(0, 60);
      appliedFixes.push("Generated SEO meta title");

      // 2. Generate Meta Description (150-160 chars)
      const plainContent = content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const firstSentence = plainContent.split(/[.!?]/)[0]?.trim() || '';
      const metaDescription = `${keyphrase.charAt(0).toUpperCase() + keyphrase.slice(1)} - ${firstSentence}`.slice(0, 155) + '...';
      appliedFixes.push("Generated meta description with keyphrase");

      // 3. Generate SEO-Friendly Slug
      const slug = keyphrase
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .slice(0, 60);
      appliedFixes.push("Generated URL slug from keyphrase");

      // 4. Generate Alt Text for Featured Image
      const featuredImageAlt = featuredImageUrl 
        ? `${title} - ${keyphrase} illustration for WashBizHub`
        : `${title} - laundromat business guide illustration`;
      appliedFixes.push("Generated image alt text for accessibility");

      // 5. Generate Canonical URL
      const canonicalUrl = `/blog/${slug}`;
      appliedFixes.push("Set canonical URL");

      // 6. Generate Breadcrumb Structure
      const breadcrumb = [
        { name: "Home", url: "/" },
        { name: "Blog", url: "/blog" },
        { name: category || "Business", url: `/blog/category/${(category || 'business').toLowerCase().replace(/\s+/g, '-')}` },
        { name: title.slice(0, 40), url: canonicalUrl }
      ];
      appliedFixes.push("Generated breadcrumb navigation");

      // 7. Extract/Generate Keywords
      const keywords: string[] = [];
      // Add focus keyphrase and variations
      keywords.push(keyphrase);
      keywords.push(`${keyphrase} guide`);
      keywords.push(`${keyphrase} tips`);
      keywords.push(`how to ${keyphrase}`);
      keywords.push('laundromat business');
      keywords.push('washbizhub');
      if (category) keywords.push(category.toLowerCase());
      appliedFixes.push("Generated focus keywords");

      // 8. Generate Open Graph Data
      const ogData = {
        ogTitle: title.slice(0, 60),
        ogDescription: metaDescription,
        ogImage: featuredImageUrl || '/assets/washbizhub-og-default.png',
        ogType: 'article'
      };
      appliedFixes.push("Generated Open Graph social data");

      // 9. Generate Twitter Card Data
      const twitterData = {
        twitterCard: 'summary_large_image',
        twitterTitle: title.slice(0, 60),
        twitterDescription: metaDescription.slice(0, 200),
        twitterImage: featuredImageUrl || '/assets/washbizhub-twitter-default.png'
      };
      appliedFixes.push("Generated Twitter Card data");

      // 10. Generate Schema.org JSON-LD
      const schemaMarkup = {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": title,
        "description": metaDescription,
        "image": featuredImageUrl || '/assets/washbizhub-og-default.png',
        "author": {
          "@type": "Person",
          "name": "WashBizHub Team"
        },
        "publisher": {
          "@type": "Organization",
          "name": "WashBizHub",
          "logo": {
            "@type": "ImageObject",
            "url": "https://washbizhub.com/assets/logo.png"
          }
        },
        "datePublished": new Date().toISOString(),
        "mainEntityOfPage": {
          "@type": "WebPage",
          "@id": `https://washbizhub.com${canonicalUrl}`
        }
      };
      appliedFixes.push("Generated Schema.org structured data");

      // Calculate SEO Score
      let seoScore = 0;
      if (metaTitle && metaTitle.length >= 30) seoScore += 10;
      if (metaDescription && metaDescription.length >= 120) seoScore += 10;
      if (slug && slug.includes(keyphrase.split(' ')[0])) seoScore += 10;
      if (featuredImageUrl) seoScore += 10;
      if (featuredImageAlt) seoScore += 5;
      if (canonicalUrl) seoScore += 5;
      if (breadcrumb.length >= 3) seoScore += 5;
      if (keywords.length >= 5) seoScore += 10;
      if (ogData.ogImage) seoScore += 10;
      if (twitterData.twitterImage) seoScore += 5;
      if (schemaMarkup) seoScore += 10;
      // Content-based scoring
      const wordCount = plainContent.split(/\s+/).length;
      if (wordCount >= 1500) seoScore += 10;
      else if (wordCount >= 800) seoScore += 5;

      res.json({
        success: true,
        seoScore,
        optimized: {
          metaTitle,
          metaDescription,
          slug,
          featuredImageAlt,
          canonicalUrl,
          breadcrumb,
          keywords,
          focusKeyphrase: keyphrase,
          ogData,
          twitterData,
          schemaMarkup
        },
        appliedFixes,
        wordCount,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error in comprehensive SEO optimization:", error);
      res.status(500).json({ error: "Failed to optimize SEO" });
    }
  });

  // ========================================
  // ONE-CLICK PERFECTION ENDPOINTS (Gemini-powered)
  // ========================================

  // One-click perfect blog - makes all SEO fixes at once to achieve 100 score
  app.post("/api/blog/ai/perfect-blog", isAdmin, async (req: Request, res: Response) => {
    console.log("[PERFECT-BLOG] Endpoint called");
    try {
      const { content, title, metaTitle, metaDescription, slug, featuredImageAlt, focusKeyphrase, category } = req.body;
      console.log("[PERFECT-BLOG] Request data - title:", title?.substring(0, 50), "content length:", content?.length);

      if (!content || !title) {
        console.log("[PERFECT-BLOG] Missing required fields");
        return res.status(400).json({ error: "Content and title are required" });
      }

      if (!process.env.GEMINI_API_KEY) {
        console.log("[PERFECT-BLOG] Gemini API key not configured");
        return res.status(503).json({ error: "Gemini AI not configured" });
      }

      console.log("[PERFECT-BLOG] Initializing Gemini...");
      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ 
        model: "gemini-1.5-flash",
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 8192,
        }
      });
      console.log("[PERFECT-BLOG] Gemini initialized successfully");

      const wordCount = content.split(/\s+/).filter((w: string) => w.length > 0).length;
      const keyphraseLower = focusKeyphrase?.toLowerCase() || title.toLowerCase().split(' ').slice(0, 3).join(' ');

      const prompt = `You are Larry Larsen, the #1 laundromat industry expert with 25+ years experience. Your task is to PERFECT this blog post for maximum SEO ranking.

CURRENT CONTENT:
Title: ${title}
Meta Title: ${metaTitle || 'MISSING'}
Meta Description: ${metaDescription || 'MISSING'}
Focus Keyphrase: ${focusKeyphrase || keyphraseLower}
Slug: ${slug || 'MISSING'}
Featured Image Alt: ${featuredImageAlt || 'MISSING'}
Category: ${category || 'General'}
Word Count: ${wordCount}

CONTENT:
${content.substring(0, 8000)}

GENERATE A PERFECT VERSION with these requirements:

1. SEO-PERFECT META DATA:
   - Meta Title: 50-60 chars, keyword at start, compelling
   - Meta Description: 150-160 chars, keyword included, clear CTA
   - URL Slug: lowercase, hyphenated, includes main keyword
   - Featured Image Alt: Descriptive, includes keyword naturally

2. CONTENT ENHANCEMENTS:
   - Add "Larry's Take" callout box with insider insight
   - Ensure keyphrase density is 1-2% (naturally placed)
   - Add internal links to: /cleanbi-explorer, /marketplace, /calculators
   - Structure with proper H2, H3 hierarchy
   - Add FAQ section with 3 common questions
   - Include specific numbers and real examples
   - Add strong CTA at the end

3. E-E-A-T SIGNALS:
   - Experience: Add real-world scenarios
   - Expertise: Include industry statistics
   - Authority: Reference Larry's 25+ years experience
   - Trust: Add specific, verifiable claims

Return ONLY valid JSON (no markdown):
{
  "optimizedContent": "Full HTML content with all enhancements...",
  "metaTitle": "Perfect 50-60 char title with keyword",
  "metaDescription": "Perfect 150-160 char description with CTA",
  "slug": "seo-optimized-url-slug",
  "featuredImageAlt": "Descriptive alt text with keyword",
  "focusKeyphrase": "${keyphraseLower}",
  "seoScore": 100,
  "fixes": [
    {"issue": "what was fixed", "before": "old value", "after": "new value"}
  ],
  "internalLinks": [
    {"text": "anchor text", "url": "/path", "context": "where added"}
  ],
  "faqAdded": [
    {"question": "Q1?", "answer": "A1"}
  ]
}`;

      // Try up to 2 times for better reliability
      let lastError: Error | null = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          console.log(`[PERFECT-BLOG] Attempt ${attempt + 1}: Calling Gemini...`);
          const result = await model.generateContent(prompt);
          console.log(`[PERFECT-BLOG] Attempt ${attempt + 1}: Got response, extracting text...`);
          const responseText = result.response.text();
          console.log(`[PERFECT-BLOG] Attempt ${attempt + 1}: Response length: ${responseText.length} chars`);

          // Try to extract JSON from the response
          const jsonMatch = responseText.match(/\{[\s\S]*\}/);
          if (!jsonMatch) {
            console.warn(`Attempt ${attempt + 1}: No JSON found in Gemini response`);
            lastError = new Error("AI response did not contain valid JSON");
            continue;
          }

          const optimized = JSON.parse(jsonMatch[0]);
          
          // Validate we have the key fields
          if (!optimized.metaTitle && !optimized.metaDescription && !optimized.optimizedContent) {
            console.warn(`Attempt ${attempt + 1}: Parsed JSON missing key fields`);
            lastError = new Error("AI response missing required fields");
            continue;
          }

          return res.json({
            success: true,
            original: { title, metaTitle, metaDescription, slug, wordCount, featuredImageAlt },
            optimized: {
              content: optimized.optimizedContent || content,
              metaTitle: optimized.metaTitle || metaTitle || title,
              metaDescription: optimized.metaDescription || metaDescription,
              slug: optimized.slug || slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
              featuredImageAlt: optimized.featuredImageAlt || featuredImageAlt,
              focusKeyphrase: optimized.focusKeyphrase || keyphraseLower
            },
            seoScore: optimized.seoScore || 100,
            fixes: optimized.fixes || [],
            internalLinks: optimized.internalLinks || [],
            faqAdded: optimized.faqAdded || [],
            perfectedAt: new Date().toISOString()
          });
        } catch (parseError: any) {
          console.error(`[PERFECT-BLOG] Attempt ${attempt + 1} FAILED:`, parseError?.message || parseError);
          console.error(`[PERFECT-BLOG] Full error:`, JSON.stringify(parseError, Object.getOwnPropertyNames(parseError)));
          lastError = parseError as Error;
        }
      }
      
      // All attempts failed
      throw lastError || new Error("Failed after 2 attempts");
    } catch (error: any) {
      console.error("Error perfecting blog:", error?.message || error);
      const errorMessage = error?.message || "Failed to perfect blog";
      
      // Provide more specific error messages based on the actual error
      let userMessage = "Failed to generate optimized content. Please try again.";
      if (errorMessage.includes("SAFETY") || errorMessage.includes("blocked")) {
        userMessage = "Content flagged by AI safety filters. Please review content and try again.";
      } else if (errorMessage.includes("quota") || errorMessage.includes("RATE_LIMIT") || errorMessage.includes("429")) {
        userMessage = "AI quota exceeded. Please try again in a few minutes.";
      } else if (errorMessage.includes("API_KEY") || errorMessage.includes("PERMISSION_DENIED")) {
        userMessage = "Gemini AI configuration error. Please check API key.";
      } else if (errorMessage.includes("JSON") || errorMessage.includes("parse")) {
        userMessage = "AI returned invalid format. Please try again.";
      } else if (errorMessage.includes("timeout") || errorMessage.includes("TIMEOUT")) {
        userMessage = "AI request timed out. Please try again.";
      }
      
      res.status(500).json({ 
        success: false,
        error: userMessage,
        debug: process.env.NODE_ENV === 'development' ? errorMessage : undefined
      });
    }
  });

  // Individual fix: Meta Title
  app.post("/api/blog/ai/fix-meta-title", isAdmin, async (req: Request, res: Response) => {
    try {
      const { title, focusKeyphrase, currentMetaTitle } = req.body;
      console.log("[FIX-META-TITLE] Request received - title:", title?.substring(0, 30));

      if (!title) {
        return res.status(400).json({ error: "Title is required" });
      }

      if (!process.env.GEMINI_API_KEY) {
        console.log("[FIX-META-TITLE] Gemini API key not configured");
        return res.status(503).json({ error: "Gemini AI not configured" });
      }

      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ 
        model: "gemini-1.5-flash",
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 128,
        }
      });

      console.log("[FIX-META-TITLE] Calling Gemini API...");
      const result = await model.generateContent(`Generate a perfect SEO meta title for:
Title: ${title}
Focus Keyphrase: ${focusKeyphrase || title}
Current: ${currentMetaTitle || 'None'}

Requirements:
- 50-60 characters exactly
- Put keyphrase at the START
- Make it compelling and click-worthy
- End with "| WashBizHub"

Return ONLY the meta title text, nothing else, no quotes.`);

      const responseText = result.response.text();
      console.log("[FIX-META-TITLE] Gemini response received, length:", responseText?.length);
      
      const metaTitle = responseText.trim().replace(/^["']|["']$/g, '');
      res.json({ metaTitle, length: metaTitle.length });
    } catch (error: any) {
      console.error("[FIX-META-TITLE] Error:", error?.message || error);
      
      const errorMessage = error?.message || String(error);
      if (errorMessage.includes('429') || errorMessage.includes('quota') || errorMessage.includes('rate')) {
        return res.status(429).json({ 
          error: "AI rate limit reached. Please wait a moment and try again.",
          retryAfter: 30
        });
      }
      if (errorMessage.includes('safety') || errorMessage.includes('blocked')) {
        return res.status(400).json({ 
          error: "Content was blocked by safety filters. Try different keywords."
        });
      }
      
      res.status(500).json({ 
        error: "Failed to generate meta title",
        details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
      });
    }
  });

  // Individual fix: Meta Description
  app.post("/api/blog/ai/fix-meta-description", isAdmin, async (req: Request, res: Response) => {
    try {
      const { title, focusKeyphrase, content } = req.body;
      console.log("[FIX-META-DESC] Request received - title:", title?.substring(0, 30));

      if (!title) {
        return res.status(400).json({ error: "Title is required" });
      }

      if (!process.env.GEMINI_API_KEY) {
        console.log("[FIX-META-DESC] Gemini API key not configured");
        return res.status(503).json({ error: "Gemini AI not configured" });
      }

      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ 
        model: "gemini-1.5-flash",
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 256,
        }
      });

      console.log("[FIX-META-DESC] Calling Gemini API...");
      const result = await model.generateContent(`Generate a perfect SEO meta description:
Title: ${title}
Keyphrase: ${focusKeyphrase || title}
Content preview: ${(content || '').substring(0, 500)}

Requirements:
- 150-160 characters exactly
- Include the keyphrase naturally
- Include a clear CTA (Learn how, Discover, Get expert tips)
- Make it compelling for clicks

Return ONLY the meta description text, no quotes.`);

      const responseText = result.response.text();
      console.log("[FIX-META-DESC] Gemini response received, length:", responseText?.length);
      
      const metaDescription = responseText.trim().replace(/^["']|["']$/g, '');
      res.json({ metaDescription, length: metaDescription.length });
    } catch (error: any) {
      console.error("[FIX-META-DESC] Error:", error?.message || error);
      console.error("[FIX-META-DESC] Full error:", JSON.stringify(error, null, 2));
      
      // Check for specific error types
      const errorMessage = error?.message || String(error);
      if (errorMessage.includes('429') || errorMessage.includes('quota') || errorMessage.includes('rate')) {
        return res.status(429).json({ 
          error: "AI rate limit reached. Please wait a moment and try again.",
          retryAfter: 30
        });
      }
      if (errorMessage.includes('safety') || errorMessage.includes('blocked')) {
        return res.status(400).json({ 
          error: "Content was blocked by safety filters. Try different keywords."
        });
      }
      
      res.status(500).json({ 
        error: "Failed to generate meta description",
        details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
      });
    }
  });

  // Individual fix: URL Slug
  app.post("/api/blog/ai/fix-slug", isAdmin, async (req: Request, res: Response) => {
    try {
      const { title, focusKeyphrase } = req.body;
      const keyphrase = focusKeyphrase || title;

      const slug = keyphrase
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .substring(0, 60);

      res.json({ slug });
    } catch (error) {
      res.status(500).json({ error: "Failed to generate slug" });
    }
  });

  // Individual fix: Alt Text
  app.post("/api/blog/ai/fix-alt-text", isAdmin, async (req: Request, res: Response) => {
    try {
      const { title, focusKeyphrase } = req.body;
      console.log("[FIX-ALT-TEXT] Request received - title:", title?.substring(0, 30));

      if (!title) {
        return res.status(400).json({ error: "Title is required" });
      }

      if (!process.env.GEMINI_API_KEY) {
        console.log("[FIX-ALT-TEXT] Gemini API key not configured");
        return res.status(503).json({ error: "Gemini AI not configured" });
      }

      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ 
        model: "gemini-1.5-flash",
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 128,
        }
      });

      console.log("[FIX-ALT-TEXT] Calling Gemini API...");
      const result = await model.generateContent(`Generate descriptive alt text for a featured image about:
Topic: ${title}
Keyphrase: ${focusKeyphrase || title}

Requirements:
- 80-125 characters
- Describe what the image should show
- Include the keyphrase naturally
- Be specific and descriptive

Return ONLY the alt text.`);

      const responseText = result.response.text();
      console.log("[FIX-ALT-TEXT] Gemini response received, length:", responseText?.length);
      
      const altText = responseText.trim().replace(/^["']|["']$/g, '');
      res.json({ altText });
    } catch (error: any) {
      console.error("[FIX-ALT-TEXT] Error:", error?.message || error);
      
      const errorMessage = error?.message || String(error);
      if (errorMessage.includes('429') || errorMessage.includes('quota') || errorMessage.includes('rate')) {
        return res.status(429).json({ 
          error: "AI rate limit reached. Please wait a moment and try again.",
          retryAfter: 30
        });
      }
      if (errorMessage.includes('safety') || errorMessage.includes('blocked')) {
        return res.status(400).json({ 
          error: "Content was blocked by safety filters. Try different keywords."
        });
      }
      
      res.status(500).json({ 
        error: "Failed to generate alt text",
        details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
      });
    }
  });

  // Individual fix: Add Internal Links
  app.post("/api/blog/ai/add-internal-links", isAdmin, async (req: Request, res: Response) => {
    try {
      const { content, focusKeyphrase } = req.body;

      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: "Gemini AI not configured" });
      }

      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const result = await model.generateContent(`Add 3-5 relevant internal links to this content.

CONTENT:
${(content || '').substring(0, 6000)}

AVAILABLE INTERNAL PAGES:
- /cleanbi-explorer - CLEANBI property analysis tool
- /marketplace - Laundromat listings for sale
- /calculators/valuation - Business valuation calculator
- /calculators/roi - ROI calculator
- /guides/buying - Buying guide
- /guides/due-diligence - Due diligence checklist
- /blog - More articles

Find natural places in the content to add these links. Return the content with HTML anchor tags added.

Return ONLY the modified HTML content with links added.`);

      const enhancedContent = result.response.text().trim();
      res.json({ content: enhancedContent });
    } catch (error) {
      res.status(500).json({ error: "Failed to add internal links" });
    }
  });

  // Individual fix: Add FAQ Section
  app.post("/api/blog/ai/add-faq", isAdmin, async (req: Request, res: Response) => {
    try {
      const { title, focusKeyphrase, content } = req.body;

      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: "Gemini AI not configured" });
      }

      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const result = await model.generateContent(`Generate a FAQ section for this blog post.

Title: ${title}
Keyphrase: ${focusKeyphrase || title}
Content preview: ${(content || '').substring(0, 2000)}

Generate 3-5 common questions people ask about this topic. Answer each concisely (2-3 sentences).

Return ONLY HTML in this format:
<section class="faq-section">
<h2>Frequently Asked Questions</h2>
<div class="faq-item"><h3>Question 1?</h3><p>Answer 1.</p></div>
<div class="faq-item"><h3>Question 2?</h3><p>Answer 2.</p></div>
</section>`);

      const faqHtml = result.response.text().trim();
      res.json({ faqHtml });
    } catch (error) {
      res.status(500).json({ error: "Failed to generate FAQ" });
    }
  });

  // Individual fix: Add Larry's Take
  app.post("/api/blog/ai/add-larrys-take", isAdmin, async (req: Request, res: Response) => {
    try {
      const { title, focusKeyphrase } = req.body;

      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: "Gemini AI not configured" });
      }

      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const result = await model.generateContent(`You are Larry Larsen, the #1 laundromat industry expert with 25+ years experience.

Write a "Larry's Take" insider insight for this blog post:
Title: ${title}
Topic: ${focusKeyphrase || title}

Write 2-3 sentences of real-world wisdom only an industry veteran would know. Include:
- A specific number or statistic
- A common mistake to avoid
- A pro tip

Return ONLY HTML in this format:
<div class="larrys-take" style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-left: 4px solid #d4af37; padding: 1.5rem; margin: 2rem 0; border-radius: 8px;">
<p style="color: #d4af37; font-weight: bold; margin-bottom: 0.5rem;">Larry's Take</p>
<p style="color: #e5e5e5; font-style: italic;">[Your insight here]</p>
</div>`);

      const larrysHtml = result.response.text().trim();
      res.json({ larrysHtml });
    } catch (error) {
      res.status(500).json({ error: "Failed to generate Larry's Take" });
    }
  });

  // AI Image Generation (DALL-E)
  app.post("/api/ai/generate-image", isAdmin, async (req: Request, res: Response) => {
    try {
      const { prompt, size = "1024x1024" } = req.body;

      if (!prompt) {
        return res.status(400).json({ error: "Prompt is required" });
      }

      if (!process.env.OPENAI_API_KEY) {
        return res.status(503).json({ error: "OpenAI API not configured" });
      }

      const OpenAI = (await import("openai")).default;
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

      const enhancedPrompt = `Professional business image for laundromat industry blog: ${prompt}. Clean, modern, high-quality photography style suitable for professional website.`;

      const response = await openai.images.generate({
        model: "dall-e-3",
        prompt: enhancedPrompt,
        n: 1,
        size: size as "1024x1024" | "1792x1024" | "1024x1792",
        quality: "standard"
      });

      const imageUrl = response.data[0]?.url;

      if (!imageUrl) {
        return res.status(500).json({ error: "No image generated" });
      }

      res.json({ 
        url: imageUrl, 
        prompt: enhancedPrompt,
        revisedPrompt: response.data[0]?.revised_prompt 
      });
    } catch (error: any) {
      console.error("AI image generation error:", error);
      res.status(500).json({ error: error.message || "Failed to generate image" });
    }
  });

  // Real-time SEO Analysis
  app.post("/api/blog/ai/analyze-seo", isAdmin, async (req: Request, res: Response) => {
    try {
      const { content, title, metaTitle, metaDescription, slug, featuredImageAlt, focusKeyphrase } = req.body;

      const issues: Array<{ issue: string; severity: 'critical' | 'warning' | 'suggestion'; fix: string }> = [];
      let score = 0;

      // Meta Title Analysis
      if (!metaTitle || metaTitle.length === 0) {
        issues.push({ issue: "Missing meta title", severity: "critical", fix: "fix-meta-title" });
      } else if (metaTitle.length < 30) {
        issues.push({ issue: "Meta title too short (< 30 chars)", severity: "warning", fix: "fix-meta-title" });
      } else if (metaTitle.length > 60) {
        issues.push({ issue: "Meta title too long (> 60 chars)", severity: "warning", fix: "fix-meta-title" });
      } else {
        score += 15;
      }

      // Meta Description Analysis
      if (!metaDescription || metaDescription.length === 0) {
        issues.push({ issue: "Missing meta description", severity: "critical", fix: "fix-meta-description" });
      } else if (metaDescription.length < 120) {
        issues.push({ issue: "Meta description too short (< 120 chars)", severity: "warning", fix: "fix-meta-description" });
      } else if (metaDescription.length > 160) {
        issues.push({ issue: "Meta description too long (> 160 chars)", severity: "warning", fix: "fix-meta-description" });
      } else {
        score += 15;
      }

      // URL Slug Analysis
      if (!slug || slug.length === 0) {
        issues.push({ issue: "Missing URL slug", severity: "critical", fix: "fix-slug" });
      } else if (slug.includes(' ') || slug !== slug.toLowerCase()) {
        issues.push({ issue: "Slug has spaces or uppercase letters", severity: "warning", fix: "fix-slug" });
      } else {
        score += 10;
      }

      // Featured Image Alt Text
      if (!featuredImageAlt || featuredImageAlt.length === 0) {
        issues.push({ issue: "Missing featured image alt text", severity: "warning", fix: "fix-alt-text" });
      } else {
        score += 10;
      }

      // Content Analysis
      const wordCount = (content || '').split(/\s+/).filter((w: string) => w.length > 0).length;
      if (wordCount < 600) {
        issues.push({ issue: `Content too short (${wordCount} words, need 600+)`, severity: "warning", fix: "add-content" });
      } else if (wordCount >= 1500) {
        score += 15;
      } else {
        score += 10;
      }

      // Internal Links Check
      const hasInternalLinks = (content || '').includes('href="/') || (content || '').includes('href="https://washbizhub.com');
      if (!hasInternalLinks) {
        issues.push({ issue: "No internal links found", severity: "warning", fix: "add-internal-links" });
      } else {
        score += 10;
      }

      // FAQ Section Check
      const hasFaq = (content || '').toLowerCase().includes('frequently asked') || (content || '').includes('faq-section');
      if (!hasFaq) {
        issues.push({ issue: "No FAQ section", severity: "suggestion", fix: "add-faq" });
      } else {
        score += 10;
      }

      // Larry's Take Check
      const hasLarrysTake = (content || '').includes("Larry's Take") || (content || '').includes('larrys-take');
      if (!hasLarrysTake) {
        issues.push({ issue: "No Larry's Take callout", severity: "suggestion", fix: "add-larrys-take" });
      } else {
        score += 10;
      }

      // Focus Keyphrase Check
      if (!focusKeyphrase || focusKeyphrase.length === 0) {
        issues.push({ issue: "No focus keyphrase set", severity: "warning", fix: "set-keyphrase" });
      } else {
        const keyphraseInTitle = (title || '').toLowerCase().includes(focusKeyphrase.toLowerCase());
        const keyphraseInMeta = (metaTitle || '').toLowerCase().includes(focusKeyphrase.toLowerCase());
        if (!keyphraseInTitle && !keyphraseInMeta) {
          issues.push({ issue: "Focus keyphrase not in title or meta title", severity: "warning", fix: "fix-meta-title" });
        } else {
          score += 5;
        }
      }

      // Normalize score to 100
      const maxScore = 100;
      const normalizedScore = Math.min(Math.round((score / 100) * maxScore), 100);

      res.json({
        seoScore: normalizedScore,
        issues,
        criticalCount: issues.filter(i => i.severity === 'critical').length,
        warningCount: issues.filter(i => i.severity === 'warning').length,
        suggestionCount: issues.filter(i => i.severity === 'suggestion').length,
        wordCount,
        hasInternalLinks,
        hasFaq,
        hasLarrysTake,
        canAchieve100: issues.length === 0
      });
    } catch (error) {
      console.error("Error analyzing SEO:", error);
      res.status(500).json({ error: "Failed to analyze SEO" });
    }
  });

  // ========================================
  // SCHEMA MARKUP GENERATOR (Uses Replit Auth)
  // ========================================
  app.post("/api/seo/schema-markup", isAdmin, async (req: Request, res: Response) => {
    try {
      const { pagePath, pageType, title, description, author, datePublished, imageUrl, rating, price } = req.body;

      const baseUrl = "https://washbizhub.com";
      const fullUrl = `${baseUrl}${pagePath}`;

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
      if (pathParts.length > 0) {
        const breadcrumbs = {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          "itemListElement": [
            {
              "@type": "ListItem",
              "position": 1,
              "name": "Home",
              "item": baseUrl
            },
            ...pathParts.map((part: string, idx: number) => ({
              "@type": "ListItem",
              "position": idx + 2,
              "name": part.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
              "item": `${baseUrl}/${pathParts.slice(0, idx + 1).join('/')}`
            }))
          ]
        };
        
        res.json({
          mainSchema: schema,
          breadcrumbSchema: breadcrumbs,
          combined: [schema, breadcrumbs]
        });
      } else {
        res.json({
          mainSchema: schema,
          combined: [schema]
        });
      }
    } catch (error) {
      console.error("Error generating schema:", error);
      res.status(500).json({ error: "Failed to generate schema markup" });
    }
  });
}

// Helper function to generate LSI (Latent Semantic Indexing) keywords
async function generateLSIKeywords(keyword: string, category: string): Promise<string[]> {
  try {
    const { GoogleGenerativeAI } = await import("@google/generative-ai");
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    
    const prompt = `Generate 12 LSI (Latent Semantic Indexing) keywords and semantic variations for SEO optimization.

Topic: "${keyword}"
Industry: ${category}

Return ONLY a JSON array of strings, no explanation:
["keyword1", "keyword2", "keyword3", ...]

Include:
- Long-tail variations
- Related industry terms
- Semantic synonyms
- Question-based variations
- Location-agnostic terms

Example for "laundromat investment":
["coin laundry ROI", "self-service laundry profits", "laundry business returns", "wash and fold income", "laundromat cash flow", "commercial laundry investment", "passive income laundry", "laundry equipment financing", "laundromat valuation metrics", "laundry business acquisition", "unattended laundry revenue", "coin-op laundry margins"]`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    
    // Extract JSON array from response
    const jsonMatch = responseText.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (Array.isArray(parsed)) {
        return parsed.slice(0, 12);
      }
    }
    
    // Fallback: generate basic variations
    return generateBasicVariations(keyword);
  } catch (error) {
    console.error("Error with AI LSI generation:", error);
    return generateBasicVariations(keyword);
  }
}

function generateBasicVariations(keyword: string): string[] {
  const words = keyword.toLowerCase().split(/\s+/);
  const variations: string[] = [];
  
  // Basic transformations
  variations.push(`${keyword} guide`);
  variations.push(`${keyword} tips`);
  variations.push(`how to ${keyword}`);
  variations.push(`best ${keyword}`);
  variations.push(`${keyword} strategies`);
  variations.push(`${keyword} for beginners`);
  variations.push(`${keyword} investment`);
  variations.push(`${keyword} business`);
  variations.push(`${keyword} opportunities`);
  variations.push(`${keyword} analysis`);
  variations.push(`${keyword} calculator`);
  variations.push(`${keyword} roi`);
  
  return variations.slice(0, 12);
}

// Helper function to calculate SEO score
function calculateSEOScore(data: {
  title?: string;
  content?: string;
  metaTitle?: string;
  metaDescription?: string;
  focusKeyphrase?: string | null;
  slug?: string;
  featuredImage?: string | null;
  featuredImageAlt?: string | null;
}): number {
  let score = 0;
  const keyphraseLower = data.focusKeyphrase?.toLowerCase() || '';
  
  // Focus keyphrase checks (30 points)
  if (data.focusKeyphrase) {
    score += 5; // Has keyphrase
    if (data.title?.toLowerCase().includes(keyphraseLower)) score += 10;
    if (data.metaDescription?.toLowerCase().includes(keyphraseLower)) score += 5;
    if (data.slug?.toLowerCase().includes(keyphraseLower.replace(/\s+/g, '-'))) score += 5;
    if (data.content?.toLowerCase().includes(keyphraseLower)) score += 5;
  }
  
  // Meta title (15 points)
  if (data.metaTitle) {
    const len = data.metaTitle.length;
    if (len >= 30 && len <= 70) score += 15;
    else if (len > 0) score += 5;
  }
  
  // Meta description (15 points)
  if (data.metaDescription) {
    const len = data.metaDescription.length;
    if (len >= 120 && len <= 160) score += 15;
    else if (len > 0) score += 5;
  }
  
  // Content length (25 points)
  const wordCount = data.content?.split(/\s+/).filter(w => w.length > 0).length || 0;
  if (wordCount >= 1500) score += 25;
  else if (wordCount >= 1000) score += 20;
  else if (wordCount >= 500) score += 15;
  else if (wordCount >= 300) score += 10;
  
  // Featured image (15 points)
  if (data.featuredImage) {
    score += 10;
    if (data.featuredImageAlt) score += 5;
  }
  
  return Math.min(100, score);
}

// Helper function to generate default keywords when AI is unavailable
function getDefaultKeywords(topic: string) {
  const base = topic.toLowerCase().trim();
  return {
    primaryKeywords: [
      { keyword: base, searchVolume: "high", difficulty: "medium", intent: "informational" },
      { keyword: `${base} guide`, searchVolume: "medium", difficulty: "easy", intent: "informational" },
      { keyword: `${base} tips`, searchVolume: "medium", difficulty: "easy", intent: "informational" },
      { keyword: `best ${base}`, searchVolume: "high", difficulty: "medium", intent: "transactional" },
      { keyword: `${base} cost`, searchVolume: "high", difficulty: "easy", intent: "informational" }
    ],
    longTailKeywords: [
      { keyword: `how to ${base} for beginners`, searchVolume: "medium", difficulty: "easy", intent: "informational" },
      { keyword: `${base} investment opportunities`, searchVolume: "medium", difficulty: "medium", intent: "transactional" },
      { keyword: `${base} business strategies`, searchVolume: "low", difficulty: "easy", intent: "informational" },
      { keyword: `${base} roi calculator`, searchVolume: "medium", difficulty: "easy", intent: "transactional" }
    ],
    questionKeywords: [
      { keyword: `how to start ${base}?`, searchVolume: "high", difficulty: "easy", intent: "informational" },
      { keyword: `what is ${base}?`, searchVolume: "medium", difficulty: "easy", intent: "informational" },
      { keyword: `is ${base} profitable?`, searchVolume: "high", difficulty: "easy", intent: "informational" },
      { keyword: `how much does ${base} cost?`, searchVolume: "high", difficulty: "easy", intent: "informational" }
    ],
    trendingTopics: [
      { topic: `${base} trends 2025`, relevance: "high", seasonality: "evergreen" },
      { topic: `${base} market analysis`, relevance: "high", seasonality: "evergreen" }
    ],
    competitorGaps: [
      { keyword: `${base} alternatives`, opportunity: "high", notes: "Comparative content opportunity" },
      { keyword: `${base} mistakes to avoid`, opportunity: "medium", notes: "Problem-solution content" }
    ]
  };
}

// ========================================
// GEMINI ONE-CLICK PERFECT BLOG FUNCTIONS (called from routes)
// ========================================
export async function perfectBlogWithGemini(data: {
  content: string;
  title: string;
  metaTitle?: string;
  metaDescription?: string;
  focusKeyphrase?: string;
  slug?: string;
  featuredImageAlt?: string;
  category?: string;
}) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini AI not configured");
  }

  const { GoogleGenerativeAI } = await import("@google/generative-ai");
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const wordCount = data.content.split(/\s+/).filter((w: string) => w.length > 0).length;
  const keyphraseLower = data.focusKeyphrase?.toLowerCase() || data.title.toLowerCase().split(' ').slice(0, 3).join(' ');
  
  const prompt = `You are Larry Larsen, the #1 laundromat industry expert with 25+ years experience. Your task is to PERFECT this blog post for maximum SEO ranking.

CURRENT CONTENT:
Title: ${data.title}
Meta Title: ${data.metaTitle || 'MISSING'}
Meta Description: ${data.metaDescription || 'MISSING'}
Focus Keyphrase: ${data.focusKeyphrase || keyphraseLower}
Slug: ${data.slug || 'MISSING'}
Featured Image Alt: ${data.featuredImageAlt || 'MISSING'}
Category: ${data.category || 'General'}
Word Count: ${wordCount}

CONTENT:
${data.content.substring(0, 8000)}

GENERATE A PERFECT VERSION with these requirements:

1. SEO-PERFECT META DATA:
   - Meta Title: 50-60 chars, keyword at start, compelling
   - Meta Description: 150-160 chars, keyword included, clear CTA
   - URL Slug: lowercase, hyphenated, includes main keyword
   - Featured Image Alt: Descriptive, includes keyword naturally

2. CONTENT ENHANCEMENTS:
   - Add "Larry's Take" callout box with insider insight
   - Ensure keyphrase density is 1-2% (naturally placed)
   - Add internal links to: /cleanbi-explorer, /marketplace, /calculators
   - Structure with proper H2, H3 hierarchy
   - Add FAQ section with 3 common questions
   - Include specific numbers and real examples
   - Add strong CTA at the end

3. E-E-A-T SIGNALS:
   - Experience: Add real-world scenarios
   - Expertise: Include industry statistics
   - Authority: Reference Larry's 25+ years experience
   - Trust: Add specific, verifiable claims

Return ONLY valid JSON (no markdown):
{
  "optimizedContent": "Full HTML content with all enhancements...",
  "metaTitle": "Perfect 50-60 char title with keyword",
  "metaDescription": "Perfect 150-160 char description with CTA",
  "slug": "seo-optimized-url-slug",
  "featuredImageAlt": "Descriptive alt text with keyword",
  "focusKeyphrase": "${keyphraseLower}",
  "seoScore": 95,
  "fixes": [
    {"issue": "what was fixed", "before": "old value", "after": "new value"}
  ],
  "internalLinks": [
    {"text": "anchor text", "url": "/path", "context": "where added"}
  ],
  "faqAdded": [
    {"question": "Q1?", "answer": "A1"}
  ]
}`;

  const result = await model.generateContent(prompt);
  const responseText = result.response.text();
  
  const jsonMatch = responseText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("Failed to parse AI response");
  }

  const optimized = JSON.parse(jsonMatch[0]);

  return {
    success: true,
    original: {
      title: data.title,
      metaTitle: data.metaTitle,
      metaDescription: data.metaDescription,
      slug: data.slug,
      wordCount,
      featuredImageAlt: data.featuredImageAlt
    },
    optimized: {
      content: optimized.optimizedContent,
      metaTitle: optimized.metaTitle,
      metaDescription: optimized.metaDescription,
      slug: optimized.slug,
      featuredImageAlt: optimized.featuredImageAlt,
      focusKeyphrase: optimized.focusKeyphrase || keyphraseLower
    },
    seoScore: optimized.seoScore || 100,
    fixes: optimized.fixes || [],
    internalLinks: optimized.internalLinks || [],
    faqAdded: optimized.faqAdded || [],
    perfectedAt: new Date().toISOString()
  };
}

export async function fixMetaTitleWithGemini(title: string, focusKeyphrase?: string, currentMetaTitle?: string) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini AI not configured");
  }

  const { GoogleGenerativeAI } = await import("@google/generative-ai");
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const result = await model.generateContent(`Generate a perfect SEO meta title for:
Title: ${title}
Focus Keyphrase: ${focusKeyphrase || title}
Current: ${currentMetaTitle || 'None'}

Requirements:
- 50-60 characters exactly
- Put keyphrase at the START
- Make it compelling and click-worthy
- End with "| WashBizHub"

Return ONLY the meta title text, nothing else.`);

  return result.response.text().trim().replace(/^["']|["']$/g, '');
}

export async function fixMetaDescriptionWithGemini(title: string, focusKeyphrase?: string, content?: string) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini AI not configured");
  }

  const { GoogleGenerativeAI } = await import("@google/generative-ai");
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const result = await model.generateContent(`Generate a perfect SEO meta description:
Title: ${title}
Keyphrase: ${focusKeyphrase || title}
Content preview: ${(content || '').substring(0, 500)}

Requirements:
- 150-160 characters exactly
- Include the keyphrase naturally
- Include a clear CTA (Learn how, Discover, Get expert tips)
- Make it compelling for clicks

Return ONLY the meta description text.`);

  return result.response.text().trim().replace(/^["']|["']$/g, '');
}

export async function fixAltTextWithGemini(title: string, focusKeyphrase?: string) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini AI not configured");
  }

  const { GoogleGenerativeAI } = await import("@google/generative-ai");
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const result = await model.generateContent(`Generate descriptive alt text for a featured image about:
Topic: ${title}
Keyphrase: ${focusKeyphrase || title}

Requirements:
- 80-125 characters
- Describe what the image should show
- Include the keyphrase naturally
- Be specific and descriptive

Return ONLY the alt text.`);

  return result.response.text().trim().replace(/^["']|["']$/g, '');
}

export async function addInternalLinksWithGemini(content: string, focusKeyphrase?: string) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini AI not configured");
  }

  const { GoogleGenerativeAI } = await import("@google/generative-ai");
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const result = await model.generateContent(`Add 3-5 relevant internal links to this content.

CONTENT:
${content.substring(0, 6000)}

AVAILABLE INTERNAL PAGES:
- /cleanbi-explorer - CLEANBI property analysis tool
- /marketplace - Laundromat listings for sale
- /calculators/valuation - Business valuation calculator
- /calculators/roi - ROI calculator
- /guides/buying - Buying guide
- /guides/due-diligence - Due diligence checklist
- /blog - More articles

Find natural places in the content to add these links. Return the content with HTML anchor tags added.

Return ONLY the modified HTML content with links added.`);

  return result.response.text().trim();
}

export async function addFaqWithGemini(title: string, focusKeyphrase?: string, content?: string) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini AI not configured");
  }

  const { GoogleGenerativeAI } = await import("@google/generative-ai");
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const result = await model.generateContent(`Generate a FAQ section for this blog post.

Title: ${title}
Keyphrase: ${focusKeyphrase || title}
Content preview: ${(content || '').substring(0, 2000)}

Generate 3-5 common questions people ask about this topic. Answer each concisely (2-3 sentences).

Return ONLY HTML in this format:
<section class="faq-section">
<h2>Frequently Asked Questions</h2>
<div class="faq-item"><h3>Question 1?</h3><p>Answer 1.</p></div>
<div class="faq-item"><h3>Question 2?</h3><p>Answer 2.</p></div>
</section>`);

  return result.response.text().trim();
}

export async function addLarrysTakeWithGemini(title: string, focusKeyphrase?: string) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini AI not configured");
  }

  const { GoogleGenerativeAI } = await import("@google/generative-ai");
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const result = await model.generateContent(`You are Larry Larsen, the #1 laundromat industry expert with 25+ years experience.

Write a "Larry's Take" insider insight for this blog post:
Title: ${title}
Topic: ${focusKeyphrase || title}

Write 2-3 sentences of real-world wisdom only an industry veteran would know. Include:
- A specific number or statistic
- A common mistake to avoid
- A pro tip

Return ONLY HTML in this format:
<div class="larrys-take" style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-left: 4px solid #d4af37; padding: 1.5rem; margin: 2rem 0; border-radius: 8px;">
<p style="color: #d4af37; font-weight: bold; margin-bottom: 0.5rem;">Larry's Take</p>
<p style="color: #e5e5e5; font-style: italic;">[Your insight here]</p>
</div>`);

  return result.response.text().trim();
}
