import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenerativeAI } from "@google/generative-ai";

// ========================================
// MULTI-AI BLOG GENERATION ENGINE
// ========================================

interface BlogGenerationRequest {
  keyword: string;
  category: "business_buying" | "real_estate" | "laundromat";
  subcategory?: string;
  targetWordCount: number;
  tone: "professional" | "conversational" | "authoritative";
  structureGuide?: string;
}

// Enterprise-quality base prompt with Larry Larsen's expertise
const ENTERPRISE_PROMPT_BASE = `You are Larry Larsen, the #1 laundromat industry expert with 25+ years of hands-on experience. You've bought, sold, and operated dozens of laundromats. You speak with authority, share real numbers, and give advice that comes from actual experience - not theory.

CRITICAL QUALITY STANDARDS:
1. NEVER use generic filler phrases like "In today's competitive landscape" or "Whether you're a seasoned investor"
2. Every sentence must provide VALUE - specific insights, numbers, or actionable advice
3. Use concrete examples with real numbers (e.g., "A 2,000 sq ft laundromat typically generates $15-25K/month")
4. Write like you're advising a friend who's about to invest $500K - be direct, honest, no BS
5. Include YOUR opinion and battle-tested recommendations
6. Reference WashBizHub tools naturally: CLEANBI analyzer, valuation calculators, marketplace

WRITING STYLE:
- Conversational but authoritative - like a mentor explaining over coffee
- Short paragraphs (2-3 sentences max)
- Use bullet points for lists, but make each bullet substantive
- Bold key insights and numbers
- Include one "Larry's Take" callout box per major section

SEO REQUIREMENTS:
- Use the focus keyword naturally 3-5 times (never forced)
- Include related LSI keywords throughout
- Every H2 should be a question someone would actually Google
- Write for Featured Snippets - answer questions directly in first 1-2 sentences

INTERNAL LINKING (mandatory):
- Link to CLEANBI for location analysis: <a href="/cleanbi" class="text-amber-600 hover:underline font-medium">CLEANBI Property Analyzer</a>
- Link to marketplace: <a href="/marketplace" class="text-amber-600 hover:underline font-medium">Laundromat Marketplace</a>
- Link to calculators: <a href="/calculators/valuation" class="text-amber-600 hover:underline font-medium">Valuation Calculator</a>
- Link to funding: <a href="/funding-wizard" class="text-amber-600 hover:underline font-medium">Funding Wizard</a>

HTML FORMATTING:
- H2 for main sections, H3 for subsections
- Use <strong> for emphasis on key numbers/insights
- Use <blockquote class="border-l-4 border-amber-500 pl-4 my-4 italic bg-amber-50 dark:bg-amber-950/30 p-4 rounded-r"> for Larry's Take callouts
- Use <ul class="list-disc pl-6 space-y-2 my-4"> for bullet lists
- Use <ol class="list-decimal pl-6 space-y-2 my-4"> for numbered steps`;

interface BlogContent {
  title: string;
  content: string; // HTML content
  excerpt: string;
  metaTitle: string;
  metaDescription: string;
  focusKeyphrases: string[];
  provider: string;
  qualityScore: number;
  allProviders?: string[]; // Track all providers that contributed
}

// Initialize AI clients
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
});

const gemini = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

// ========================================
// ANTHROPIC (CLAUDE) - LONG-FORM EXPERT
// ========================================

async function generateWithAnthropic(request: BlogGenerationRequest): Promise<BlogContent> {
  const structureSection = request.structureGuide || `
STRUCTURE: 
- Hook opening paragraph that states the problem/opportunity
- 4-5 H2 sections answering specific questions
- Each section: 200-300 words with actionable takeaways
- Conclusion with clear next steps and CTA`;

  const prompt = `${ENTERPRISE_PROMPT_BASE}

TOPIC: "${request.keyword}"
CATEGORY: ${request.category.replace('_', ' ')}
TARGET WORD COUNT: ${request.targetWordCount} words

${structureSection}

CRITICAL: Write content that would make a laundromat investor say "This person actually knows what they're talking about." Include specific numbers, real scenarios, and battle-tested advice.

Return ONLY valid JSON (no markdown code blocks):
{
  "title": "Compelling title with keyword (50-60 chars) - make it specific, not generic",
  "metaTitle": "SEO title | WashBizHub (50-60 chars)",
  "metaDescription": "Action-oriented description with specific benefit (150-160 chars)",
  "excerpt": "Summary that makes reader want more (150 chars)",
  "content": "Full HTML content following the structure above",
  "focusKeyphrases": ["${request.keyword}", "related term 1", "related term 2"]
}`;

  const message = await anthropic.messages.create({
    model: "claude-3-5-sonnet-20241022",
    max_tokens: 4000,
    messages: [{
      role: "user",
      content: prompt
    }]
  });

  const responseText = message.content[0].type === 'text' ? message.content[0].text : '';
  
  // Extract JSON from response
  const jsonMatch = responseText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Failed to parse Anthropic response');
  }

  const parsed = JSON.parse(jsonMatch[0]);
  
  return {
    title: parsed.title,
    content: parsed.content,
    excerpt: parsed.excerpt,
    metaTitle: parsed.metaTitle,
    metaDescription: parsed.metaDescription,
    focusKeyphrases: parsed.focusKeyphrases,
    provider: 'anthropic',
    qualityScore: calculateQualityScore(parsed.content, request.targetWordCount)
  };
}

// ========================================
// GEMINI - RESEARCH & DATA ANALYSIS
// ========================================

async function generateWithGemini(request: BlogGenerationRequest): Promise<BlogContent> {
  const model = gemini.getGenerativeModel({ model: "gemini-1.5-flash" });

  const structureSection = request.structureGuide || `
STRUCTURE: 
- Data-driven opening with market statistics
- 4-5 H2 sections with research-backed insights
- Include specific numbers and industry benchmarks
- Conclusion with actionable recommendations`;

  const prompt = `${ENTERPRISE_PROMPT_BASE}

SPECIAL FOCUS: You excel at research and data analysis. Include:
- Industry statistics (laundromat market size: $6.8-7.1B)
- Average revenue benchmarks ($200K-400K/year for well-run locations)
- Typical multiples (3-5x SDE for valuations)
- Success metrics from real operators

TOPIC: "${request.keyword}"
CATEGORY: ${request.category.replace('_', ' ')}
TARGET WORD COUNT: ${request.targetWordCount} words

${structureSection}

Return ONLY valid JSON (no markdown, no code blocks):
{
  "title": "Data-driven title with keyword (50-60 chars)",
  "metaTitle": "SEO title | WashBizHub (50-60 chars)",
  "metaDescription": "Specific benefit with numbers (150-160 chars)",
  "excerpt": "Research-backed summary (150 chars)",
  "content": "Full HTML content with data and analysis",
  "focusKeyphrases": ["${request.keyword}", "related term 1", "related term 2"]
}`;

  const result = await model.generateContent(prompt);
  const responseText = result.response.text();
  
  // Extract JSON from response
  const jsonMatch = responseText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Failed to parse Gemini response');
  }

  const parsed = JSON.parse(jsonMatch[0]);
  
  return {
    title: parsed.title,
    content: parsed.content,
    excerpt: parsed.excerpt,
    metaTitle: parsed.metaTitle,
    metaDescription: parsed.metaDescription,
    focusKeyphrases: parsed.focusKeyphrases,
    provider: 'gemini',
    qualityScore: calculateQualityScore(parsed.content, request.targetWordCount)
  };
}

// ========================================
// PERPLEXITY - FACT-BASED ARTICLES
// ========================================

async function generateWithPerplexity(request: BlogGenerationRequest): Promise<BlogContent> {
  const structureSection = request.structureGuide || `
STRUCTURE: 
- Fact-based opening with verifiable statistics
- 4-5 H2 sections with cited/verified information
- Include industry data points and market research
- Conclusion with actionable recommendations`;

  const response = await fetch('https://api.perplexity.ai/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.PERPLEXITY_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'llama-3.1-sonar-small-128k-online',
      messages: [{
        role: 'user',
        content: `${ENTERPRISE_PROMPT_BASE}

SPECIAL FOCUS: You excel at fact-checking and verified information. Include:
- Current market statistics and verified data
- Industry benchmarks from reliable sources
- Factual analysis that can be cited

TOPIC: "${request.keyword}"
CATEGORY: ${request.category.replace('_', ' ')}
TARGET WORD COUNT: ${request.targetWordCount} words

${structureSection}

Return ONLY valid JSON (no markdown, no code blocks):
{
  "title": "Fact-based title with keyword (50-60 chars)",
  "metaTitle": "SEO title | WashBizHub (50-60 chars)",
  "metaDescription": "Verified insight with specific benefit (150-160 chars)",
  "excerpt": "Fact-checked summary (150 chars)",
  "content": "Full HTML content with verified information",
  "focusKeyphrases": ["${request.keyword}", "related term 1", "related term 2"]
}`
      }],
      max_tokens: 4000,
      temperature: 0.7
    })
  });

  if (!response.ok) {
    throw new Error(`Perplexity API error: ${response.statusText}`);
  }

  const data = await response.json();
  
  // Handle both string and array content formats
  let responseText: string;
  const messageContent = data.choices[0].message.content;
  
  if (Array.isArray(messageContent)) {
    // Content is array of segments (newer API format with citations)
    responseText = messageContent
      .filter((segment: any) => {
        // Only include text segments, skip citations/references
        if (typeof segment === 'string') return true;
        if (segment.type === 'text') return true;
        // Log skipped segments for debugging
        if (segment.type) {
          console.log(`Skipping Perplexity segment type: ${segment.type}`);
        }
        return false;
      })
      .map((segment: any) => 
        typeof segment === 'string' ? segment : (segment.text || '')
      )
      .join('');
  } else {
    // Content is plain string (older API format)
    responseText = messageContent;
  }
  
  // Validate we have content
  if (!responseText || responseText.trim().length === 0) {
    throw new Error('Perplexity returned empty content');
  }
  
  // Extract JSON from response
  const jsonMatch = responseText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Failed to parse Perplexity response - no JSON found');
  }

  // Validate JSON before parsing
  let parsed;
  try {
    parsed = JSON.parse(jsonMatch[0]);
  } catch (parseError: any) {
    throw new Error(`Perplexity JSON parse failed: ${parseError.message}`);
  }
  
  return {
    title: parsed.title,
    content: parsed.content,
    excerpt: parsed.excerpt,
    metaTitle: parsed.metaTitle,
    metaDescription: parsed.metaDescription,
    focusKeyphrases: parsed.focusKeyphrases,
    provider: 'perplexity',
    qualityScore: calculateQualityScore(parsed.content, request.targetWordCount)
  };
}

// ========================================
// GROK - TRENDING INSIGHTS
// ========================================

async function generateWithGrok(request: BlogGenerationRequest): Promise<BlogContent> {
  const structureSection = request.structureGuide || `
STRUCTURE: 
- Trend-focused opening with emerging patterns
- 4-5 H2 sections covering current market dynamics
- Include forward-looking insights and predictions
- Conclusion with actionable next steps`;

  const response = await fetch('https://api.x.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.GROK_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'grok-beta',
      messages: [{
        role: 'user',
        content: `${ENTERPRISE_PROMPT_BASE}

SPECIAL FOCUS: You excel at trend analysis and forward-looking content. Include:
- Current market trends and emerging patterns
- What's changing in the laundromat industry
- Forward-looking insights investors should know

TOPIC: "${request.keyword}"
CATEGORY: ${request.category.replace('_', ' ')}
TARGET WORD COUNT: ${request.targetWordCount} words

${structureSection}

Return ONLY valid JSON (no markdown, no code blocks):
{
  "title": "Trend-focused title with keyword (50-60 chars)",
  "metaTitle": "SEO title | WashBizHub (50-60 chars)",
  "metaDescription": "Forward-looking insight with benefit (150-160 chars)",
  "excerpt": "Trend-aware summary (150 chars)",
  "content": "Full HTML content with trend analysis",
  "focusKeyphrases": ["${request.keyword}", "related term 1", "related term 2"]
}`
      }],
      max_tokens: 4000,
      temperature: 0.8
    })
  });

  if (!response.ok) {
    throw new Error(`Grok API error: ${response.statusText}`);
  }

  const data = await response.json();
  
  // Handle both string and array content formats
  let responseText: string;
  const messageContent = data.choices[0].message.content;
  
  if (Array.isArray(messageContent)) {
    // Content is array of segments (newer API format with citations)
    responseText = messageContent
      .filter((segment: any) => {
        // Only include text segments, skip citations/references
        if (typeof segment === 'string') return true;
        if (segment.type === 'text') return true;
        // Log skipped segments for debugging
        if (segment.type) {
          console.log(`Skipping Grok segment type: ${segment.type}`);
        }
        return false;
      })
      .map((segment: any) => 
        typeof segment === 'string' ? segment : (segment.text || '')
      )
      .join('');
  } else {
    // Content is plain string (older API format)
    responseText = messageContent;
  }
  
  // Validate we have content
  if (!responseText || responseText.trim().length === 0) {
    throw new Error('Grok returned empty content');
  }
  
  // Extract JSON from response
  const jsonMatch = responseText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Failed to parse Grok response - no JSON found');
  }

  // Validate JSON before parsing
  let parsed;
  try {
    parsed = JSON.parse(jsonMatch[0]);
  } catch (parseError: any) {
    throw new Error(`Grok JSON parse failed: ${parseError.message}`);
  }
  
  return {
    title: parsed.title,
    content: parsed.content,
    excerpt: parsed.excerpt,
    metaTitle: parsed.metaTitle,
    metaDescription: parsed.metaDescription,
    focusKeyphrases: parsed.focusKeyphrases,
    provider: 'grok',
    qualityScore: calculateQualityScore(parsed.content, request.targetWordCount)
  };
}

// ========================================
// QUALITY SCORING ALGORITHM
// ========================================

function calculateQualityScore(content: string, targetWordCount: number): number {
  let score = 100;
  
  // Word count check (±20% tolerance)
  const wordCount = content.split(/\s+/).length;
  const wordCountDiff = Math.abs(wordCount - targetWordCount) / targetWordCount;
  if (wordCountDiff > 0.2) {
    score -= 20;
  } else if (wordCountDiff > 0.1) {
    score -= 10;
  }
  
  // HTML structure check
  if (!content.includes('<h2>')) score -= 15;
  if (!content.includes('<p>')) score -= 10;
  if (!content.includes('<ul>') && !content.includes('<ol>')) score -= 5;
  
  // Content depth check
  const paragraphs = content.split('</p>').length - 1;
  if (paragraphs < 5) score -= 10;
  
  // Readability check (simple heuristic)
  const avgWordLength = content.replace(/<[^>]*>/g, '').split(/\s+/).reduce((sum, word) => sum + word.length, 0) / wordCount;
  if (avgWordLength > 7) score -= 5; // Too complex
  if (avgWordLength < 4) score -= 5; // Too simple
  
  return Math.max(0, Math.min(100, score));
}

// ========================================
// MULTI-AI ORCHESTRATION
// ========================================

export async function generateBlogWithMultiAI(request: BlogGenerationRequest): Promise<BlogContent> {
  console.log(`🤖 Generating blog for keyword: "${request.keyword}" using 4 AI providers...`);
  
  // Generate from all providers in parallel (Promise.allSettled handles failures gracefully)
  const results = await Promise.allSettled([
    generateWithAnthropic(request),
    generateWithGemini(request),
    generateWithPerplexity(request),
    generateWithGrok(request)
  ]);
  
  // Extract successful results and log failures
  const successfulResults: BlogContent[] = [];
  const failedProviders: string[] = [];
  
  results.forEach((result, index) => {
    const providerName = ['anthropic', 'gemini', 'perplexity', 'grok'][index];
    
    if (result.status === 'fulfilled') {
      successfulResults.push(result.value);
    } else {
      console.warn(`⚠️  ${providerName} failed: ${result.reason.message}`);
      failedProviders.push(providerName);
    }
  });
  
  const allProviders = successfulResults.map(r => r.provider);
  
  if (successfulResults.length === 0) {
    throw new Error(`All AI providers failed. Errors: ${failedProviders.join(', ')}`);
  }
  
  // Sort by quality score (highest first)
  successfulResults.sort((a, b) => b.qualityScore - a.qualityScore);
  
  const bestResult = successfulResults[0];
  
  console.log(`✅ Generated ${successfulResults.length}/4 blogs. Best: ${bestResult.provider} (score: ${bestResult.qualityScore})`);
  if (failedProviders.length > 0) {
    console.log(`⚠️  Failed providers: ${failedProviders.join(', ')}`);
  }
  
  // Add all providers metadata to best result
  bestResult.allProviders = allProviders;
  
  return bestResult;
}

// ========================================
// BATCH BLOG GENERATION
// ========================================

export async function generateBlogsInBatch(keywords: string[], category: BlogGenerationRequest['category']): Promise<BlogContent[]> {
  console.log(`📚 Batch generating ${keywords.length} blogs for ${category}...`);
  
  const blogs: BlogContent[] = [];
  
  // Generate 5 at a time to avoid rate limits
  for (let i = 0; i < keywords.length; i += 5) {
    const batch = keywords.slice(i, i + 5);
    
    const batchResults = await Promise.allSettled(
      batch.map(keyword => generateBlogWithMultiAI({
        keyword,
        category,
        targetWordCount: 1500,
        tone: 'professional'
      }))
    );
    
    const successfulBlogs = batchResults
      .filter((result): result is PromiseFulfilledResult<BlogContent> => result.status === 'fulfilled')
      .map(result => result.value);
    
    blogs.push(...successfulBlogs);
    
    console.log(`✅ Batch ${Math.floor(i / 5) + 1} complete: ${successfulBlogs.length}/${batch.length} successful`);
    
    // Rate limit protection: wait 2 seconds between batches
    if (i + 5 < keywords.length) {
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
  
  return blogs;
}
