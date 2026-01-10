import { useState, useRef, useCallback } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  LayoutDashboard,
  Plus,
  Edit,
  FileText,
  Users,
  Store,
  Settings,
  LogOut,
  ChevronDown,
  Megaphone,
  BarChart3,
  BookOpen,
  MessageSquare,
  Ticket,
  Search,
  Mail,
  Package,
  MapPin,
  Home,
  User,
  Menu,
  X,
  Sparkles,
  Wand2,
  Loader2,
  Globe,
  AlertCircle,
  CheckCircle2,
  CheckCircle,
  AlertTriangle,
  Image,
  Upload,
  Twitter,
  Share2,
  Target,
  Zap,
  RefreshCw,
  Eye,
  ToggleLeft,
  ToggleRight,
  TrendingUp,
  Link2,
  Award,
  Pencil,
  FileCheck,
  ExternalLink,
  Copy,
  Printer
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";

interface EditContext {
  type: string;
  label: string;
  editUrl: string;
}

function getEditContext(pathname: string): EditContext | null {
  // Laundromat listings
  if (pathname.startsWith('/laundromat-listings/') && pathname !== '/laundromat-listings') {
    const slug = pathname.replace('/laundromat-listings/', '');
    return { type: 'listing', label: 'Edit Listing', editUrl: `/admin/listings/edit/${slug}` };
  }
  if (pathname.startsWith('/listing/')) {
    const id = pathname.replace('/listing/', '');
    return { type: 'listing', label: 'Edit Listing', editUrl: `/listing-form?edit=${id}` };
  }
  
  // Blog posts
  if (pathname.startsWith('/blog/') && pathname !== '/blog') {
    const slug = pathname.replace('/blog/', '');
    return { type: 'post', label: 'Edit Post', editUrl: `/admin/blog/edit/${slug}` };
  }
  if (pathname === '/blog') {
    return { type: 'blog', label: 'Manage Blog', editUrl: '/admin/blog' };
  }
  
  // Courses
  if (pathname.startsWith('/courses/') && pathname !== '/courses') {
    return { type: 'course', label: 'Edit Course', editUrl: `/admin/courses` };
  }
  if (pathname === '/courses') {
    return { type: 'courses', label: 'Manage Courses', editUrl: '/admin/courses' };
  }
  
  // Forum
  if (pathname.startsWith('/forum/topic/')) {
    const topicId = pathname.replace('/forum/topic/', '');
    return { type: 'topic', label: 'Moderate Topic', editUrl: `/admin/forum?topic=${topicId}` };
  }
  if (pathname === '/forum') {
    return { type: 'forum', label: 'Moderate Forum', editUrl: '/admin/forum' };
  }
  
  // Equipment & Marketplace
  if (pathname.startsWith('/equipment/')) {
    const id = pathname.replace('/equipment/', '');
    return { type: 'equipment', label: 'Edit Equipment', editUrl: `/list-equipment?edit=${id}` };
  }
  if (pathname === '/marketplace' || pathname === '/equipment-marketplace') {
    return { type: 'marketplace', label: 'Manage Marketplace', editUrl: '/admin/marketplace' };
  }
  
  // Directory
  if (pathname === '/directory' || pathname === '/vendor-directory') {
    return { type: 'directory', label: 'Manage Directory', editUrl: '/admin/marketplace' };
  }
  
  // Buy laundromat pages
  if (pathname === '/buy-laundromat') {
    return { type: 'listings', label: 'Manage Listings', editUrl: '/admin/marketplace' };
  }
  
  // Homepage
  if (pathname === '/') {
    return { type: 'page', label: 'Edit Homepage', editUrl: '/admin/settings' };
  }
  
  // Newsletter
  if (pathname === '/newsletter') {
    return { type: 'newsletter', label: 'Manage Newsletter', editUrl: '/admin/newsletter' };
  }
  
  // Promo codes
  if (pathname === '/pricing') {
    return { type: 'promo', label: 'Manage Promos', editUrl: '/admin/promo-codes' };
  }
  
  // Analytics
  if (pathname === '/admin') {
    return { type: 'analytics', label: 'View Analytics', editUrl: '/admin/analytics' };
  }
  
  // Resources/Templates
  if (pathname === '/templates' || pathname === '/vault') {
    return { type: 'resources', label: 'Manage Resources', editUrl: '/admin/resources' };
  }
  
  return null;
}

const BLOG_CATEGORIES = [
  "Industry News", "Guides", "Case Studies", "Tools", 
  "Equipment", "Operations", "Marketing", "Finance", "Growth"
];

export default function AdminBar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickGenOpen, setQuickGenOpen] = useState(false);
  const [quickGenTopic, setQuickGenTopic] = useState("");
  const [quickGenCategory, setQuickGenCategory] = useState("Guides");
  const [blogLength, setBlogLength] = useState<"short" | "medium" | "long">("medium");
  const [seoEditorOpen, setSeoEditorOpen] = useState(false);
  const [seoTab, setSeoTab] = useState("basic");
  
  // Basic SEO fields
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [seoKeywords, setSeoKeywords] = useState("");
  
  // Focus Keyphrase
  const [focusKeyphrase, setFocusKeyphrase] = useState("");
  const [secondaryKeyphrases, setSecondaryKeyphrases] = useState("");
  
  // Featured Image
  const [featuredImageUrl, setFeaturedImageUrl] = useState("");
  const [featuredImageAlt, setFeaturedImageAlt] = useState("");
  
  // Social Media - Open Graph
  const [ogTitle, setOgTitle] = useState("");
  const [ogDescription, setOgDescription] = useState("");
  const [ogImageUrl, setOgImageUrl] = useState("");
  
  // Social Media - Twitter
  const [twitterTitle, setTwitterTitle] = useState("");
  const [twitterDescription, setTwitterDescription] = useState("");
  const [twitterImageUrl, setTwitterImageUrl] = useState("");
  const [twitterCardType, setTwitterCardType] = useState("summary_large_image");
  
  // Optimization Mode
  const [optimizationMode, setOptimizationMode] = useState<"auto" | "manual" | "hybrid">("manual");
  
  // Audit
  const [seoAuditStatus, setSeoAuditStatus] = useState<"idle" | "loading" | "done">("idle");
  const [seoScore, setSeoScore] = useState(0);
  const [seoAuditResults, setSeoAuditResults] = useState<{
    overallScore: number;
    titleScore: number;
    descriptionScore: number;
    keyphraseScore: number;
    imageScore: number;
    socialScore: number;
    issues: { type: "error" | "warning" | "success"; message: string }[];
  } | null>(null);
  
  const [imageUploading, setImageUploading] = useState(false);
  const [liveAnalysis, setLiveAnalysis] = useState<any>(null);
  
  // Enhanced Blog Quality Features
  const [quickGenTab, setQuickGenTab] = useState("generate");
  const [keywordResults, setKeywordResults] = useState<any>(null);
  const [polishMode, setPolishMode] = useState<"professional" | "conversational" | "concise" | "seo">("professional");
  const [eatResults, setEatResults] = useState<any>(null);
  const [internalLinkResults, setInternalLinkResults] = useState<any>(null);
  const [generatedContent, setGeneratedContent] = useState("");
  const [generatedTitle, setGeneratedTitle] = useState("");
  
  // KDP Export Settings (Admin Bar inline controls)
  const [kdpExportOpen, setKdpExportOpen] = useState(false);
  const [kdpTrimSize, setKdpTrimSize] = useState("6x9");
  const [kdpFont, setKdpFont] = useState("georgia");
  const [kdpMargins, setKdpMargins] = useState("standard");
  const [kdpBleed, setKdpBleed] = useState(true);
  
  // Rank #1 Suite State
  const [serpKeywords, setSerpKeywords] = useState<any>(null);
  const [webVitals, setWebVitals] = useState<any>(null);
  const [contentGaps, setContentGaps] = useState<any>(null);
  const [schemaMarkup, setSchemaMarkup] = useState<any>(null);
  const [competitorData, setCompetitorData] = useState<any>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Keyword Research Mutation
  const keywordResearchMutation = useMutation({
    mutationFn: async (topic: string) => {
      const response = await apiRequest("POST", "/api/blog/keyword-research", {
        topic,
        industry: "laundromat"
      });
      const data = await response.json().catch(() => ({ error: response.statusText }));
      if (!response.ok && !data.keywords) {
        throw new Error(data.error || "Request failed");
      }
      return data;
    },
    onSuccess: (data) => {
      setKeywordResults(data.keywords);
      toast({ title: "Keywords Found!", description: `Discovered ${data.keywords?.primaryKeywords?.length || 0} primary keywords` });
    },
    onError: (error: Error) => {
      toast({ title: "Research Failed", description: error.message, variant: "destructive" });
    }
  });

  // Content Polish Mutation
  const polishMutation = useMutation({
    mutationFn: async ({ content, mode }: { content: string; mode: string }) => {
      const response = await apiRequest("POST", "/api/blog/polish", { content, mode });
      const data = await response.json().catch(() => ({ error: response.statusText }));
      if (!response.ok) {
        throw new Error(data.error || "Polish request failed");
      }
      return data;
    },
    onSuccess: (data) => {
      setGeneratedContent(data.polishedContent);
      const noteMsg = data.note ? ` (${data.note})` : '';
      toast({ 
        title: "Content Polished!", 
        description: `Fixed ${data.metrics?.grammarIssuesFixed || 0} grammar issues, readability: ${data.metrics?.readabilityScore || 0}/100${noteMsg}` 
      });
    },
    onError: (error: Error) => {
      toast({ title: "Polish Failed", description: error.message, variant: "destructive" });
    }
  });

  // E-E-A-T Score Mutation
  const eatScoreMutation = useMutation({
    mutationFn: async ({ content, title }: { content: string; title: string }) => {
      const response = await apiRequest("POST", "/api/blog/eat-score", { content, title });
      const data = await response.json().catch(() => ({ error: response.statusText }));
      if (!response.ok) {
        throw new Error(data.error || "E-E-A-T analysis failed");
      }
      return data;
    },
    onSuccess: (data) => {
      setEatResults(data);
      toast({ 
        title: "E-E-A-T Analysis Complete", 
        description: `Overall Score: ${data.overallScore}/100` 
      });
    },
    onError: (error: Error) => {
      toast({ title: "Analysis Failed", description: error.message, variant: "destructive" });
    }
  });

  // Internal Links Mutation
  const internalLinksMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await apiRequest("POST", "/api/blog/internal-links", { content });
      const data = await response.json().catch(() => ({ error: response.statusText, blogLinks: [], toolLinks: [], totalSuggestions: 0 }));
      if (!response.ok && data.error && !data.blogLinks) {
        throw new Error(data.error || "Internal links analysis failed");
      }
      return data;
    },
    onSuccess: (data) => {
      setInternalLinkResults(data);
      toast({ 
        title: "Links Suggested!", 
        description: `Found ${data.blogLinks?.length || 0} blog links and ${data.toolLinks?.length || 0} tool links` 
      });
    },
    onError: (error: Error) => {
      toast({ title: "Link Analysis Failed", description: error.message, variant: "destructive" });
    }
  });

  // Auto-Optimize SEO Mutation - One-click perfect SEO
  const autoOptimizeMutation = useMutation({
    mutationFn: async ({ content, title, focusKeyphrase, metaTitle, metaDescription, slug }: {
      content: string;
      title: string;
      focusKeyphrase: string;
      metaTitle?: string;
      metaDescription?: string;
      slug?: string;
    }) => {
      const response = await apiRequest("POST", "/api/blog/auto-optimize", {
        content,
        title,
        focusKeyphrase,
        metaTitle,
        metaDescription,
        slug
      });
      const data = await response.json().catch(() => ({ error: response.statusText }));
      if (!response.ok) {
        throw new Error(data.error || "Auto-optimization failed");
      }
      return data;
    },
    onSuccess: (data) => {
      setGeneratedContent(data.optimizedContent);
      toast({ 
        title: `SEO Score: ${data.seoScore}/100`, 
        description: `Applied ${data.appliedFixes?.length || 0} optimizations!` 
      });
    },
    onError: (error: Error) => {
      toast({ title: "Optimization Failed", description: error.message, variant: "destructive" });
    }
  });

  // Insert Links Mutation - Apply selected links to content
  const insertLinksMutation = useMutation({
    mutationFn: async ({ content, links }: { content: string; links: any[] }) => {
      const response = await apiRequest("POST", "/api/blog/insert-links", { content, links });
      const data = await response.json().catch(() => ({ error: response.statusText }));
      if (!response.ok) {
        throw new Error(data.error || "Link insertion failed");
      }
      return data;
    },
    onSuccess: (data) => {
      setGeneratedContent(data.updatedContent);
      toast({ 
        title: "Links Inserted!", 
        description: `Added ${data.totalInserted} internal links to content` 
      });
    },
    onError: (error: Error) => {
      toast({ title: "Insert Failed", description: error.message, variant: "destructive" });
    }
  });

  // Full SEO Optimizer - One-click complete SEO optimization
  const fullSeoOptimizeMutation = useMutation({
    mutationFn: async ({ content, title, focusKeyphrase, category, featuredImageUrl }: {
      content: string;
      title: string;
      focusKeyphrase?: string;
      category?: string;
      featuredImageUrl?: string;
    }) => {
      const response = await apiRequest("POST", "/api/blog/optimize-all-seo", {
        content,
        title,
        focusKeyphrase,
        category,
        featuredImageUrl
      });
      const data = await response.json().catch(() => ({ error: response.statusText }));
      if (!response.ok) {
        throw new Error(data.error || "Full SEO optimization failed");
      }
      return data;
    },
    onSuccess: (data) => {
      // Update all SEO fields with optimized values
      if (data.optimized) {
        setSeoTitle(data.optimized.metaTitle || '');
        setSeoDescription(data.optimized.metaDescription || '');
        setFeaturedImageAlt(data.optimized.featuredImageAlt || '');
        if (data.optimized.keywords) {
          setSeoKeywords(data.optimized.keywords.join(', '));
        }
      }
      toast({ 
        title: `SEO Score: ${data.seoScore}/100`, 
        description: `Applied ${data.appliedFixes?.length || 0} comprehensive SEO optimizations!` 
      });
    },
    onError: (error: Error) => {
      toast({ title: "Optimization Failed", description: error.message, variant: "destructive" });
    }
  });

  // Image upload handlers
  const uploadImage = async (file: File, type: string = 'featured') => {
    setImageUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('type', type);
      
      const response = await fetch('/api/blog/upload-image', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });
      
      if (!response.ok) {
        throw new Error('Upload failed');
      }
      
      const result = await response.json();
      
      if (type === 'featured') {
        setFeaturedImageUrl(result.url);
      } else if (type === 'og') {
        setOgImageUrl(result.url);
      } else if (type === 'twitter') {
        setTwitterImageUrl(result.url);
      }
      
      toast({ title: "Image Uploaded", description: "Your image has been uploaded successfully." });
    } catch (error) {
      toast({ title: "Upload Failed", description: "Could not upload image. Try again.", variant: "destructive" });
    } finally {
      setImageUploading(false);
    }
  };

  const handleImageDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].type.startsWith('image/')) {
      uploadImage(files[0], 'featured');
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      uploadImage(files[0], 'featured');
    }
  };

  // Live SEO Analysis - runs when fields change
  const runLiveAnalysis = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/page-seo/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          pagePath: location,
          title: seoTitle,
          description: seoDescription,
          focusKeyphrase,
          secondaryKeyphrases: secondaryKeyphrases.split(',').map(k => k.trim()).filter(Boolean),
          featuredImageUrl,
          featuredImageAlt,
          ogTitle,
          ogDescription,
          twitterTitle,
          twitterDescription
        })
      });
      
      if (response.ok) {
        const analysis = await response.json();
        setLiveAnalysis(analysis);
        setSeoScore(analysis.score);
      }
    } catch (error) {
      console.error('Live analysis error:', error);
    }
  }, [location, seoTitle, seoDescription, focusKeyphrase, secondaryKeyphrases, featuredImageUrl, featuredImageAlt, ogTitle, ogDescription, twitterTitle, twitterDescription]);

  const quickGenerateMutation = useMutation({
    mutationFn: async () => {
      const wordCounts = { short: 600, medium: 1200, long: 2500 };
      const response = await apiRequest("POST", "/api/blog/ai-generate", {
        keyword: quickGenTopic,
        category: quickGenCategory.toLowerCase(),
        aiProvider: "multi",
        mode: "auto",
        targetWordCount: wordCounts[blogLength],
        tone: "professional",
        blogLength: blogLength
      });
      return response.json();
    },
    onSuccess: async (data) => {
      const slug = data.title?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'new-post';
      const postResponse = await apiRequest("POST", "/api/admin/blog/posts", {
        title: data.title,
        slug,
        content: data.content,
        excerpt: data.excerpt,
        metaTitle: data.metaTitle,
        metaDescription: data.metaDescription,
        focusKeyphrase: data.focusKeyphrases?.[0],
        category: quickGenCategory,
        published: false,
        featured: false
      });
      
      queryClient.invalidateQueries({ queryKey: ["/api/blog"] });
      setQuickGenOpen(false);
      setQuickGenTopic("");
      toast({ 
        title: "Blog Generated!", 
        description: "New draft created. Opening editor..." 
      });
      setLocation('/admin/blog');
    },
    onError: (error: Error) => {
      toast({ 
        title: "Generation Failed", 
        description: error.message, 
        variant: "destructive" 
      });
    }
  });

  const fetchSeoMutation = useMutation({
    mutationFn: async (pagePath: string) => {
      const response = await apiRequest("GET", `/api/admin/page-seo?pagePath=${encodeURIComponent(pagePath)}`);
      return response.json();
    },
    onSuccess: (data) => {
      if (data) {
        // Basic SEO
        setSeoTitle(data.title || "");
        setSeoDescription(data.description || "");
        setSeoKeywords(Array.isArray(data.keywords) ? data.keywords.join(", ") : "");
        
        // Focus Keyphrase
        setFocusKeyphrase(data.focusKeyphrase || "");
        setSecondaryKeyphrases(Array.isArray(data.secondaryKeyphrases) ? data.secondaryKeyphrases.join(", ") : "");
        
        // Featured Image
        setFeaturedImageUrl(data.featuredImageUrl || "");
        setFeaturedImageAlt(data.featuredImageAlt || "");
        
        // Open Graph
        setOgTitle(data.ogTitle || "");
        setOgDescription(data.ogDescription || "");
        setOgImageUrl(data.ogImageUrl || "");
        
        // Twitter
        setTwitterTitle(data.twitterTitle || "");
        setTwitterDescription(data.twitterDescription || "");
        setTwitterImageUrl(data.twitterImageUrl || "");
        setTwitterCardType(data.twitterCardType || "summary_large_image");
        
        // Optimization Mode
        setOptimizationMode(data.optimizationMode || "manual");
        
        // Score
        setSeoScore(data.seoScore || 0);
      }
    }
  });

  const saveSeoMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/admin/page-seo", {
        pagePath: location,
        pageType: "content",
        title: seoTitle,
        description: seoDescription,
        keywords: seoKeywords.split(",").map(k => k.trim()).filter(Boolean),
        focusKeyphrase,
        secondaryKeyphrases: secondaryKeyphrases.split(",").map(k => k.trim()).filter(Boolean),
        featuredImageUrl,
        featuredImageAlt,
        ogTitle: ogTitle || seoTitle,
        ogDescription: ogDescription || seoDescription,
        ogImageUrl: ogImageUrl || featuredImageUrl,
        twitterTitle: twitterTitle || ogTitle || seoTitle,
        twitterDescription: twitterDescription || ogDescription || seoDescription,
        twitterImageUrl: twitterImageUrl || ogImageUrl || featuredImageUrl,
        twitterCardType,
        optimizationMode,
        seoScore,
        isManuallyEdited: true,
        faqs: [],
        features: [],
        reviews: []
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/page-seo"] });
      setSeoEditorOpen(false);
      toast({ 
        title: "SEO Updated", 
        description: "All SEO metadata saved successfully." 
      });
    },
    onError: (error: Error) => {
      toast({ 
        title: "Save Failed", 
        description: error.message, 
        variant: "destructive" 
      });
    }
  });

  // ========================================
  // ONE-CLICK FIX MUTATIONS (Gemini-powered)
  // ========================================

  // Fix Meta Title
  const fixMetaTitleMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/blog/ai/fix-meta-title", {
        title: seoTitle || "Untitled",
        focusKeyphrase,
        currentMetaTitle: seoTitle
      });
      return response.json();
    },
    onSuccess: (data) => {
      setSeoTitle(data.metaTitle);
      toast({ title: "Meta Title Fixed!", description: `${data.length} characters` });
    },
    onError: () => toast({ title: "Fix Failed", variant: "destructive" })
  });

  // Fix Meta Description
  const fixMetaDescMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/blog/ai/fix-meta-description", {
        title: seoTitle,
        focusKeyphrase,
        content: seoDescription
      });
      return response.json();
    },
    onSuccess: (data) => {
      setSeoDescription(data.metaDescription);
      toast({ title: "Meta Description Fixed!", description: `${data.length} characters` });
    },
    onError: () => toast({ title: "Fix Failed", variant: "destructive" })
  });

  // Fix Alt Text
  const fixAltTextMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/blog/ai/fix-alt-text", {
        title: seoTitle,
        focusKeyphrase
      });
      return response.json();
    },
    onSuccess: (data) => {
      setFeaturedImageAlt(data.altText);
      toast({ title: "Alt Text Generated!", description: "SEO-optimized alt text applied" });
    },
    onError: () => toast({ title: "Fix Failed", variant: "destructive" })
  });

  // Add Internal Links
  const addInternalLinksMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/blog/ai/add-internal-links", {
        content: generatedContent,
        focusKeyphrase
      });
      return response.json();
    },
    onSuccess: (data) => {
      setGeneratedContent(data.content);
      toast({ title: "Internal Links Added!", description: "Content updated with links" });
    },
    onError: () => toast({ title: "Fix Failed", variant: "destructive" })
  });

  // Add FAQ Section
  const addFaqMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/blog/ai/add-faq", {
        title: seoTitle || generatedTitle,
        focusKeyphrase,
        content: generatedContent
      });
      return response.json();
    },
    onSuccess: (data) => {
      setGeneratedContent(prev => prev + "\n\n" + data.faqHtml);
      toast({ title: "FAQ Section Added!", description: "FAQ appended to content" });
    },
    onError: () => toast({ title: "Fix Failed", variant: "destructive" })
  });

  // Add Larry's Take
  const addLarrysTakeMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/blog/ai/add-larrys-take", {
        title: seoTitle || generatedTitle,
        focusKeyphrase
      });
      return response.json();
    },
    onSuccess: (data) => {
      setGeneratedContent(prev => prev + "\n\n" + data.larrysHtml);
      toast({ title: "Larry's Take Added!", description: "Expert insight appended" });
    },
    onError: () => toast({ title: "Fix Failed", variant: "destructive" })
  });

  // Perfect All - One-click to fix everything (handles both blog content and page-level SEO)
  const perfectAllMutation = useMutation({
    mutationFn: async () => {
      // If we have blog content, use the full blog perfection endpoint
      if (generatedContent && generatedContent.trim().length > 50) {
        const response = await apiRequest("POST", "/api/blog/ai/perfect-blog", {
          content: generatedContent,
          title: generatedTitle || seoTitle,
          metaTitle: seoTitle,
          metaDescription: seoDescription,
          slug: "",
          featuredImageAlt,
          focusKeyphrase,
          category: quickGenCategory
        });
        return response.json();
      } else {
        // For page-level SEO without blog content, use the page SEO optimizer
        const response = await apiRequest("POST", "/api/admin/page-seo/perfect", {
          pagePath: location,
          title: seoTitle,
          description: seoDescription,
          focusKeyphrase,
          featuredImageUrl,
          featuredImageAlt,
          ogTitle,
          ogDescription
        });
        return response.json();
      }
    },
    onSuccess: (data) => {
      if (data.optimized) {
        if (data.optimized.content) {
          setGeneratedContent(data.optimized.content);
        }
        setSeoTitle(data.optimized.metaTitle || data.optimized.title || seoTitle);
        setSeoDescription(data.optimized.metaDescription || data.optimized.description || seoDescription);
        setFeaturedImageAlt(data.optimized.featuredImageAlt || featuredImageAlt);
        setFocusKeyphrase(data.optimized.focusKeyphrase || focusKeyphrase);
        if (data.optimized.ogTitle) setOgTitle(data.optimized.ogTitle);
        if (data.optimized.ogDescription) setOgDescription(data.optimized.ogDescription);
      }
      toast({ 
        title: `SEO Score: ${data.seoScore || 100}/100`, 
        description: data.fixes?.length ? `Applied ${data.fixes.length} fixes for perfection!` : "All SEO fields optimized!" 
      });
    },
    onError: (error: Error) => toast({ title: "Perfection Failed", description: error.message || "AI could not optimize. Try again.", variant: "destructive" })
  });

  // ==================== RANK #1 SUITE MUTATIONS ====================
  
  // SERP Keyword Research (live from Google)
  const serpKeywordMutation = useMutation({
    mutationFn: async (query: string) => {
      const response = await apiRequest("POST", "/api/admin/page-seo/keyword-research", { query });
      return response.json();
    },
    onSuccess: (data) => {
      setSerpKeywords(data.keywords);
      toast({ title: "SERP Keywords Found!", description: data.message || "Live keyword data retrieved" });
    },
    onError: (error: Error) => toast({ title: "SERP Research Failed", description: error.message, variant: "destructive" })
  });

  // Core Web Vitals
  const webVitalsMutation = useMutation({
    mutationFn: async (url?: string) => {
      const response = await apiRequest("GET", `/api/admin/seo/web-vitals?url=${encodeURIComponent(url || window.location.origin + location)}`);
      return response.json();
    },
    onSuccess: (data) => {
      setWebVitals(data);
      toast({ title: `Performance: ${data.scores?.performance || 0}/100`, description: `SEO: ${data.scores?.seo || 0}, Accessibility: ${data.scores?.accessibility || 0}` });
    },
    onError: (error: Error) => toast({ title: "Web Vitals Failed", description: error.message, variant: "destructive" })
  });

  // Content Gap Analysis
  const contentGapMutation = useMutation({
    mutationFn: async (topic: string) => {
      const response = await apiRequest("POST", "/api/admin/seo/content-gaps", { topic });
      return response.json();
    },
    onSuccess: (data) => {
      setContentGaps(data);
      toast({ title: "Content Gaps Found!", description: `${data.gaps?.length || 0} opportunities discovered` });
    },
    onError: (error: Error) => toast({ title: "Gap Analysis Failed", description: error.message, variant: "destructive" })
  });

  // Schema Markup Generator
  const schemaMarkupMutation = useMutation({
    mutationFn: async () => {
      const pageContext = location.includes('blog') ? 'blog' : location.includes('calculator') ? 'calculator' : 'content';
      const response = await apiRequest("POST", "/api/seo/schema-markup", {
        pagePath: location,
        pageType: pageContext,
        title: seoTitle || document.title,
        description: seoDescription
      });
      return response.json();
    },
    onSuccess: (data) => {
      setSchemaMarkup(data);
      toast({ title: "Schema Generated!", description: "JSON-LD ready for rich snippets" });
    },
    onError: (error: Error) => toast({ title: "Schema Failed", description: error.message, variant: "destructive" })
  });

  // Competitor Analysis
  const competitorMutation = useMutation({
    mutationFn: async (keyword: string) => {
      const response = await apiRequest("POST", "/api/admin/seo/competitor-analysis", { keyword });
      return response.json();
    },
    onSuccess: (data) => {
      setCompetitorData(data);
      toast({ title: "Competitors Analyzed!", description: `Found ${data.competitors?.length || 0} top competitors` });
    },
    onError: (error: Error) => toast({ title: "Analysis Failed", description: error.message, variant: "destructive" })
  });

  // IndexNow Instant Indexing
  const indexNowMutation = useMutation({
    mutationFn: async (urls?: string[]) => {
      const response = await apiRequest("POST", "/api/admin/seo/indexnow", { 
        urls: urls || [location] 
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({ title: "Indexed!", description: data.message || `Submitted ${data.submitted} URLs to search engines` });
    },
    onError: (error: Error) => toast({ title: "Indexing Failed", description: error.message, variant: "destructive" })
  });

  // Internal Links Analysis (page-level)
  const pageLinksMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/admin/seo/internal-links", { 
        pagePath: location,
        content: generatedContent || document.body.innerText.substring(0, 3000)
      });
      return response.json();
    },
    onSuccess: (data) => {
      setInternalLinkResults(data);
      toast({ title: "Link Opportunities Found!", description: `${data.opportunities?.length || 0} internal linking suggestions` });
    },
    onError: (error: Error) => toast({ title: "Link Analysis Failed", description: error.message, variant: "destructive" })
  });

  // AI Image Generation
  const [aiImagePrompt, setAiImagePrompt] = useState("");
  const [aiImageGenerating, setAiImageGenerating] = useState(false);

  const generateAiImageMutation = useMutation({
    mutationFn: async (prompt: string) => {
      setAiImageGenerating(true);
      const response = await apiRequest("POST", "/api/ai/generate-image", {
        prompt,
        size: "1024x1024"
      });
      return response.json();
    },
    onSuccess: (data) => {
      if (data.url) {
        setFeaturedImageUrl(data.url);
        toast({ title: "Image Generated!", description: "AI image set as featured image" });
      }
      setAiImageGenerating(false);
      setAiImagePrompt("");
    },
    onError: (error: Error) => {
      setAiImageGenerating(false);
      toast({ title: "Generation Failed", description: error.message, variant: "destructive" });
    }
  });

  const openSeoEditor = () => {
    setSeoEditorOpen(true);
    setSeoTab("basic");
    setSeoAuditStatus("idle");
    setSeoAuditResults(null);
    fetchSeoMutation.mutate(location);
  };

  const runQuickAudit = () => {
    setSeoAuditStatus("loading");
    
    setTimeout(() => {
      const issues: { type: "error" | "warning" | "success"; message: string }[] = [];
      let titleScore = 0;
      let descriptionScore = 0;
      let keyphraseScore = 0;
      let imageScore = 0;
      let socialScore = 0;

      // Title analysis (max 25 points)
      if (seoTitle.length === 0) {
        issues.push({ type: "error", message: "Title is empty - add an SEO title" });
        titleScore = 0;
      } else if (seoTitle.length < 30) {
        issues.push({ type: "warning", message: "Title is too short (under 30 chars) - aim for 50-60" });
        titleScore = 10;
      } else if (seoTitle.length > 60) {
        issues.push({ type: "warning", message: "Title is too long (over 60 chars) - may be truncated" });
        titleScore = 15;
      } else {
        titleScore = 20;
      }
      
      // Check if focus keyphrase is in title
      if (focusKeyphrase && seoTitle.toLowerCase().includes(focusKeyphrase.toLowerCase())) {
        issues.push({ type: "success", message: "Focus keyphrase found in title" });
        titleScore += 5;
      } else if (focusKeyphrase) {
        issues.push({ type: "error", message: "Focus keyphrase not in title - add it for better SEO" });
      }

      // Description analysis (max 25 points)
      if (seoDescription.length === 0) {
        issues.push({ type: "error", message: "Meta description is empty - add a description" });
        descriptionScore = 0;
      } else if (seoDescription.length < 100) {
        issues.push({ type: "warning", message: "Description too short (under 100 chars) - aim for 150-160" });
        descriptionScore = 10;
      } else if (seoDescription.length > 160) {
        issues.push({ type: "warning", message: "Description too long (over 160 chars) - may be truncated" });
        descriptionScore = 15;
      } else {
        descriptionScore = 20;
      }
      
      // Check if focus keyphrase is in description
      if (focusKeyphrase && seoDescription.toLowerCase().includes(focusKeyphrase.toLowerCase())) {
        issues.push({ type: "success", message: "Focus keyphrase found in description" });
        descriptionScore += 5;
      } else if (focusKeyphrase) {
        issues.push({ type: "warning", message: "Consider adding focus keyphrase to description" });
      }

      // Focus Keyphrase analysis (max 25 points)
      if (!focusKeyphrase) {
        issues.push({ type: "error", message: "No focus keyphrase set - this is essential for SEO" });
        keyphraseScore = 0;
      } else {
        keyphraseScore = 15;
        issues.push({ type: "success", message: `Focus keyphrase: "${focusKeyphrase}"` });
        
        const secondaryList = secondaryKeyphrases.split(",").map(k => k.trim()).filter(Boolean);
        if (secondaryList.length >= 2) {
          keyphraseScore += 10;
          issues.push({ type: "success", message: `${secondaryList.length} secondary keyphrases defined` });
        } else if (secondaryList.length > 0) {
          keyphraseScore += 5;
          issues.push({ type: "warning", message: "Add more secondary keyphrases (aim for 2-5)" });
        } else {
          issues.push({ type: "warning", message: "No secondary keyphrases - add 2-5 for better coverage" });
        }
      }

      // Featured Image analysis (max 15 points)
      if (!featuredImageUrl) {
        issues.push({ type: "warning", message: "No featured image - add one for better engagement" });
        imageScore = 0;
      } else {
        imageScore = 10;
        issues.push({ type: "success", message: "Featured image is set" });
        
        if (featuredImageAlt) {
          imageScore += 5;
          issues.push({ type: "success", message: "Image alt text is set" });
        } else {
          issues.push({ type: "error", message: "Missing image alt text - important for accessibility" });
        }
      }

      // Social Media analysis (max 10 points)
      if (ogTitle || ogDescription || ogImageUrl) {
        socialScore += 5;
        issues.push({ type: "success", message: "Open Graph tags configured" });
      } else {
        issues.push({ type: "warning", message: "Open Graph tags not set - will use defaults" });
      }
      
      if (twitterTitle || twitterDescription || twitterImageUrl) {
        socialScore += 5;
        issues.push({ type: "success", message: "Twitter Card configured" });
      } else {
        issues.push({ type: "warning", message: "Twitter Card not set - will use defaults" });
      }

      const overallScore = titleScore + descriptionScore + keyphraseScore + imageScore + socialScore;
      setSeoScore(overallScore);
      
      setSeoAuditResults({ 
        overallScore,
        titleScore, 
        descriptionScore, 
        keyphraseScore,
        imageScore,
        socialScore,
        issues 
      });
      setSeoAuditStatus("done");
    }, 300);
  };

  // AI-powered optimization
  const aiOptimizeMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/admin/page-seo/ai-optimize", {
        pagePath: location,
        focusKeyphrase,
        currentTitle: seoTitle,
        currentDescription: seoDescription
      });
      return response.json();
    },
    onSuccess: (data) => {
      if (data.title) setSeoTitle(data.title);
      if (data.description) setSeoDescription(data.description);
      if (data.keywords) setSeoKeywords(data.keywords.join(", "));
      if (data.ogTitle) setOgTitle(data.ogTitle);
      if (data.ogDescription) setOgDescription(data.ogDescription);
      toast({ 
        title: "AI Optimization Complete", 
        description: "SEO fields have been optimized based on your focus keyphrase." 
      });
      runQuickAudit();
    },
    onError: (error: Error) => {
      toast({ 
        title: "AI Optimization Failed", 
        description: error.message, 
        variant: "destructive" 
      });
    }
  });

  const getScoreColor = (score: number, max: number) => {
    const percentage = (score / max) * 100;
    if (percentage >= 80) return "text-green-400";
    if (percentage >= 60) return "text-amber-400";
    return "text-red-400";
  };

  const getOverallGrade = (score: number) => {
    if (score >= 90) return { grade: "A+", color: "text-green-400" };
    if (score >= 80) return { grade: "A", color: "text-green-400" };
    if (score >= 70) return { grade: "B", color: "text-lime-400" };
    if (score >= 60) return { grade: "C", color: "text-amber-400" };
    return { grade: "Needs Work", color: "text-[#C8A661]" };
  };

  const getScoreIcon = (score: "good" | "warning" | "error") => {
    switch (score) {
      case "good": return <CheckCircle2 className="w-4 h-4 text-green-400" />;
      case "warning": return <AlertTriangle className="w-4 h-4 text-amber-400" />;
      case "error": return <AlertCircle className="w-4 h-4 text-red-400" />;
    }
  };

  if (!isAuthenticated || !user?.isAdmin) {
    return null;
  }

  const editContext = getEditContext(location);

  return (
    <>
      <div 
        className="fixed top-0 left-0 right-0 z-[9999] bg-[#1d2327] text-[#c3c4c7] h-8 flex items-center px-2 text-sm shadow-md"
        data-testid="admin-bar"
      >
        <div className="flex items-center gap-1 flex-1">
          {/* Dashboard */}
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-7 px-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] gap-1"
            onClick={() => setLocation('/admin')}
            data-testid="admin-bar-dashboard"
          >
            <LayoutDashboard className="w-4 h-4" />
            <span className="hidden sm:inline">Dashboard</span>
          </Button>

          {/* Edit This - Context Aware */}
          {editContext && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-7 px-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] gap-1"
              onClick={() => setLocation(editContext.editUrl)}
              data-testid="admin-bar-edit"
            >
              <Edit className="w-4 h-4" />
              <span className="hidden md:inline">{editContext.label}</span>
            </Button>
          )}

          {/* New Content Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-7 px-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] gap-1"
                data-testid="admin-bar-new"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">New</span>
                <ChevronDown className="w-3 h-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48 bg-[#1d2327] border-[#3c4043] text-[#c3c4c7]">
              <DropdownMenuItem 
                className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                onClick={() => setLocation('/add-listing')}
                data-testid="admin-bar-new-listing"
              >
                <MapPin className="w-4 h-4 mr-2" /> Listing
              </DropdownMenuItem>
              <DropdownMenuItem 
                className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                onClick={() => setLocation('/admin/blog')}
                data-testid="admin-bar-new-blog"
              >
                <FileText className="w-4 h-4 mr-2" /> Blog Post
              </DropdownMenuItem>
              <DropdownMenuItem 
                className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                onClick={() => setLocation('/admin/courses')}
                data-testid="admin-bar-new-course"
              >
                <BookOpen className="w-4 h-4 mr-2" /> Course
              </DropdownMenuItem>
              <DropdownMenuItem 
                className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                onClick={() => setLocation('/admin/promo-codes')}
                data-testid="admin-bar-new-promo"
              >
                <Ticket className="w-4 h-4 mr-2" /> Promo Code
              </DropdownMenuItem>
              <DropdownMenuItem 
                className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                onClick={() => setLocation('/admin/ads')}
                data-testid="admin-bar-new-ad"
              >
                <Megaphone className="w-4 h-4 mr-2" /> Advertisement
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-[#3c4043]" />
              <DropdownMenuLabel className="text-[#8c8f91] text-xs px-2">AI Powered</DropdownMenuLabel>
              <DropdownMenuItem 
                className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                onClick={() => setQuickGenOpen(true)}
                data-testid="admin-bar-ai-generate"
              >
                <Sparkles className="w-4 h-4 mr-2 text-amber-400" /> Quick Generate Blog
              </DropdownMenuItem>
              <DropdownMenuItem 
                className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                onClick={() => setLocation('/book-studio')}
                data-testid="admin-bar-book-studio"
              >
                <BookOpen className="w-4 h-4 mr-2 text-[#C8A661]" /> Book Studio
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* SEO Editor Button */}
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-7 px-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] gap-1"
            onClick={openSeoEditor}
            data-testid="admin-bar-seo"
          >
            <Globe className="w-4 h-4" />
            <span className="hidden sm:inline">SEO</span>
          </Button>

          {/* Manual Indexing Button - MANUAL SEO MODE */}
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-7 px-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] gap-1"
            onClick={async () => {
              try {
                const response = await fetch('/api/admin/manual-index-priority', {
                  method: 'POST',
                  credentials: 'include'
                });
                const data = await response.json();
                if (data.success) {
                  toast({
                    title: "IndexNow Submitted",
                    description: `${data.pages?.length || 7} priority pages sent to search engines`,
                  });
                } else {
                  toast({
                    title: "Indexing Failed",
                    description: data.error || "Could not submit pages",
                    variant: "destructive"
                  });
                }
              } catch (error) {
                toast({
                  title: "Indexing Error",
                  description: "Network error submitting pages",
                  variant: "destructive"
                });
              }
            }}
            data-testid="admin-bar-index-now"
          >
            <Zap className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">Index Now</span>
          </Button>

          {/* KDP Export Button - Visible on book-studio page */}
          {location === '/book-studio' && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-7 px-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] gap-1"
              onClick={() => setKdpExportOpen(true)}
              data-testid="admin-bar-kdp-export"
            >
              <Printer className="w-4 h-4 text-[#C8A661]" />
              <span className="hidden sm:inline">KDP Settings</span>
            </Button>
          )}

          {/* Enhanced AI Blog Studio Dialog */}
          <Dialog open={quickGenOpen} onOpenChange={setQuickGenOpen}>
            <DialogContent className="sm:max-w-2xl max-h-[85vh] bg-[#1d2327] text-[#c3c4c7] border-[#3c4043]">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-white">
                  <Sparkles className="w-5 h-5 text-amber-400" />
                  AI Blog Quality Studio
                </DialogTitle>
                <DialogDescription>
                  Generate, research, polish, and optimize blog content with AI-powered tools.
                </DialogDescription>
              </DialogHeader>
              
              <Tabs value={quickGenTab} onValueChange={setQuickGenTab} className="w-full">
                <TabsList className="grid w-full grid-cols-6 bg-[#32373c]">
                  <TabsTrigger value="generate" className="text-xs data-[state=active]:bg-amber-500 data-[state=active]:text-white">
                    <Wand2 className="w-3 h-3 mr-1" />
                    Generate
                  </TabsTrigger>
                  <TabsTrigger value="optimize" className="text-xs data-[state=active]:bg-green-500 data-[state=active]:text-white">
                    <Zap className="w-3 h-3 mr-1" />
                    Optimize
                  </TabsTrigger>
                  <TabsTrigger value="keywords" className="text-xs data-[state=active]:bg-blue-500 data-[state=active]:text-white">
                    <TrendingUp className="w-3 h-3 mr-1" />
                    Keywords
                  </TabsTrigger>
                  <TabsTrigger value="polish" className="text-xs data-[state=active]:bg-purple-500 data-[state=active]:text-white">
                    <Pencil className="w-3 h-3 mr-1" />
                    Polish
                  </TabsTrigger>
                  <TabsTrigger value="eat" className="text-xs data-[state=active]:bg-green-500 data-[state=active]:text-white">
                    <Award className="w-3 h-3 mr-1" />
                    E-E-A-T
                  </TabsTrigger>
                  <TabsTrigger value="links" className="text-xs data-[state=active]:bg-cyan-500 data-[state=active]:text-white">
                    <Link2 className="w-3 h-3 mr-1" />
                    Links
                  </TabsTrigger>
                </TabsList>

                {/* Generate Tab */}
                <TabsContent value="generate" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="topic" className="text-sm">Topic / Keyword</Label>
                    <Input
                      id="topic"
                      placeholder="e.g., Laundromat investment tips"
                      value={quickGenTopic}
                      onChange={(e) => setQuickGenTopic(e.target.value)}
                      className="bg-[#32373c] border-[#3c4043] text-white"
                      data-testid="input-quick-gen-topic"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="category" className="text-sm">Category</Label>
                      <Select value={quickGenCategory} onValueChange={setQuickGenCategory}>
                        <SelectTrigger className="bg-[#32373c] border-[#3c4043] text-white" data-testid="select-quick-gen-category">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-[#1d2327] border-[#3c4043]">
                          {BLOG_CATEGORIES.map(cat => (
                            <SelectItem key={cat} value={cat} className="text-[#c3c4c7] hover:text-white focus:text-white focus:bg-[#32373c]">
                              {cat}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm">Length</Label>
                      <Select value={blogLength} onValueChange={(v) => setBlogLength(v as "short" | "medium" | "long")}>
                        <SelectTrigger className="bg-[#32373c] border-[#3c4043] text-white" data-testid="select-blog-length">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-[#1d2327] border-[#3c4043]">
                          <SelectItem value="short" className="text-[#c3c4c7] hover:text-white focus:text-white focus:bg-[#32373c]">
                            Short (~600 words)
                          </SelectItem>
                          <SelectItem value="medium" className="text-[#c3c4c7] hover:text-white focus:text-white focus:bg-[#32373c]">
                            Medium (~1,200 words)
                          </SelectItem>
                          <SelectItem value="long" className="text-[#c3c4c7] hover:text-white focus:text-white focus:bg-[#32373c]">
                            Long (~2,500 words)
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <div className="p-2 bg-[#0f1215] rounded border border-[#3c4043] text-xs text-[#8c8f91]">
                    {blogLength === "short" && "Quick read: Hook → Core insight → CTA. Perfect for social sharing."}
                    {blogLength === "medium" && "Standard post: Problem → Solution → Steps → Example. Ideal for SEO."}
                    {blogLength === "long" && "Comprehensive guide: Full framework with FAQ. Ranks for competitive keywords."}
                  </div>
                  
                  <Button
                    onClick={() => quickGenerateMutation.mutate()}
                    disabled={!quickGenTopic || quickGenerateMutation.isPending}
                    className="w-full bg-amber-500 hover:bg-amber-600 text-white gap-2"
                    data-testid="button-quick-generate"
                  >
                    {quickGenerateMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Generating with Multi-AI...
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-4 h-4" />
                        Generate Blog Post
                      </>
                    )}
                  </Button>
                </TabsContent>

                {/* SEO Auto-Optimize Tab */}
                <TabsContent value="optimize" className="space-y-4 mt-4">
                  <div className="p-3 bg-green-900/30 border border-green-600/40 rounded-lg">
                    <h4 className="text-sm font-semibold text-green-400 mb-1 flex items-center gap-2">
                      <Zap className="w-4 h-4" />
                      Complete SEO Optimization Suite
                    </h4>
                    <p className="text-xs text-[#8c8f91]">
                      One-click: Meta title, description, slug, alt text, canonical URL, breadcrumb, keywords, Open Graph, Twitter Card, and Schema.org markup.
                    </p>
                  </div>
                  
                  {/* Feature Image Upload */}
                  <div className="p-3 bg-[#32373c] rounded-lg">
                    <Label className="text-sm mb-2 flex items-center gap-2">
                      <Image className="w-4 h-4 text-blue-400" />
                      Feature Image
                    </Label>
                    <div className="flex gap-2 mt-2">
                      <Input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          
                          const formData = new FormData();
                          formData.append('file', file);
                          
                          try {
                            const response = await fetch('/api/blog/upload-image', {
                              method: 'POST',
                              body: formData,
                              credentials: 'include'
                            });
                            const data = await response.json();
                            if (data.url) {
                              setFeaturedImageUrl(data.url);
                              toast({ title: "Uploaded!", description: "Feature image uploaded successfully" });
                            }
                          } catch (error) {
                            toast({ title: "Error", description: "Failed to upload image", variant: "destructive" });
                          }
                        }}
                        className="bg-[#23282d] border-[#3c4043] text-white flex-1"
                        data-testid="input-feature-image"
                      />
                      {featuredImageUrl && (
                        <Badge className="bg-green-600 text-white">Uploaded</Badge>
                      )}
                    </div>
                    {featuredImageUrl && (
                      <div className="mt-2 p-2 bg-[#23282d] rounded text-xs text-[#8c8f91] break-all">
                        {featuredImageUrl}
                      </div>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label className="text-sm">Title</Label>
                      <Input
                        placeholder="Blog post title..."
                        value={quickGenTopic}
                        onChange={(e) => setQuickGenTopic(e.target.value)}
                        className="bg-[#32373c] border-[#3c4043] text-white"
                        data-testid="input-optimize-title"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm">Focus Keyphrase</Label>
                      <Input
                        placeholder="e.g., laundromat investment"
                        value={focusKeyphrase}
                        onChange={(e) => setFocusKeyphrase(e.target.value)}
                        className="bg-[#32373c] border-[#3c4043] text-white"
                        data-testid="input-optimize-keyphrase"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label className="text-sm">Category</Label>
                    <Select value={quickGenCategory} onValueChange={setQuickGenCategory}>
                      <SelectTrigger className="bg-[#32373c] border-[#3c4043] text-white" data-testid="select-optimize-category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#1d2327] border-[#3c4043]">
                        {BLOG_CATEGORIES.map(cat => (
                          <SelectItem key={cat} value={cat} className="text-[#c3c4c7] hover:text-white focus:text-white focus:bg-[#32373c]">
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label className="text-sm">Content to Optimize</Label>
                    <Textarea
                      placeholder="Paste your blog content here..."
                      value={generatedContent}
                      onChange={(e) => setGeneratedContent(e.target.value)}
                      className="bg-[#32373c] border-[#3c4043] text-white min-h-[100px]"
                      data-testid="textarea-optimize-content"
                    />
                  </div>
                  
                  <Button
                    onClick={() => fullSeoOptimizeMutation.mutate({
                      content: generatedContent,
                      title: quickGenTopic,
                      focusKeyphrase: focusKeyphrase,
                      category: quickGenCategory,
                      featuredImageUrl: featuredImageUrl
                    })}
                    disabled={!generatedContent || !quickGenTopic || fullSeoOptimizeMutation.isPending}
                    className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white gap-2 font-semibold"
                    data-testid="button-full-seo-optimize"
                  >
                    {fullSeoOptimizeMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Optimizing All SEO Fields...
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4" />
                        One-Click Full SEO Optimization
                      </>
                    )}
                  </Button>
                  
                  {fullSeoOptimizeMutation.data && (
                    <div className="space-y-3 mt-3">
                      <div className="flex items-center justify-between p-3 bg-[#32373c] rounded-lg">
                        <span className="text-sm text-white">SEO Score</span>
                        <Badge className={`${
                          fullSeoOptimizeMutation.data.seoScore >= 85 ? 'bg-green-500' :
                          fullSeoOptimizeMutation.data.seoScore >= 70 ? 'bg-lime-500' :
                          fullSeoOptimizeMutation.data.seoScore >= 55 ? 'bg-amber-500' :
                          'bg-red-500'
                        } text-white`}>
                          {fullSeoOptimizeMutation.data.seoScore}/100
                        </Badge>
                      </div>
                      
                      <ScrollArea className="h-[200px] rounded border border-[#3c4043] p-3">
                        <div className="space-y-3">
                          {/* Meta Title */}
                          <div className="p-2 bg-[#23282d] rounded">
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-[#8c8f91]">Meta Title</span>
                              <Button size="sm" variant="ghost" className="h-6 px-2" onClick={() => {
                                navigator.clipboard.writeText(fullSeoOptimizeMutation.data.optimized.metaTitle);
                                toast({ title: "Copied!" });
                              }}><Copy className="w-3 h-3" /></Button>
                            </div>
                            <p className="text-sm text-white mt-1">{fullSeoOptimizeMutation.data.optimized.metaTitle}</p>
                          </div>
                          
                          {/* Meta Description */}
                          <div className="p-2 bg-[#23282d] rounded">
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-[#8c8f91]">Meta Description</span>
                              <Button size="sm" variant="ghost" className="h-6 px-2" onClick={() => {
                                navigator.clipboard.writeText(fullSeoOptimizeMutation.data.optimized.metaDescription);
                                toast({ title: "Copied!" });
                              }}><Copy className="w-3 h-3" /></Button>
                            </div>
                            <p className="text-sm text-white mt-1">{fullSeoOptimizeMutation.data.optimized.metaDescription}</p>
                          </div>
                          
                          {/* Slug */}
                          <div className="p-2 bg-[#23282d] rounded">
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-[#8c8f91]">URL Slug</span>
                              <Button size="sm" variant="ghost" className="h-6 px-2" onClick={() => {
                                navigator.clipboard.writeText(fullSeoOptimizeMutation.data.optimized.slug);
                                toast({ title: "Copied!" });
                              }}><Copy className="w-3 h-3" /></Button>
                            </div>
                            <p className="text-sm text-amber-400 mt-1">/blog/{fullSeoOptimizeMutation.data.optimized.slug}</p>
                          </div>
                          
                          {/* Alt Text */}
                          <div className="p-2 bg-[#23282d] rounded">
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-[#8c8f91]">Image Alt Text</span>
                              <Button size="sm" variant="ghost" className="h-6 px-2" onClick={() => {
                                navigator.clipboard.writeText(fullSeoOptimizeMutation.data.optimized.featuredImageAlt);
                                toast({ title: "Copied!" });
                              }}><Copy className="w-3 h-3" /></Button>
                            </div>
                            <p className="text-sm text-white mt-1">{fullSeoOptimizeMutation.data.optimized.featuredImageAlt}</p>
                          </div>
                          
                          {/* Canonical URL */}
                          <div className="p-2 bg-[#23282d] rounded">
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-[#8c8f91]">Canonical URL</span>
                              <Button size="sm" variant="ghost" className="h-6 px-2" onClick={() => {
                                navigator.clipboard.writeText(`https://washbizhub.com${fullSeoOptimizeMutation.data.optimized.canonicalUrl}`);
                                toast({ title: "Copied!" });
                              }}><Copy className="w-3 h-3" /></Button>
                            </div>
                            <p className="text-sm text-blue-400 mt-1">https://washbizhub.com{fullSeoOptimizeMutation.data.optimized.canonicalUrl}</p>
                          </div>
                          
                          {/* Breadcrumb */}
                          <div className="p-2 bg-[#23282d] rounded">
                            <span className="text-xs text-[#8c8f91]">Breadcrumb Navigation</span>
                            <div className="flex items-center gap-1 mt-1 text-sm text-white flex-wrap">
                              {fullSeoOptimizeMutation.data.optimized.breadcrumb.map((item: any, i: number) => (
                                <span key={i} className="flex items-center gap-1">
                                  {i > 0 && <span className="text-[#8c8f91]">/</span>}
                                  <span className={i === fullSeoOptimizeMutation.data.optimized.breadcrumb.length - 1 ? 'text-amber-400' : ''}>{item.name}</span>
                                </span>
                              ))}
                            </div>
                          </div>
                          
                          {/* Keywords */}
                          <div className="p-2 bg-[#23282d] rounded">
                            <span className="text-xs text-[#8c8f91]">Focus Keywords</span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {fullSeoOptimizeMutation.data.optimized.keywords.map((kw: string, i: number) => (
                                <Badge key={i} className="bg-blue-600 text-white text-xs">{kw}</Badge>
                              ))}
                            </div>
                          </div>
                        </div>
                      </ScrollArea>
                      
                      {fullSeoOptimizeMutation.data.appliedFixes?.length > 0 && (
                        <div className="p-3 bg-[#32373c] rounded-lg">
                          <h5 className="text-sm font-semibold text-white mb-2">{fullSeoOptimizeMutation.data.appliedFixes.length} Optimizations Applied:</h5>
                          <ul className="grid grid-cols-2 gap-1">
                            {fullSeoOptimizeMutation.data.appliedFixes.map((fix: string, i: number) => (
                              <li key={i} className="text-xs text-green-400 flex items-center gap-1">
                                <CheckCircle className="w-3 h-3 flex-shrink-0" />
                                {fix}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      
                      <Button
                        onClick={() => {
                          const schemaJson = JSON.stringify(fullSeoOptimizeMutation.data.optimized.schemaMarkup, null, 2);
                          navigator.clipboard.writeText(`<script type="application/ld+json">\n${schemaJson}\n</script>`);
                          toast({ title: "Copied!", description: "Schema.org JSON-LD copied" });
                        }}
                        variant="outline"
                        className="w-full border-[#3c4043] text-white gap-2"
                        data-testid="button-copy-schema"
                      >
                        <Copy className="w-4 h-4" />
                        Copy Schema.org Markup
                      </Button>
                    </div>
                  )}
                </TabsContent>

                {/* Keywords Research Tab */}
                <TabsContent value="keywords" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label className="text-sm">Research Topic</Label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="e.g., laundromat financing"
                        value={quickGenTopic}
                        onChange={(e) => setQuickGenTopic(e.target.value)}
                        className="bg-[#32373c] border-[#3c4043] text-white flex-1"
                        data-testid="input-keyword-research"
                      />
                      <Button
                        onClick={() => keywordResearchMutation.mutate(quickGenTopic)}
                        disabled={!quickGenTopic || keywordResearchMutation.isPending}
                        className="bg-blue-500 hover:bg-blue-600 text-white gap-2"
                        data-testid="button-keyword-research"
                      >
                        {keywordResearchMutation.isPending ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Search className="w-4 h-4" />
                        )}
                        Research
                      </Button>
                    </div>
                  </div>
                  
                  {keywordResults && (
                    <ScrollArea className="h-[300px] rounded border border-[#3c4043] p-3">
                      <div className="space-y-4">
                        {keywordResults.primaryKeywords?.length > 0 && (
                          <div>
                            <h4 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
                              <Target className="w-4 h-4 text-amber-400" />
                              Primary Keywords
                            </h4>
                            <div className="flex flex-wrap gap-2">
                              {keywordResults.primaryKeywords.map((kw: any, i: number) => (
                                <Badge 
                                  key={i} 
                                  className={`cursor-pointer ${kw.searchVolume === 'high' ? 'bg-green-600' : kw.searchVolume === 'medium' ? 'bg-amber-600' : 'bg-gray-600'}`}
                                  onClick={() => {
                                    setQuickGenTopic(kw.keyword);
                                    navigator.clipboard.writeText(kw.keyword);
                                    toast({ title: "Copied!", description: kw.keyword });
                                  }}
                                  data-testid={`badge-keyword-primary-${i}`}
                                >
                                  {kw.keyword}
                                  <span className="ml-1 opacity-70">({kw.searchVolume})</span>
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {keywordResults.longTailKeywords?.length > 0 && (
                          <div>
                            <h4 className="text-sm font-semibold text-white mb-2">Long-Tail Keywords</h4>
                            <div className="flex flex-wrap gap-2">
                              {keywordResults.longTailKeywords.map((kw: any, i: number) => (
                                <Badge 
                                  key={i} 
                                  variant="outline" 
                                  className="cursor-pointer text-[#c3c4c7] border-[#3c4043]"
                                  onClick={() => {
                                    setQuickGenTopic(kw.keyword);
                                    navigator.clipboard.writeText(kw.keyword);
                                  }}
                                  data-testid={`badge-keyword-longtail-${i}`}
                                >
                                  {kw.keyword}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        {keywordResults.questionKeywords?.length > 0 && (
                          <div>
                            <h4 className="text-sm font-semibold text-white mb-2">Question Keywords (AEO)</h4>
                            <div className="space-y-1">
                              {keywordResults.questionKeywords.map((kw: any, i: number) => (
                                <div 
                                  key={i} 
                                  className="text-sm p-2 bg-[#32373c] rounded cursor-pointer hover:bg-[#3c4043]"
                                  onClick={() => {
                                    setQuickGenTopic(kw.keyword);
                                    navigator.clipboard.writeText(kw.keyword);
                                  }}
                                  data-testid={`text-keyword-question-${i}`}
                                >
                                  {kw.keyword}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </ScrollArea>
                  )}
                </TabsContent>

                {/* Content Polish Tab */}
                <TabsContent value="polish" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm">Polish Mode</Label>
                      <Select value={polishMode} onValueChange={(v: any) => setPolishMode(v)}>
                        <SelectTrigger className="w-40 h-8 bg-[#32373c] border-[#3c4043] text-white text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-[#1d2327] border-[#3c4043]">
                          <SelectItem value="professional" className="text-[#c3c4c7]">Professional</SelectItem>
                          <SelectItem value="conversational" className="text-[#c3c4c7]">Conversational</SelectItem>
                          <SelectItem value="concise" className="text-[#c3c4c7]">Concise</SelectItem>
                          <SelectItem value="seo" className="text-[#c3c4c7]">SEO Optimized</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Textarea
                      placeholder="Paste your content here to polish it with AI..."
                      value={generatedContent}
                      onChange={(e) => setGeneratedContent(e.target.value)}
                      className="bg-[#32373c] border-[#3c4043] text-white min-h-[200px]"
                      data-testid="textarea-polish-content"
                    />
                  </div>
                  <Button
                    onClick={() => polishMutation.mutate({ content: generatedContent, mode: polishMode })}
                    disabled={!generatedContent || polishMutation.isPending}
                    className="w-full bg-purple-500 hover:bg-purple-600 text-white gap-2"
                    data-testid="button-polish-content"
                  >
                    {polishMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Polishing...
                      </>
                    ) : (
                      <>
                        <Pencil className="w-4 h-4" />
                        Polish Content
                      </>
                    )}
                  </Button>
                </TabsContent>

                {/* E-E-A-T Tab */}
                <TabsContent value="eat" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label className="text-sm">Title</Label>
                    <Input
                      placeholder="Enter blog title..."
                      value={generatedTitle}
                      onChange={(e) => setGeneratedTitle(e.target.value)}
                      className="bg-[#32373c] border-[#3c4043] text-white"
                      data-testid="input-eat-title"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm">Content to Analyze</Label>
                    <Textarea
                      placeholder="Paste content for E-E-A-T analysis..."
                      value={generatedContent}
                      onChange={(e) => setGeneratedContent(e.target.value)}
                      className="bg-[#32373c] border-[#3c4043] text-white min-h-[150px]"
                      data-testid="textarea-eat-content"
                    />
                  </div>
                  <Button
                    onClick={() => eatScoreMutation.mutate({ content: generatedContent, title: generatedTitle })}
                    disabled={!generatedContent || eatScoreMutation.isPending}
                    className="w-full bg-green-500 hover:bg-green-600 text-white gap-2"
                    data-testid="button-eat-analyze"
                  >
                    {eatScoreMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Award className="w-4 h-4" />
                        Analyze E-E-A-T Quality
                      </>
                    )}
                  </Button>
                  
                  {eatResults && (
                    <div className="mt-4 p-4 bg-[#32373c] rounded-lg space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold text-white">Overall Score</span>
                        <span className={`text-2xl font-bold ${eatResults.overallScore >= 70 ? 'text-green-400' : eatResults.overallScore >= 50 ? 'text-amber-400' : 'text-red-400'}`}>
                          {eatResults.overallScore}/100
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        {Object.entries(eatResults.scores || {}).map(([key, data]: [string, any]) => (
                          <div key={key} className="p-2 bg-[#1d2327] rounded">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs text-[#8c8f91] capitalize">{key}</span>
                              <span className="text-sm font-semibold text-white">{data.score}/25</span>
                            </div>
                            <Progress value={(data.score / 25) * 100} className="h-1" />
                          </div>
                        ))}
                      </div>
                      {eatResults.improvements?.length > 0 && (
                        <div className="mt-3">
                          <h4 className="text-sm font-semibold text-white mb-2">Improvements</h4>
                          <ul className="space-y-1">
                            {eatResults.improvements.slice(0, 5).map((imp: string, i: number) => (
                              <li key={i} className="text-xs text-[#c3c4c7] flex items-start gap-2">
                                <AlertCircle className="w-3 h-3 text-amber-400 mt-0.5 flex-shrink-0" />
                                {imp}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </TabsContent>

                {/* Internal Links Tab */}
                <TabsContent value="links" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label className="text-sm">Content to Find Links For</Label>
                    <Textarea
                      placeholder="Paste content to find relevant internal links..."
                      value={generatedContent}
                      onChange={(e) => setGeneratedContent(e.target.value)}
                      className="bg-[#32373c] border-[#3c4043] text-white min-h-[150px]"
                      data-testid="textarea-links-content"
                    />
                  </div>
                  <Button
                    onClick={() => internalLinksMutation.mutate(generatedContent)}
                    disabled={!generatedContent || internalLinksMutation.isPending}
                    className="w-full bg-cyan-500 hover:bg-cyan-600 text-white gap-2"
                    data-testid="button-find-links"
                  >
                    {internalLinksMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Finding Links...
                      </>
                    ) : (
                      <>
                        <Link2 className="w-4 h-4" />
                        Suggest Internal Links
                      </>
                    )}
                  </Button>
                  
                  {internalLinkResults && (
                    <ScrollArea className="h-[220px] rounded border border-[#3c4043] p-3 mt-2">
                      <div className="space-y-4">
                        {internalLinkResults.blogLinks?.length > 0 && (
                          <div>
                            <h4 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
                              <FileText className="w-4 h-4 text-blue-400" />
                              Related Blog Posts
                            </h4>
                            <div className="space-y-2">
                              {internalLinkResults.blogLinks.map((link: any, i: number) => (
                                <div key={i} className="p-2 bg-[#32373c] rounded flex items-center justify-between">
                                  <div className="flex-1">
                                    <p className="text-sm text-white">{link.title}</p>
                                    <p className="text-xs text-[#8c8f91]">{link.reason}</p>
                                  </div>
                                  <div className="flex gap-1">
                                    <Button 
                                      size="sm" 
                                      variant="ghost" 
                                      className="h-7 px-2"
                                      onClick={() => {
                                        navigator.clipboard.writeText(`<a href="${link.url}">${link.anchorText}</a>`);
                                        toast({ title: "Copied!", description: "HTML link copied to clipboard" });
                                      }}
                                      data-testid={`button-copy-link-${i}`}
                                    >
                                      <Copy className="w-3 h-3" />
                                    </Button>
                                    <Button 
                                      size="sm" 
                                      variant="ghost" 
                                      className="h-7 px-2"
                                      onClick={() => window.open(link.url, '_blank')}
                                      data-testid={`button-open-link-${i}`}
                                    >
                                      <ExternalLink className="w-3 h-3" />
                                    </Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {internalLinkResults.toolLinks?.length > 0 && (
                          <div>
                            <h4 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
                              <Target className="w-4 h-4 text-amber-400" />
                              Platform Tools to Link
                            </h4>
                            <div className="space-y-2">
                              {internalLinkResults.toolLinks.map((link: any, i: number) => (
                                <div key={i} className="p-2 bg-[#32373c] rounded flex items-center justify-between">
                                  <div className="flex-1">
                                    <p className="text-sm text-white">{link.title}</p>
                                    <p className="text-xs text-[#8c8f91]">{link.reason}</p>
                                  </div>
                                  <Button 
                                    size="sm" 
                                    variant="ghost" 
                                    className="h-7 px-2"
                                    onClick={() => {
                                      navigator.clipboard.writeText(`<a href="${link.url}">${link.anchorText}</a>`);
                                      toast({ title: "Copied!", description: "HTML link copied to clipboard" });
                                    }}
                                    data-testid={`button-copy-tool-link-${i}`}
                                  >
                                    <Copy className="w-3 h-3" />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </ScrollArea>
                  )}
                  
                  {internalLinkResults && (internalLinkResults.blogLinks?.length > 0 || internalLinkResults.toolLinks?.length > 0) && generatedContent && (
                    <Button
                      onClick={() => {
                        const allLinks = [
                          ...(internalLinkResults.blogLinks || []),
                          ...(internalLinkResults.toolLinks || [])
                        ].slice(0, 3); // Max 3 links
                        insertLinksMutation.mutate({ content: generatedContent, links: allLinks });
                      }}
                      disabled={insertLinksMutation.isPending}
                      className="w-full bg-cyan-600 hover:bg-cyan-700 text-white gap-2 mt-3"
                      data-testid="button-insert-all-links"
                    >
                      {insertLinksMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Inserting Links...
                        </>
                      ) : (
                        <>
                          <Link2 className="w-4 h-4" />
                          Insert Links Into Content
                        </>
                      )}
                    </Button>
                  )}
                </TabsContent>
              </Tabs>

              <DialogFooter className="mt-4">
                <Button
                  variant="ghost"
                  onClick={() => setQuickGenOpen(false)}
                  className="text-[#c3c4c7]"
                >
                  Close
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Enhanced SEO Editor Dialog */}
          <Dialog open={seoEditorOpen} onOpenChange={setSeoEditorOpen}>
            <DialogContent className="max-w-2xl max-h-[90vh] bg-[#1d2327] text-[#c3c4c7] border-[#3c4043]">
              <DialogHeader>
                <DialogTitle className="flex items-center justify-between text-white">
                  <div className="flex items-center gap-2">
                    <Globe className="w-5 h-5 text-blue-400" />
                    Page SEO Editor
                  </div>
                  {seoAuditResults && (
                    <div className="flex items-center gap-2">
                      <span className={`text-2xl font-bold ${getOverallGrade(seoAuditResults.overallScore).color}`}>
                        {getOverallGrade(seoAuditResults.overallScore).grade}
                      </span>
                      <span className="text-sm text-[#8c8f91]">{seoAuditResults.overallScore}/100</span>
                    </div>
                  )}
                </DialogTitle>
                <DialogDescription asChild>
                  <div className="flex items-center justify-between text-sm text-[#8c8f91]">
                    <span>Comprehensive SEO editor with focus keyphrase optimization</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs">Mode:</span>
                      <Select value={optimizationMode} onValueChange={(v: "auto" | "manual" | "hybrid") => setOptimizationMode(v)}>
                        <SelectTrigger className="h-6 w-24 bg-[#32373c] border-[#3c4043] text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-[#1d2327] border-[#3c4043]">
                          <SelectItem value="manual" className="text-[#c3c4c7] text-xs">Manual</SelectItem>
                          <SelectItem value="hybrid" className="text-[#c3c4c7] text-xs">Hybrid</SelectItem>
                          <SelectItem value="auto" className="text-[#c3c4c7] text-xs">Auto AI</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </DialogDescription>
              </DialogHeader>
              
              <div className="flex items-center gap-2 text-xs text-[#8c8f91] bg-[#32373c] px-3 py-2 rounded">
                <MapPin className="w-3 h-3" />
                <span className="font-mono flex-1 truncate">{location}</span>
                {optimizationMode !== "manual" && (
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    className="h-6 px-2 text-amber-400 hover:text-amber-300"
                    onClick={() => aiOptimizeMutation.mutate()}
                    disabled={aiOptimizeMutation.isPending || !focusKeyphrase}
                  >
                    {aiOptimizeMutation.isPending ? (
                      <Loader2 className="w-3 h-3 animate-spin mr-1" />
                    ) : (
                      <Sparkles className="w-3 h-3 mr-1" />
                    )}
                    AI Optimize
                  </Button>
                )}
              </div>

              <ScrollArea className="max-h-[50vh]">
                <Tabs value={seoTab} onValueChange={setSeoTab} className="w-full">
                  <TabsList className="w-full grid grid-cols-5 bg-[#32373c]">
                    <TabsTrigger value="basic" className="text-xs data-[state=active]:bg-[#1d2327]" data-testid="tab-seo-basic">
                      <Target className="w-3 h-3 mr-1" />
                      Basic
                    </TabsTrigger>
                    <TabsTrigger value="image" className="text-xs data-[state=active]:bg-[#1d2327]" data-testid="tab-seo-image">
                      <Image className="w-3 h-3 mr-1" />
                      Image
                    </TabsTrigger>
                    <TabsTrigger value="social" className="text-xs data-[state=active]:bg-[#1d2327]" data-testid="tab-seo-social">
                      <Share2 className="w-3 h-3 mr-1" />
                      Social
                    </TabsTrigger>
                    <TabsTrigger value="audit" className="text-xs data-[state=active]:bg-[#1d2327]" data-testid="tab-seo-audit">
                      <Eye className="w-3 h-3 mr-1" />
                      Audit
                    </TabsTrigger>
                    <TabsTrigger value="rank1" className="text-xs data-[state=active]:bg-amber-500 data-[state=active]:text-white" data-testid="tab-seo-rank1">
                      <Award className="w-3 h-3 mr-1" />
                      Rank #1
                    </TabsTrigger>
                  </TabsList>

                  {/* Basic SEO Tab */}
                  <TabsContent value="basic" className="space-y-4 mt-4">
                    <div className="p-3 bg-[#0f1215] rounded-lg border border-[#3c4043]">
                      <Label className="text-sm text-amber-400 flex items-center gap-2 mb-2">
                        <Target className="w-4 h-4" />
                        Focus Keyphrase
                      </Label>
                      <Input
                        placeholder="e.g., laundromat equipment quotes"
                        value={focusKeyphrase}
                        onChange={(e) => setFocusKeyphrase(e.target.value)}
                        className="bg-[#32373c] border-[#3c4043] text-white mb-2"
                        data-testid="input-focus-keyphrase"
                      />
                      <Input
                        placeholder="Secondary keyphrases (comma-separated)"
                        value={secondaryKeyphrases}
                        onChange={(e) => setSecondaryKeyphrases(e.target.value)}
                        className="bg-[#32373c] border-[#3c4043] text-white text-xs"
                        data-testid="input-secondary-keyphrases"
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm">SEO Title</Label>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs ${seoTitle.length >= 50 && seoTitle.length <= 60 ? 'text-green-400' : seoTitle.length > 60 ? 'text-red-400' : 'text-amber-400'}`}>
                            {seoTitle.length}/60
                          </span>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-5 px-2 text-xs text-amber-400 hover:text-amber-300"
                            onClick={() => fixMetaTitleMutation.mutate()}
                            disabled={fixMetaTitleMutation.isPending}
                            data-testid="button-fix-meta-title"
                          >
                            {fixMetaTitleMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
                            Fix
                          </Button>
                        </div>
                      </div>
                      <Input
                        placeholder="Page title for search engines"
                        value={seoTitle}
                        onChange={(e) => setSeoTitle(e.target.value)}
                        className="bg-[#32373c] border-[#3c4043] text-white"
                        data-testid="input-seo-title"
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm">Meta Description</Label>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs ${seoDescription.length >= 150 && seoDescription.length <= 160 ? 'text-green-400' : seoDescription.length > 160 ? 'text-red-400' : 'text-amber-400'}`}>
                            {seoDescription.length}/160
                          </span>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-5 px-2 text-xs text-amber-400 hover:text-amber-300"
                            onClick={() => fixMetaDescMutation.mutate()}
                            disabled={fixMetaDescMutation.isPending}
                            data-testid="button-fix-meta-desc"
                          >
                            {fixMetaDescMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
                            Fix
                          </Button>
                        </div>
                      </div>
                      <Textarea
                        placeholder="Brief description for search results"
                        value={seoDescription}
                        onChange={(e) => setSeoDescription(e.target.value)}
                        className="bg-[#32373c] border-[#3c4043] text-white resize-none"
                        rows={3}
                        data-testid="input-seo-description"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-sm">Keywords</Label>
                      <Input
                        placeholder="keyword1, keyword2, keyword3"
                        value={seoKeywords}
                        onChange={(e) => setSeoKeywords(e.target.value)}
                        className="bg-[#32373c] border-[#3c4043] text-white"
                        data-testid="input-seo-keywords"
                      />
                    </div>

                    <div className="border border-[#3c4043] rounded-lg p-3 bg-[#0f1215]">
                      <p className="text-xs text-[#8c8f91] mb-2">Google Preview</p>
                      <div className="space-y-1">
                        <p className="text-blue-400 text-sm truncate">{seoTitle || "Page Title"}</p>
                        <p className="text-xs text-green-400">washbizhub.com{location}</p>
                        <p className="text-xs text-[#9aa0a6] line-clamp-2">{seoDescription || "Meta description..."}</p>
                      </div>
                    </div>
                  </TabsContent>

                  {/* Image Tab */}
                  <TabsContent value="image" className="space-y-4 mt-4">
                    <div className="space-y-2">
                      <Label className="text-sm flex items-center gap-2">
                        <Image className="w-4 h-4" />
                        Featured Image
                      </Label>
                      
                      <div 
                        className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${
                          imageUploading ? 'border-amber-500 bg-amber-500/10' : 'border-[#3c4043] hover:border-amber-500 hover:bg-[#32373c]'
                        }`}
                        onClick={() => !imageUploading && fileInputRef.current?.click()}
                        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                        onDrop={handleImageDrop}
                        data-testid="dropzone-featured-image"
                      >
                        <input 
                          ref={fileInputRef}
                          type="file" 
                          accept="image/*" 
                          className="hidden"
                          onChange={handleImageSelect}
                        />
                        {imageUploading ? (
                          <div className="flex flex-col items-center gap-2 py-4">
                            <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
                            <p className="text-sm text-amber-400">Uploading image...</p>
                          </div>
                        ) : featuredImageUrl ? (
                          <div className="relative">
                            <img 
                              src={featuredImageUrl} 
                              alt={featuredImageAlt || "Preview"} 
                              className="w-full h-32 object-cover rounded"
                              onError={(e) => (e.currentTarget.src = '')}
                            />
                            <div className="absolute inset-0 bg-black/50 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center rounded">
                              <p className="text-white text-sm">Click or drop to replace</p>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-2 py-4">
                            <Upload className="w-8 h-8 text-[#8c8f91]" />
                            <p className="text-sm text-[#8c8f91]">Drop image here or click to upload</p>
                            <p className="text-xs text-[#6b7280]">Recommended: 1200x630px for social sharing</p>
                          </div>
                        )}
                      </div>
                      
                      <div className="flex gap-2">
                        <Input
                          placeholder="Or paste image URL"
                          value={featuredImageUrl}
                          onChange={(e) => setFeaturedImageUrl(e.target.value)}
                          className="bg-[#32373c] border-[#3c4043] text-white flex-1"
                          data-testid="input-featured-image-url"
                        />
                        {featuredImageUrl && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="text-red-400 hover:text-red-300"
                            onClick={() => { setFeaturedImageUrl(''); setFeaturedImageAlt(''); }}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm">Image Alt Text</Label>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-5 px-2 text-xs text-amber-400 hover:text-amber-300"
                          onClick={() => fixAltTextMutation.mutate()}
                          disabled={fixAltTextMutation.isPending}
                          data-testid="button-fix-alt-text"
                        >
                          {fixAltTextMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
                          AI Generate
                        </Button>
                      </div>
                      <Input
                        placeholder="Descriptive alt text for accessibility"
                        value={featuredImageAlt}
                        onChange={(e) => setFeaturedImageAlt(e.target.value)}
                        className="bg-[#32373c] border-[#3c4043] text-white"
                        data-testid="input-featured-image-alt"
                      />
                      {focusKeyphrase && !featuredImageAlt.toLowerCase().includes(focusKeyphrase.toLowerCase()) && (
                        <p className="text-xs text-amber-400 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          Consider including focus keyphrase in alt text
                        </p>
                      )}
                      {focusKeyphrase && featuredImageAlt.toLowerCase().includes(focusKeyphrase.toLowerCase()) && (
                        <p className="text-xs text-green-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Focus keyphrase found in alt text
                        </p>
                      )}
                    </div>

                    {/* AI Image Generation */}
                    <div className="p-3 bg-[#0f1215] rounded-lg border border-[#3c4043] mt-4">
                      <Label className="text-sm text-amber-400 flex items-center gap-2 mb-2">
                        <Sparkles className="w-4 h-4" />
                        AI Image Generator
                      </Label>
                      <div className="flex gap-2">
                        <Input
                          placeholder="Describe the image you want..."
                          value={aiImagePrompt}
                          onChange={(e) => setAiImagePrompt(e.target.value)}
                          className="bg-[#32373c] border-[#3c4043] text-white flex-1 text-xs"
                          data-testid="input-ai-image-prompt"
                        />
                        <Button
                          size="sm"
                          className="bg-amber-500 hover:bg-amber-600 text-white"
                          onClick={() => generateAiImageMutation.mutate(aiImagePrompt)}
                          disabled={aiImageGenerating || !aiImagePrompt.trim()}
                          data-testid="button-generate-ai-image"
                        >
                          {aiImageGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                        </Button>
                      </div>
                      <p className="text-xs text-[#8c8f91] mt-1">Generate a unique AI image for your blog</p>
                    </div>
                  </TabsContent>

                  {/* Social Tab */}
                  <TabsContent value="social" className="space-y-4 mt-4">
                    <div className="p-3 bg-[#0f1215] rounded-lg border border-[#3c4043]">
                      <p className="text-sm text-blue-400 flex items-center gap-2 mb-3">
                        <Share2 className="w-4 h-4" />
                        Open Graph (Facebook, LinkedIn)
                      </p>
                      <div className="space-y-3">
                        <Input
                          placeholder="OG Title (defaults to SEO title)"
                          value={ogTitle}
                          onChange={(e) => setOgTitle(e.target.value)}
                          className="bg-[#32373c] border-[#3c4043] text-white text-xs"
                        />
                        <Textarea
                          placeholder="OG Description (defaults to meta description)"
                          value={ogDescription}
                          onChange={(e) => setOgDescription(e.target.value)}
                          className="bg-[#32373c] border-[#3c4043] text-white resize-none text-xs"
                          rows={2}
                        />
                        <Input
                          placeholder="OG Image URL (1200x630 recommended)"
                          value={ogImageUrl}
                          onChange={(e) => setOgImageUrl(e.target.value)}
                          className="bg-[#32373c] border-[#3c4043] text-white text-xs"
                        />
                      </div>
                    </div>

                    <div className="p-3 bg-[#0f1215] rounded-lg border border-[#3c4043]">
                      <p className="text-sm text-sky-400 flex items-center gap-2 mb-3">
                        <Twitter className="w-4 h-4" />
                        Twitter Card
                      </p>
                      <div className="space-y-3">
                        <Select value={twitterCardType} onValueChange={setTwitterCardType}>
                          <SelectTrigger className="bg-[#32373c] border-[#3c4043] text-xs">
                            <SelectValue placeholder="Card Type" />
                          </SelectTrigger>
                          <SelectContent className="bg-[#1d2327] border-[#3c4043]">
                            <SelectItem value="summary_large_image" className="text-[#c3c4c7] text-xs">Large Image</SelectItem>
                            <SelectItem value="summary" className="text-[#c3c4c7] text-xs">Summary</SelectItem>
                          </SelectContent>
                        </Select>
                        <Input
                          placeholder="Twitter Title (defaults to OG title)"
                          value={twitterTitle}
                          onChange={(e) => setTwitterTitle(e.target.value)}
                          className="bg-[#32373c] border-[#3c4043] text-white text-xs"
                        />
                        <Textarea
                          placeholder="Twitter Description"
                          value={twitterDescription}
                          onChange={(e) => setTwitterDescription(e.target.value)}
                          className="bg-[#32373c] border-[#3c4043] text-white resize-none text-xs"
                          rows={2}
                        />
                        <Input
                          placeholder="Twitter Image URL"
                          value={twitterImageUrl}
                          onChange={(e) => setTwitterImageUrl(e.target.value)}
                          className="bg-[#32373c] border-[#3c4043] text-white text-xs"
                        />
                      </div>
                    </div>
                  </TabsContent>

                  {/* Audit Tab */}
                  <TabsContent value="audit" className="space-y-4 mt-4">
                    <div className="flex items-center justify-between gap-2">
                      <Button
                        onClick={runQuickAudit}
                        disabled={seoAuditStatus === "loading"}
                        className="bg-amber-500 hover:bg-amber-600 text-white gap-2"
                        data-testid="button-run-audit"
                      >
                        {seoAuditStatus === "loading" ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Zap className="w-4 h-4" />
                        )}
                        Audit
                      </Button>
                      <Button
                        onClick={() => perfectAllMutation.mutate()}
                        disabled={perfectAllMutation.isPending}
                        className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white gap-2"
                        data-testid="button-perfect-all"
                      >
                        {perfectAllMutation.isPending ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Sparkles className="w-4 h-4" />
                        )}
                        Perfect All
                      </Button>
                      {seoAuditResults && (
                        <div className="text-right">
                          <div className={`text-3xl font-bold ${getOverallGrade(seoAuditResults.overallScore).color}`}>
                            {seoAuditResults.overallScore}
                            <span className="text-sm text-[#8c8f91]">/100</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {seoAuditResults && (
                      <>
                        <div className="grid grid-cols-5 gap-2">
                          <div className="text-center p-2 bg-[#0f1215] rounded cursor-pointer hover:bg-[#1a1d21] transition-colors" onClick={() => seoAuditResults.titleScore < 25 && fixMetaTitleMutation.mutate()}>
                            <div className={`text-lg font-bold ${getScoreColor(seoAuditResults.titleScore, 25)}`}>
                              {seoAuditResults.titleScore}
                            </div>
                            <div className="text-xs text-[#8c8f91]">Title</div>
                            {seoAuditResults.titleScore < 25 && (
                              <div className="text-[10px] text-amber-400 mt-1">
                                {fixMetaTitleMutation.isPending ? "Fixing..." : "Click to fix"}
                              </div>
                            )}
                          </div>
                          <div className="text-center p-2 bg-[#0f1215] rounded cursor-pointer hover:bg-[#1a1d21] transition-colors" onClick={() => seoAuditResults.descriptionScore < 25 && fixMetaDescMutation.mutate()}>
                            <div className={`text-lg font-bold ${getScoreColor(seoAuditResults.descriptionScore, 25)}`}>
                              {seoAuditResults.descriptionScore}
                            </div>
                            <div className="text-xs text-[#8c8f91]">Desc</div>
                            {seoAuditResults.descriptionScore < 25 && (
                              <div className="text-[10px] text-amber-400 mt-1">
                                {fixMetaDescMutation.isPending ? "Fixing..." : "Click to fix"}
                              </div>
                            )}
                          </div>
                          <div className="text-center p-2 bg-[#0f1215] rounded">
                            <div className={`text-lg font-bold ${getScoreColor(seoAuditResults.keyphraseScore, 25)}`}>
                              {seoAuditResults.keyphraseScore}
                            </div>
                            <div className="text-xs text-[#8c8f91]">Key</div>
                          </div>
                          <div className="text-center p-2 bg-[#0f1215] rounded cursor-pointer hover:bg-[#1a1d21] transition-colors" onClick={() => seoAuditResults.imageScore < 15 && fixAltTextMutation.mutate()}>
                            <div className={`text-lg font-bold ${getScoreColor(seoAuditResults.imageScore, 15)}`}>
                              {seoAuditResults.imageScore}
                            </div>
                            <div className="text-xs text-[#8c8f91]">Image</div>
                            {seoAuditResults.imageScore < 15 && (
                              <div className="text-[10px] text-amber-400 mt-1">
                                {fixAltTextMutation.isPending ? "Fixing..." : "Click to fix"}
                              </div>
                            )}
                          </div>
                          <div className="text-center p-2 bg-[#0f1215] rounded">
                            <div className={`text-lg font-bold ${getScoreColor(seoAuditResults.socialScore, 10)}`}>
                              {seoAuditResults.socialScore}
                            </div>
                            <div className="text-xs text-[#8c8f91]">Social</div>
                          </div>
                        </div>

                        {/* Quick Fix Buttons */}
                        <div className="flex flex-wrap gap-2 pt-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs h-7 border-amber-500/50 text-amber-400 hover:bg-amber-500/20"
                            onClick={() => addInternalLinksMutation.mutate()}
                            disabled={addInternalLinksMutation.isPending || !generatedContent}
                            data-testid="button-add-links"
                          >
                            {addInternalLinksMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Link2 className="w-3 h-3 mr-1" />}
                            Add Links
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs h-7 border-blue-500/50 text-blue-400 hover:bg-blue-500/20"
                            onClick={() => addFaqMutation.mutate()}
                            disabled={addFaqMutation.isPending}
                            data-testid="button-add-faq"
                          >
                            {addFaqMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <FileCheck className="w-3 h-3 mr-1" />}
                            Add FAQ
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs h-7 border-purple-500/50 text-purple-400 hover:bg-purple-500/20"
                            onClick={() => addLarrysTakeMutation.mutate()}
                            disabled={addLarrysTakeMutation.isPending}
                            data-testid="button-add-larrys-take"
                          >
                            {addLarrysTakeMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Award className="w-3 h-3 mr-1" />}
                            Larry's Take
                          </Button>
                        </div>

                        <div className="border border-[#3c4043] rounded-lg p-3 bg-[#0f1215] max-h-48 overflow-y-auto">
                          <p className="text-xs text-[#8c8f91] mb-2">Audit Results</p>
                          <ul className="space-y-1">
                            {seoAuditResults.issues.map((issue, idx) => (
                              <li key={idx} className="text-xs text-[#c3c4c7] flex items-start gap-2">
                                <span className="mt-0.5 flex-shrink-0">
                                  {issue.type === "success" ? (
                                    <CheckCircle2 className="w-3 h-3 text-green-400" />
                                  ) : issue.type === "error" ? (
                                    <AlertCircle className="w-3 h-3 text-red-400" />
                                  ) : (
                                    <AlertTriangle className="w-3 h-3 text-amber-400" />
                                  )}
                                </span>
                                {issue.message}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </>
                    )}

                    {!seoAuditResults && (
                      <div className="text-center py-8 text-[#8c8f91]">
                        <Eye className="w-12 h-12 mx-auto mb-3 opacity-50" />
                        <p>Run an audit to see detailed SEO analysis</p>
                      </div>
                    )}
                  </TabsContent>

                  {/* Rank #1 Suite Tab */}
                  <TabsContent value="rank1" className="space-y-4 mt-4">
                    <div className="p-3 bg-gradient-to-r from-amber-900/30 to-orange-900/30 border border-amber-600/40 rounded-lg">
                      <h4 className="text-sm font-semibold text-amber-400 mb-1 flex items-center gap-2">
                        <Award className="w-4 h-4" />
                        Rank #1 Command Center
                      </h4>
                      <p className="text-xs text-[#8c8f91]">
                        SERP research, Web Vitals, content gaps, schema markup, and instant indexing.
                      </p>
                    </div>

                    {/* Action Buttons Grid */}
                    <div className="grid grid-cols-3 gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-auto py-2 flex-col gap-1 border-blue-500/50 text-blue-400 hover:bg-blue-500/20"
                        onClick={() => serpKeywordMutation.mutate(focusKeyphrase || "laundromat")}
                        disabled={serpKeywordMutation.isPending}
                        data-testid="button-serp-research"
                      >
                        {serpKeywordMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                        <span className="text-[10px]">SERP Keywords</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-auto py-2 flex-col gap-1 border-green-500/50 text-green-400 hover:bg-green-500/20"
                        onClick={() => webVitalsMutation.mutate()}
                        disabled={webVitalsMutation.isPending}
                        data-testid="button-web-vitals"
                      >
                        {webVitalsMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                        <span className="text-[10px]">Web Vitals</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-auto py-2 flex-col gap-1 border-purple-500/50 text-purple-400 hover:bg-purple-500/20"
                        onClick={() => contentGapMutation.mutate(focusKeyphrase || "laundromat business")}
                        disabled={contentGapMutation.isPending}
                        data-testid="button-content-gaps"
                      >
                        {contentGapMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <TrendingUp className="w-4 h-4" />}
                        <span className="text-[10px]">Content Gaps</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-auto py-2 flex-col gap-1 border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/20"
                        onClick={() => schemaMarkupMutation.mutate()}
                        disabled={schemaMarkupMutation.isPending}
                        data-testid="button-schema-markup"
                      >
                        {schemaMarkupMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileCheck className="w-4 h-4" />}
                        <span className="text-[10px]">Schema</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-auto py-2 flex-col gap-1 border-orange-500/50 text-orange-400 hover:bg-orange-500/20"
                        onClick={() => competitorMutation.mutate(focusKeyphrase || "laundromat")}
                        disabled={competitorMutation.isPending}
                        data-testid="button-competitors"
                      >
                        {competitorMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4" />}
                        <span className="text-[10px]">Competitors</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-auto py-2 flex-col gap-1 border-amber-500/50 text-amber-400 hover:bg-amber-500/20"
                        onClick={() => pageLinksMutation.mutate()}
                        disabled={pageLinksMutation.isPending}
                        data-testid="button-internal-links"
                      >
                        {pageLinksMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
                        <span className="text-[10px]">Internal Links</span>
                      </Button>
                    </div>

                    {/* Index Now Button - Prominent */}
                    <Button
                      className="w-full bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white gap-2"
                      onClick={() => indexNowMutation.mutate()}
                      disabled={indexNowMutation.isPending}
                      data-testid="button-index-now-full"
                    >
                      {indexNowMutation.isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Globe className="w-4 h-4" />
                      )}
                      Index This Page Now (Bing, Yandex, Google)
                    </Button>

                    {/* Results Display */}
                    {serpKeywords && (
                      <div className="p-3 bg-[#0f1215] rounded-lg border border-blue-500/30">
                        <h5 className="text-xs font-semibold text-blue-400 mb-2">Live SERP Keywords</h5>
                        <div className="space-y-1 text-xs text-[#c3c4c7]">
                          {serpKeywords.autocomplete?.slice(0, 5).map((kw: string, i: number) => (
                            <div key={i} className="flex items-center gap-2">
                              <Search className="w-3 h-3 text-blue-400" />
                              <span className="cursor-pointer hover:text-blue-400" onClick={() => setFocusKeyphrase(kw)}>{kw}</span>
                            </div>
                          ))}
                          {serpKeywords.peopleAlsoAsk?.slice(0, 3).map((q: any, i: number) => (
                            <div key={`paa-${i}`} className="flex items-center gap-2 text-amber-400">
                              <Target className="w-3 h-3" />
                              <span>{typeof q === 'string' ? q : q.question}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {webVitals && (
                      <div className="p-3 bg-[#0f1215] rounded-lg border border-green-500/30">
                        <h5 className="text-xs font-semibold text-green-400 mb-2">Core Web Vitals</h5>
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div>
                            <div className={`text-lg font-bold ${(webVitals.scores?.performance || 0) >= 90 ? 'text-green-400' : (webVitals.scores?.performance || 0) >= 50 ? 'text-amber-400' : 'text-red-400'}`}>
                              {webVitals.scores?.performance || 0}
                            </div>
                            <div className="text-[10px] text-[#8c8f91]">Performance</div>
                          </div>
                          <div>
                            <div className={`text-lg font-bold ${(webVitals.scores?.seo || 0) >= 90 ? 'text-green-400' : 'text-amber-400'}`}>
                              {webVitals.scores?.seo || 0}
                            </div>
                            <div className="text-[10px] text-[#8c8f91]">SEO</div>
                          </div>
                          <div>
                            <div className={`text-lg font-bold ${(webVitals.scores?.accessibility || 0) >= 90 ? 'text-green-400' : 'text-amber-400'}`}>
                              {webVitals.scores?.accessibility || 0}
                            </div>
                            <div className="text-[10px] text-[#8c8f91]">Access</div>
                          </div>
                        </div>
                        <div className="mt-2 text-[10px] text-[#8c8f91]">
                          LCP: {webVitals.coreWebVitals?.lcp || 'N/A'} | CLS: {webVitals.coreWebVitals?.cls || 'N/A'}
                        </div>
                      </div>
                    )}

                    {contentGaps && (
                      <div className="p-3 bg-[#0f1215] rounded-lg border border-purple-500/30">
                        <h5 className="text-xs font-semibold text-purple-400 mb-2">Content Gaps to Rank #1</h5>
                        <div className="space-y-1 text-xs">
                          {contentGaps.gaps?.slice(0, 5).map((gap: any, i: number) => (
                            <div key={i} className="flex items-center justify-between">
                              <span className="text-[#c3c4c7]">{gap.topic}</span>
                              <Badge variant="outline" className={`text-[10px] ${gap.priority > 7 ? 'border-green-500 text-green-400' : 'border-amber-500 text-amber-400'}`}>
                                P{gap.priority}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {schemaMarkup && (
                      <div className="p-3 bg-[#0f1215] rounded-lg border border-cyan-500/30">
                        <h5 className="text-xs font-semibold text-cyan-400 mb-2 flex items-center justify-between">
                          Schema Markup
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-5 px-2 text-[10px] text-cyan-400"
                            onClick={() => {
                              navigator.clipboard.writeText(schemaMarkup.htmlSnippet || '');
                              toast({ title: "Copied!", description: "Schema copied to clipboard" });
                            }}
                          >
                            <Copy className="w-3 h-3 mr-1" /> Copy
                          </Button>
                        </h5>
                        <pre className="text-[10px] text-[#8c8f91] overflow-x-auto max-h-20">
                          {JSON.stringify(schemaMarkup.schemas?.[0], null, 2)?.substring(0, 300)}...
                        </pre>
                      </div>
                    )}

                    {competitorData && (
                      <div className="p-3 bg-[#0f1215] rounded-lg border border-orange-500/30">
                        <h5 className="text-xs font-semibold text-orange-400 mb-2">Top Competitors</h5>
                        <div className="space-y-1 text-xs">
                          {competitorData.competitors?.slice(0, 5).map((comp: any, i: number) => (
                            <div key={i} className="flex items-center gap-2">
                              <Badge variant="outline" className="text-[10px] w-5 h-5 flex items-center justify-center border-orange-500">
                                {comp.position || i + 1}
                              </Badge>
                              <span className="text-[#c3c4c7] truncate flex-1">{comp.title || comp.name}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </ScrollArea>

              <DialogFooter className="flex gap-2 sm:gap-2 border-t border-[#3c4043] pt-4">
                <Button
                  variant="ghost"
                  onClick={() => setSeoEditorOpen(false)}
                  className="text-[#c3c4c7]"
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => saveSeoMutation.mutate()}
                  disabled={saveSeoMutation.isPending}
                  className="bg-blue-600 hover:bg-blue-700 text-white gap-2"
                  data-testid="button-seo-save"
                >
                  {saveSeoMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save All SEO"
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Desktop Quick Links */}
          <div className="hidden lg:flex items-center gap-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-7 px-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] gap-1"
                  data-testid="admin-bar-content-menu"
                >
                  <Package className="w-4 h-4" />
                  Content
                  <ChevronDown className="w-3 h-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48 bg-[#1d2327] border-[#3c4043] text-[#c3c4c7]">
                <DropdownMenuItem 
                  className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                  onClick={() => setLocation('/admin/blog')}
                  data-testid="admin-bar-content-blog"
                >
                  <FileText className="w-4 h-4 mr-2" /> Blog Posts
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                  onClick={() => setLocation('/admin/courses')}
                  data-testid="admin-bar-content-courses"
                >
                  <BookOpen className="w-4 h-4 mr-2" /> Courses
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                  onClick={() => setLocation('/admin/resources')}
                  data-testid="admin-bar-content-resources"
                >
                  <Package className="w-4 h-4 mr-2" /> Resources
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                  onClick={() => setLocation('/admin/forum')}
                  data-testid="admin-bar-content-forum"
                >
                  <MessageSquare className="w-4 h-4 mr-2" /> Forum
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-7 px-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] gap-1"
                  data-testid="admin-bar-listings-menu"
                >
                  <Store className="w-4 h-4" />
                  Listings
                  <ChevronDown className="w-3 h-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48 bg-[#1d2327] border-[#3c4043] text-[#c3c4c7]">
                <DropdownMenuItem 
                  className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                  onClick={() => setLocation('/laundromat-listings')}
                  data-testid="admin-bar-listings-all"
                >
                  <MapPin className="w-4 h-4 mr-2" /> All Listings
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                  onClick={() => setLocation('/add-listing')}
                  data-testid="admin-bar-listings-add"
                >
                  <Plus className="w-4 h-4 mr-2" /> Add New
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                  onClick={() => setLocation('/admin/marketplace')}
                  data-testid="admin-bar-listings-vendors"
                >
                  <Store className="w-4 h-4 mr-2" /> Vendors
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-7 px-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] gap-1"
                  data-testid="admin-bar-marketing-menu"
                >
                  <Megaphone className="w-4 h-4" />
                  Marketing
                  <ChevronDown className="w-3 h-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48 bg-[#1d2327] border-[#3c4043] text-[#c3c4c7]">
                <DropdownMenuItem 
                  className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                  onClick={() => setLocation('/admin/ads')}
                  data-testid="admin-bar-marketing-ads"
                >
                  <Megaphone className="w-4 h-4 mr-2" /> Ads
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                  onClick={() => setLocation('/admin/promo-codes')}
                  data-testid="admin-bar-marketing-promos"
                >
                  <Ticket className="w-4 h-4 mr-2" /> Promo Codes
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                  onClick={() => setLocation('/admin/newsletter')}
                  data-testid="admin-bar-marketing-newsletter"
                >
                  <Mail className="w-4 h-4 mr-2" /> Newsletter
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                  onClick={() => setLocation('/admin/indexing')}
                  data-testid="admin-bar-marketing-seo"
                >
                  <Search className="w-4 h-4 mr-2" /> SEO/Indexing
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                  onClick={() => setLocation('/blog-factory')}
                  data-testid="admin-bar-marketing-blog-factory"
                >
                  <Sparkles className="w-4 h-4 mr-2" /> Blog Factory
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-7 px-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] gap-1"
                  data-testid="admin-bar-tools-menu"
                >
                  <Wand2 className="w-4 h-4" />
                  Tools
                  <ChevronDown className="w-3 h-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48 bg-[#1d2327] border-[#3c4043] text-[#c3c4c7]">
                <DropdownMenuItem 
                  className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                  onClick={() => setLocation('/blog-factory')}
                  data-testid="admin-bar-tools-blog-factory"
                >
                  <Sparkles className="w-4 h-4 mr-2" /> Blog Factory
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                  onClick={() => setLocation('/admin/white-label')}
                  data-testid="admin-bar-tools-white-label"
                >
                  <Globe className="w-4 h-4 mr-2" /> White Label Suite
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-[#3c4043]" />
                <DropdownMenuItem 
                  className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                  onClick={() => setLocation('/ai-content-studio')}
                  data-testid="admin-bar-tools-ai-studio"
                >
                  <Wand2 className="w-4 h-4 mr-2" /> AI Content Studio
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-7 px-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] gap-1"
                  data-testid="admin-bar-analytics-menu"
                >
                  <BarChart3 className="w-4 h-4" />
                  Analytics
                  <ChevronDown className="w-3 h-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56 bg-[#1d2327] border-[#3c4043] text-[#c3c4c7]">
                <DropdownMenuLabel className="text-xs text-[#8c8f91]">Performance</DropdownMenuLabel>
                <DropdownMenuItem 
                  className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                  onClick={() => setLocation('/admin/analytics')}
                  data-testid="admin-bar-analytics-dashboard"
                >
                  <BarChart3 className="w-4 h-4 mr-2" /> Analytics Dashboard
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                  onClick={() => window.open('https://analytics.google.com/analytics/web/?authuser=0#/p478451100/reports/intelligenthome', '_blank')}
                  data-testid="admin-bar-analytics-ga4"
                >
                  <TrendingUp className="w-4 h-4 mr-2" /> Google Analytics 4
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                  onClick={() => window.open('https://search.google.com/search-console?resource_id=sc-domain%3Awashbizhub.com', '_blank')}
                  data-testid="admin-bar-analytics-gsc"
                >
                  <Search className="w-4 h-4 mr-2" /> Search Console
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-[#3c4043]" />
                <DropdownMenuLabel className="text-xs text-[#8c8f91]">Revenue & Users</DropdownMenuLabel>
                <DropdownMenuItem 
                  className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                  onClick={() => window.open('https://dashboard.stripe.com/dashboard', '_blank')}
                  data-testid="admin-bar-analytics-stripe"
                >
                  <TrendingUp className="w-4 h-4 mr-2" /> Stripe Dashboard
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                  onClick={() => setLocation('/admin/users')}
                  data-testid="admin-bar-analytics-users"
                >
                  <Users className="w-4 h-4 mr-2" /> User Management
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                  onClick={() => setLocation('/admin/feedback-dashboard')}
                  data-testid="admin-bar-analytics-feedback"
                >
                  <MessageSquare className="w-4 h-4 mr-2" /> User Feedback
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button 
              variant="ghost" 
              size="sm" 
              className="h-7 px-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] gap-1"
              onClick={() => setLocation('/admin/users')}
              data-testid="admin-bar-users"
            >
              <Users className="w-4 h-4" />
              Users
            </Button>

            <Button 
              variant="ghost" 
              size="sm" 
              className="h-7 px-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] gap-1"
              onClick={() => setLocation('/admin/analytics')}
              data-testid="admin-bar-analytics"
            >
              <BarChart3 className="w-4 h-4" />
              Analytics
            </Button>
          </div>
        </div>

        {/* Right Side - User Menu */}
        <div className="flex items-center gap-1">
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-7 px-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] gap-1"
            onClick={() => setLocation('/')}
            data-testid="admin-bar-view-site"
          >
            <Home className="w-4 h-4" />
            <span className="hidden sm:inline">View Site</span>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-7 px-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] gap-1"
                data-testid="admin-bar-user-menu"
              >
                <User className="w-4 h-4" />
                <span className="hidden sm:inline max-w-24 truncate" data-testid="admin-bar-username">
                  {user?.firstName || user?.email?.split('@')[0] || 'Admin'}
                </span>
                <ChevronDown className="w-3 h-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 bg-[#1d2327] border-[#3c4043] text-[#c3c4c7]">
              <DropdownMenuItem 
                className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                onClick={() => setLocation('/settings')}
                data-testid="admin-bar-user-profile"
              >
                <User className="w-4 h-4 mr-2" /> Profile
              </DropdownMenuItem>
              <DropdownMenuItem 
                className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer"
                onClick={() => setLocation('/admin/settings')}
                data-testid="admin-bar-user-settings"
              >
                <Settings className="w-4 h-4 mr-2" /> Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-[#3c4043]" />
              <DropdownMenuItem 
                onClick={logout}
                className="hover:bg-[#32373c] hover:text-white focus:bg-[#32373c] focus:text-white cursor-pointer text-red-400"
                data-testid="admin-bar-logout"
              >
                <LogOut className="w-4 h-4 mr-2" /> Log Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Mobile Menu Toggle */}
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-7 px-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] lg:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            data-testid="admin-bar-mobile-toggle"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <div 
          className="fixed top-8 left-0 right-0 z-[9998] bg-[#1d2327] border-b border-[#3c4043] p-2 lg:hidden"
          data-testid="admin-bar-mobile-menu"
        >
          <div className="grid grid-cols-2 gap-2 text-sm">
            <button
              onClick={() => { setLocation('/admin/blog'); setMobileMenuOpen(false); }}
              className="flex items-center gap-2 p-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] rounded text-left"
              data-testid="admin-bar-mobile-blog"
            >
              <FileText className="w-4 h-4" /> Blog
            </button>
            <button
              onClick={() => { setLocation('/admin/courses'); setMobileMenuOpen(false); }}
              className="flex items-center gap-2 p-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] rounded text-left"
              data-testid="admin-bar-mobile-courses"
            >
              <BookOpen className="w-4 h-4" /> Courses
            </button>
            <button
              onClick={() => { setLocation('/laundromat-listings'); setMobileMenuOpen(false); }}
              className="flex items-center gap-2 p-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] rounded text-left"
              data-testid="admin-bar-mobile-listings"
            >
              <MapPin className="w-4 h-4" /> Listings
            </button>
            <button
              onClick={() => { setLocation('/admin/marketplace'); setMobileMenuOpen(false); }}
              className="flex items-center gap-2 p-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] rounded text-left"
              data-testid="admin-bar-mobile-vendors"
            >
              <Store className="w-4 h-4" /> Vendors
            </button>
            <button
              onClick={() => { setLocation('/admin/ads'); setMobileMenuOpen(false); }}
              className="flex items-center gap-2 p-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] rounded text-left"
              data-testid="admin-bar-mobile-ads"
            >
              <Megaphone className="w-4 h-4" /> Ads
            </button>
            <button
              onClick={() => { setLocation('/admin/promo-codes'); setMobileMenuOpen(false); }}
              className="flex items-center gap-2 p-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] rounded text-left"
              data-testid="admin-bar-mobile-promos"
            >
              <Ticket className="w-4 h-4" /> Promos
            </button>
            <button
              onClick={() => { setLocation('/admin/users'); setMobileMenuOpen(false); }}
              className="flex items-center gap-2 p-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] rounded text-left"
              data-testid="admin-bar-mobile-users"
            >
              <Users className="w-4 h-4" /> Users
            </button>
            <button
              onClick={() => { setLocation('/admin/analytics'); setMobileMenuOpen(false); }}
              className="flex items-center gap-2 p-2 text-[#c3c4c7] hover:text-white hover:bg-[#32373c] rounded text-left"
              data-testid="admin-bar-mobile-analytics"
            >
              <BarChart3 className="w-4 h-4" /> Analytics
            </button>
          </div>
        </div>
      )}

      {/* KDP Export Settings Dialog */}
      <Dialog open={kdpExportOpen} onOpenChange={setKdpExportOpen}>
        <DialogContent className="sm:max-w-md bg-[#1d2327] text-[#c3c4c7] border-[#3c4043]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-white">
              <Printer className="w-5 h-5 text-[#C8A661]" />
              KDP Export Settings
            </DialogTitle>
            <DialogDescription>
              Configure professional typography and layout for KDP publishing
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs text-slate-400">Trim Size</Label>
                <Select value={kdpTrimSize} onValueChange={setKdpTrimSize}>
                  <SelectTrigger className="bg-[#32373c] border-[#3c4043]" data-testid="admin-kdp-trim-size">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5x8">Pocket (5" x 8")</SelectItem>
                    <SelectItem value="5.5x8.5">Digest (5.5" x 8.5")</SelectItem>
                    <SelectItem value="6x9">Trade (6" x 9")</SelectItem>
                    <SelectItem value="7x10">Large (7" x 10")</SelectItem>
                    <SelectItem value="8x10">Portrait (8" x 10")</SelectItem>
                    <SelectItem value="8.5x8.5">Square (8.5" x 8.5")</SelectItem>
                    <SelectItem value="8.25x8.25">Square Alt (8.25")</SelectItem>
                    <SelectItem value="8.25x6">Landscape (8.25" x 6")</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs text-slate-400">Font Family</Label>
                <Select value={kdpFont} onValueChange={setKdpFont}>
                  <SelectTrigger className="bg-[#32373c] border-[#3c4043]" data-testid="admin-kdp-font">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="georgia">Georgia (Classic)</SelectItem>
                    <SelectItem value="times">Times New Roman</SelectItem>
                    <SelectItem value="garamond">Garamond (Elegant)</SelectItem>
                    <SelectItem value="palatino">Palatino</SelectItem>
                    <SelectItem value="baskerville">Baskerville</SelectItem>
                    <SelectItem value="caslon">Caslon</SelectItem>
                    <SelectItem value="bookman">Bookman</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs text-slate-400">Page Margins</Label>
                <Select value={kdpMargins} onValueChange={setKdpMargins}>
                  <SelectTrigger className="bg-[#32373c] border-[#3c4043]" data-testid="admin-kdp-margins">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="minimal">Minimal (0.5")</SelectItem>
                    <SelectItem value="standard">Standard (0.75")</SelectItem>
                    <SelectItem value="generous">Generous (1")</SelectItem>
                    <SelectItem value="gutter">Gutter-Optimized</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between p-3 bg-[#32373c] rounded-lg mt-5">
                <div>
                  <Label className="text-xs text-slate-400">Include Bleed</Label>
                  <p className="text-[10px] text-slate-500">+0.125" edges</p>
                </div>
                <Switch 
                  checked={kdpBleed} 
                  onCheckedChange={setKdpBleed}
                  data-testid="admin-kdp-bleed"
                />
              </div>
            </div>
            
            <div className="bg-[#32373c] p-3 rounded-lg">
              <h4 className="text-xs font-semibold text-white mb-2">Current Settings</h4>
              <div className="grid grid-cols-2 gap-1 text-xs">
                <span className="text-slate-400">Trim:</span>
                <span className="text-white">{kdpTrimSize}</span>
                <span className="text-slate-400">Font:</span>
                <span className="text-white capitalize">{kdpFont}</span>
                <span className="text-slate-400">Margins:</span>
                <span className="text-white capitalize">{kdpMargins}</span>
                <span className="text-slate-400">Bleed:</span>
                <span className="text-white">{kdpBleed ? "Yes (+0.125\")" : "No"}</span>
              </div>
            </div>
            
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setKdpExportOpen(false)}
                className="border-[#3c4043] text-[#c3c4c7]"
              >
                Close
              </Button>
              <Button
                className="bg-[#C8A661] hover:bg-[#b89551] text-white"
                onClick={() => {
                  toast({
                    title: "Settings Applied",
                    description: "KDP export settings saved. Use Export in Book Studio to generate.",
                  });
                  setKdpExportOpen(false);
                }}
                data-testid="admin-kdp-apply"
              >
                Apply Settings
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Spacer to push content down when admin bar is visible */}
      <div className="h-8" data-testid="admin-bar-spacer" />
    </>
  );
}
