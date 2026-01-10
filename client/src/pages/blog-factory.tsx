import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { 
  Sparkles, Search, FileText, Zap, Image as ImageIcon, Send, 
  TrendingUp, Target, Eye, Clock, DollarSign, Key, Copy, Check,
  Rocket, Brain, Globe, BarChart3, Lightbulb, Plus, Trash2,
  RefreshCw, Download, ExternalLink, Crown, Shield, CreditCard,
  Wand2, Layers, BookOpen, ArrowRight, ChevronRight, Star
} from "lucide-react";

export default function BlogFactory() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("create");
  const [researchKeywords, setResearchKeywords] = useState("");
  const [blogTitle, setBlogTitle] = useState("");
  const [targetKeyword, setTargetKeyword] = useState("");
  const [selectedProvider, setSelectedProvider] = useState("auto");
  const [wordCount, setWordCount] = useState("1500");
  const [includeImages, setIncludeImages] = useState(true);
  const [includeFaq, setIncludeFaq] = useState(true);
  const [includeLarrysTable, setIncludeLarrysTable] = useState(true);
  const [generatedBlog, setGeneratedBlog] = useState<any>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [newApiKeyName, setNewApiKeyName] = useState("");
  const [newApiKeyTier, setNewApiKeyTier] = useState("starter");

  // Fetch credits
  const { data: creditsData } = useQuery({
    queryKey: ['/api/blog-factory/credits'],
  });

  // Fetch API keys
  const { data: apiKeysData } = useQuery({
    queryKey: ['/api/blog-factory/api-keys'],
  });

  // Research mutation
  const researchMutation = useMutation({
    mutationFn: async (keywords: string[]) => {
      return apiRequest('/api/blog-factory/research', {
        method: 'POST',
        body: JSON.stringify({ keywords })
      });
    },
    onSuccess: (data) => {
      toast({
        title: "Research Complete",
        description: `Analyzed ${data.research?.length || 0} keywords successfully.`
      });
    },
    onError: (error: any) => {
      toast({
        title: "Research Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Content gaps mutation
  const contentGapsMutation = useMutation({
    mutationFn: async (keyword: string) => {
      return apiRequest('/api/blog-factory/content-gaps', {
        method: 'POST',
        body: JSON.stringify({ keyword })
      });
    }
  });

  // Generate blog mutation
  const generateMutation = useMutation({
    mutationFn: async (params: any) => {
      return apiRequest('/api/blog-factory/generate', {
        method: 'POST',
        body: JSON.stringify(params)
      });
    },
    onSuccess: (data) => {
      setGeneratedBlog(data.blog);
      toast({
        title: "Blog Generated",
        description: "Your SEO-optimized blog post is ready!"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Generation Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Index mutation
  const indexMutation = useMutation({
    mutationFn: async (urls: string[]) => {
      return apiRequest('/api/blog-factory/index', {
        method: 'POST',
        body: JSON.stringify({ urls })
      });
    },
    onSuccess: (data) => {
      toast({
        title: "Indexed Successfully",
        description: `Submitted to ${data.results?.filter((r: any) => r.success).length || 0} search engines.`
      });
    }
  });

  // Create API key mutation
  const createApiKeyMutation = useMutation({
    mutationFn: async (params: { name: string; tier: string }) => {
      return apiRequest('/api/blog-factory/api-keys', {
        method: 'POST',
        body: JSON.stringify(params)
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/blog-factory/api-keys'] });
      setNewApiKeyName("");
      toast({
        title: "API Key Created",
        description: "Save your API key - it won't be shown again!"
      });
    }
  });

  // Generate image mutation
  const generateImageMutation = useMutation({
    mutationFn: async (prompt: string) => {
      return apiRequest('/api/blog-factory/generate-image', {
        method: 'POST',
        body: JSON.stringify({ prompt, size: "1792x1024" })
      });
    }
  });

  const handleResearch = () => {
    const keywords = researchKeywords.split(',').map(k => k.trim()).filter(Boolean);
    if (keywords.length > 0) {
      researchMutation.mutate(keywords);
    }
  };

  const handleGenerate = () => {
    if (!blogTitle || !targetKeyword) {
      toast({
        title: "Missing Information",
        description: "Please enter a title and target keyword.",
        variant: "destructive"
      });
      return;
    }
    generateMutation.mutate({
      title: blogTitle,
      targetKeyword,
      wordCount: parseInt(wordCount),
      includeImages,
      includeFaq,
      includeLarrysTable,
      aiProvider: selectedProvider
    });
  };

  const handleCopyApiKey = (key: string) => {
    navigator.clipboard.writeText(key);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const tierColors: Record<string, string> = {
    starter: "bg-blue-500/10 text-blue-600 border-blue-200",
    pro: "bg-purple-500/10 text-purple-600 border-purple-200",
    enterprise: "bg-amber-500/10 text-amber-600 border-amber-200"
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-muted/30 to-background">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-[#0A1628] text-white">
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A1628] via-[#0A1628]/95 to-[#0A1628]/90" />
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-10 w-72 h-72 bg-[#C8A661] rounded-full blur-3xl" />
          <div className="absolute bottom-10 right-20 w-96 h-96 bg-[#C8A661] rounded-full blur-3xl" />
        </div>
        
        <div className="relative max-w-7xl mx-auto px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <div className="h-12 w-12 rounded-xl bg-[#C8A661]/20 flex items-center justify-center">
                <Sparkles className="h-6 w-6 text-[#C8A661]" />
              </div>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
              Blog Factory<span className="text-[#C8A661]">™</span>
            </h1>
            <p className="text-xl text-white/70 max-w-3xl mx-auto mb-8">
              Enterprise-grade content creation powered by multi-AI orchestration. 
              Research competitors, generate SEO-perfect blogs, and publish with one click.
            </p>
            
            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
              {[
                { icon: Brain, label: "5 AI Models", value: "Orchestrated", testId: "stat-ai-models" },
                { icon: Target, label: "SEO Score", value: "100/100", testId: "stat-seo-score" },
                { icon: Zap, label: "Generation", value: "< 30 sec", testId: "stat-generation" },
                { icon: Globe, label: "Indexing", value: "Instant", testId: "stat-indexing" }
              ].map((stat, i) => (
                <div key={i} className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10" data-testid={stat.testId}>
                  <stat.icon className="h-6 w-6 text-[#C8A661] mx-auto mb-2" />
                  <div className="text-2xl font-bold text-[#C8A661]">{stat.value}</div>
                  <div className="text-sm text-white/60">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Credits Display */}
        <Card className="mb-8 bg-gradient-to-r from-[#0A1628] to-[#1a2a3e] text-white border-0">
          <CardContent className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl bg-[#C8A661]/20 flex items-center justify-center">
                  <CreditCard className="h-6 w-6 text-[#C8A661]" />
                </div>
                <div>
                  <p className="text-sm text-white/60">Available Credits</p>
                  <p className="text-3xl font-bold text-[#C8A661]">
                    {creditsData?.credits?.balance?.toLocaleString() || 0}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button className="bg-[#C8A661] hover:bg-[#B8964F] text-white">
                      <Plus className="h-4 w-4 mr-2" />
                      Buy Credits
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                      <DialogTitle>Purchase API Credits</DialogTitle>
                      <DialogDescription>
                        Credits are used for blog generation, image creation, and API access.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="grid grid-cols-2 gap-4 py-4">
                      {[
                        { credits: 500, price: 25, discount: null },
                        { credits: 1000, price: 45, discount: "10% OFF" },
                        { credits: 5000, price: 200, discount: "20% OFF" },
                        { credits: 10000, price: 350, discount: "30% OFF" }
                      ].map((pkg) => (
                        <Card 
                          key={pkg.credits} 
                          className="relative cursor-pointer hover:border-[#C8A661] transition-colors"
                          data-testid={`card-credits-${pkg.credits}`}
                          onClick={() => {
                            apiRequest('/api/blog-factory/credits/purchase', {
                              method: 'POST',
                              body: JSON.stringify({ amount: pkg.credits })
                            }).then((data: any) => {
                              if (data.checkoutUrl) {
                                window.location.href = data.checkoutUrl;
                              }
                            });
                          }}
                        >
                          {pkg.discount && (
                            <Badge className="absolute -top-2 -right-2 bg-green-500 text-white">
                              {pkg.discount}
                            </Badge>
                          )}
                          <CardContent className="p-4 text-center">
                            <p className="text-2xl font-bold text-[#C8A661]">{pkg.credits.toLocaleString()}</p>
                            <p className="text-sm text-muted-foreground">credits</p>
                            <p className="text-lg font-semibold mt-2">${pkg.price}</p>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 h-auto p-1 bg-muted/50">
            {[
              { value: "create", icon: Wand2, label: "Create" },
              { value: "research", icon: Search, label: "Research" },
              { value: "plans", icon: Layers, label: "Plans" },
              { value: "api", icon: Key, label: "API Keys" },
              { value: "history", icon: Clock, label: "History" }
            ].map((tab) => (
              <TabsTrigger 
                key={tab.value} 
                value={tab.value}
                className="flex items-center gap-2 py-3 data-[state=active]:bg-white data-[state=active]:text-[#0A1628] data-[state=active]:shadow-sm"
                data-testid={`tab-${tab.value}`}
              >
                <tab.icon className="h-4 w-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          {/* Create Tab */}
          <TabsContent value="create" className="space-y-6">
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Generation Form */}
              <div className="lg:col-span-2 space-y-6">
                <Card className="border shadow-sm overflow-hidden">
                  <div className="h-1 bg-[#C8A661]" />
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-[#0A1628] flex items-center justify-center">
                        <FileText className="h-5 w-5 text-[#C8A661]" />
                      </div>
                      <div>
                        <CardTitle>Create Blog Post</CardTitle>
                        <CardDescription>AI-powered content that ranks #1 on Google</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="title">Blog Title</Label>
                      <Input
                        id="title"
                        data-testid="input-blog-title"
                        placeholder="How to Buy a Profitable Laundromat in 2025"
                        value={blogTitle}
                        onChange={(e) => setBlogTitle(e.target.value)}
                        className="h-12 text-lg"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="keyword">Target Keyword</Label>
                      <Input
                        id="keyword"
                        data-testid="input-target-keyword"
                        placeholder="buy laundromat"
                        value={targetKeyword}
                        onChange={(e) => setTargetKeyword(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">
                        This keyword will be optimized for 1.5% density and placed strategically
                      </p>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>AI Provider</Label>
                        <Select value={selectedProvider} onValueChange={setSelectedProvider}>
                          <SelectTrigger data-testid="select-ai-provider">
                            <SelectValue placeholder="Select AI" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="auto">Auto (Best Available)</SelectItem>
                            <SelectItem value="anthropic">Claude (Anthropic)</SelectItem>
                            <SelectItem value="openai">GPT-4 (OpenAI)</SelectItem>
                            <SelectItem value="gemini">Gemini (Google)</SelectItem>
                            <SelectItem value="grok">Grok (xAI)</SelectItem>
                            <SelectItem value="perplexity">Perplexity</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>Word Count</Label>
                        <Select value={wordCount} onValueChange={setWordCount}>
                          <SelectTrigger data-testid="select-word-count">
                            <SelectValue placeholder="Word count" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="800">800 words (Quick)</SelectItem>
                            <SelectItem value="1500">1,500 words (Standard)</SelectItem>
                            <SelectItem value="2500">2,500 words (In-depth)</SelectItem>
                            <SelectItem value="4000">4,000 words (Ultimate)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <Separator />

                    <div className="space-y-4">
                      <Label className="text-base font-semibold">Content Options</Label>
                      <div className="grid sm:grid-cols-3 gap-4">
                        <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
                          <div className="flex items-center gap-2">
                            <ImageIcon className="h-4 w-4 text-[#C8A661]" />
                            <Label htmlFor="images" className="text-sm cursor-pointer">AI Images</Label>
                          </div>
                          <Switch 
                            id="images" 
                            checked={includeImages} 
                            onCheckedChange={setIncludeImages}
                            data-testid="switch-images"
                          />
                        </div>
                        <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
                          <div className="flex items-center gap-2">
                            <BookOpen className="h-4 w-4 text-[#C8A661]" />
                            <Label htmlFor="faq" className="text-sm cursor-pointer">FAQ Section</Label>
                          </div>
                          <Switch 
                            id="faq" 
                            checked={includeFaq} 
                            onCheckedChange={setIncludeFaq}
                            data-testid="switch-faq"
                          />
                        </div>
                        <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
                          <div className="flex items-center gap-2">
                            <Star className="h-4 w-4 text-[#C8A661]" />
                            <Label htmlFor="larrys" className="text-sm cursor-pointer">Larry's Take</Label>
                          </div>
                          <Switch 
                            id="larrys" 
                            checked={includeLarrysTable} 
                            onCheckedChange={setIncludeLarrysTable}
                            data-testid="switch-larrys"
                          />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="bg-muted/30 border-t p-6">
                    <Button 
                      onClick={handleGenerate}
                      disabled={generateMutation.isPending}
                      className="w-full h-12 text-lg bg-[#C8A661] hover:bg-[#B8964F] text-white"
                      data-testid="button-generate"
                    >
                      {generateMutation.isPending ? (
                        <>
                          <RefreshCw className="h-5 w-5 mr-2 animate-spin" />
                          Generating with Multi-AI...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-5 w-5 mr-2" />
                          Generate Blog Post
                        </>
                      )}
                    </Button>
                  </CardFooter>
                </Card>

                {/* Generated Blog Preview */}
                {generatedBlog && (
                  <Card className="border shadow-sm overflow-hidden">
                    <div className="h-1 bg-green-500" />
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                            <Check className="h-5 w-5 text-green-500" />
                          </div>
                          <div>
                            <CardTitle>Generated Blog</CardTitle>
                            <CardDescription>
                              Generated by {generatedBlog.generatedBy} • SEO Score: {generatedBlog.seoScore}/100
                            </CardDescription>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => indexMutation.mutate([`/blog/${generatedBlog.slug}`])}
                            data-testid="button-index"
                          >
                            <Rocket className="h-4 w-4 mr-2" />
                            Index Now
                          </Button>
                          <Button size="sm" className="bg-[#C8A661] hover:bg-[#B8964F]">
                            <Download className="h-4 w-4 mr-2" />
                            Save to Blog
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {generatedBlog.featuredImageUrl && (
                        <div className="aspect-video rounded-lg overflow-hidden bg-muted">
                          <img 
                            src={generatedBlog.featuredImageUrl} 
                            alt={generatedBlog.featuredImageAlt}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-3 rounded-lg bg-muted/50">
                          <p className="text-xs text-muted-foreground mb-1">Meta Title</p>
                          <p className="text-sm font-medium">{generatedBlog.metaTitle}</p>
                        </div>
                        <div className="p-3 rounded-lg bg-muted/50">
                          <p className="text-xs text-muted-foreground mb-1">URL Slug</p>
                          <p className="text-sm font-medium">/blog/{generatedBlog.slug}</p>
                        </div>
                      </div>
                      
                      <div className="p-3 rounded-lg bg-muted/50">
                        <p className="text-xs text-muted-foreground mb-1">Meta Description</p>
                        <p className="text-sm">{generatedBlog.metaDescription}</p>
                      </div>

                      <ScrollArea className="h-96 rounded-lg border p-4">
                        <div 
                          className="prose prose-sm max-w-none"
                          dangerouslySetInnerHTML={{ __html: generatedBlog.content }}
                        />
                      </ScrollArea>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Sidebar */}
              <div className="space-y-6">
                {/* Quick Stats */}
                <Card className="border shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Generation Stats</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {[
                      { label: "Blogs Generated Today", value: "12", icon: FileText },
                      { label: "Avg. SEO Score", value: "98", icon: TrendingUp },
                      { label: "Words Written", value: "24.5K", icon: BookOpen },
                      { label: "Images Created", value: "8", icon: ImageIcon }
                    ].map((stat, i) => (
                      <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                        <div className="flex items-center gap-2">
                          <stat.icon className="h-4 w-4 text-[#C8A661]" />
                          <span className="text-sm text-muted-foreground">{stat.label}</span>
                        </div>
                        <span className="font-semibold">{stat.value}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                {/* AI Providers */}
                <Card className="border shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">AI Models Available</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {[
                      { name: "Claude 4", provider: "Anthropic", status: "active" },
                      { name: "GPT-4o", provider: "OpenAI", status: "active" },
                      { name: "Gemini 2.0", provider: "Google", status: "active" },
                      { name: "Grok 3", provider: "xAI", status: "active" },
                      { name: "Sonar Large", provider: "Perplexity", status: "active" }
                    ].map((model, i) => (
                      <div key={i} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/30 transition-colors">
                        <div>
                          <p className="text-sm font-medium">{model.name}</p>
                          <p className="text-xs text-muted-foreground">{model.provider}</p>
                        </div>
                        <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-200">
                          Active
                        </Badge>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                {/* Quick Actions */}
                <Card className="border shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Button variant="outline" className="w-full justify-start" size="sm">
                      <Lightbulb className="h-4 w-4 mr-2 text-[#C8A661]" />
                      Get Content Ideas
                    </Button>
                    <Button variant="outline" className="w-full justify-start" size="sm">
                      <BarChart3 className="h-4 w-4 mr-2 text-[#C8A661]" />
                      Analyze Competitors
                    </Button>
                    <Button variant="outline" className="w-full justify-start" size="sm">
                      <Globe className="h-4 w-4 mr-2 text-[#C8A661]" />
                      Bulk Index URLs
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Research Tab */}
          <TabsContent value="research" className="space-y-6">
            <Card className="border shadow-sm overflow-hidden">
              <div className="h-1 bg-[#C8A661]" />
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-[#0A1628] flex items-center justify-center">
                    <Search className="h-5 w-5 text-[#C8A661]" />
                  </div>
                  <div>
                    <CardTitle>SERP Research</CardTitle>
                    <CardDescription>Analyze competitors and find content opportunities</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Keywords to Research</Label>
                  <Textarea
                    data-testid="input-research-keywords"
                    placeholder="Enter keywords separated by commas:
buy laundromat, laundromat for sale, laundromat roi, how to buy a laundromat"
                    value={researchKeywords}
                    onChange={(e) => setResearchKeywords(e.target.value)}
                    rows={4}
                  />
                </div>
                <Button 
                  onClick={handleResearch}
                  disabled={researchMutation.isPending}
                  className="bg-[#C8A661] hover:bg-[#B8964F]"
                  data-testid="button-research"
                >
                  {researchMutation.isPending ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Researching...
                    </>
                  ) : (
                    <>
                      <Search className="h-4 w-4 mr-2" />
                      Research Keywords
                    </>
                  )}
                </Button>

                {researchMutation.data && (
                  <div className="mt-6 space-y-4">
                    <Separator />
                    <h3 className="font-semibold">Research Results</h3>
                    
                    {/* Top Competitors */}
                    <div className="space-y-2">
                      <Label>Top Competitors</Label>
                      <div className="grid sm:grid-cols-2 gap-2">
                        {researchMutation.data.analysis?.topCompetitors?.slice(0, 6).map((domain: string, i: number) => (
                          <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                            <Globe className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm truncate">{domain}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Content Gaps */}
                    <div className="space-y-2">
                      <Label>Content Opportunities (People Also Ask)</Label>
                      <div className="space-y-2">
                        {researchMutation.data.analysis?.contentGaps?.slice(0, 8).map((question: string, i: number) => (
                          <div key={i} className="flex items-start gap-2 p-3 rounded-lg bg-muted/50">
                            <Lightbulb className="h-4 w-4 text-[#C8A661] mt-0.5 flex-shrink-0" />
                            <span className="text-sm">{question}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Plans Tab */}
          <TabsContent value="plans" className="space-y-6">
            <Card className="border shadow-sm overflow-hidden">
              <div className="h-1 bg-[#C8A661]" />
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-[#0A1628] flex items-center justify-center">
                      <Layers className="h-5 w-5 text-[#C8A661]" />
                    </div>
                    <div>
                      <CardTitle>Content Plans</CardTitle>
                      <CardDescription>Create and manage batch blog generation plans</CardDescription>
                    </div>
                  </div>
                  <Button className="bg-[#C8A661] hover:bg-[#B8964F]">
                    <Plus className="h-4 w-4 mr-2" />
                    New Plan
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12 text-muted-foreground">
                  <Layers className="h-12 w-12 mx-auto mb-4 opacity-20" />
                  <p>No content plans yet</p>
                  <p className="text-sm">Create a plan to batch generate multiple blog posts</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* API Keys Tab */}
          <TabsContent value="api" className="space-y-6">
            <div className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <Card className="border shadow-sm overflow-hidden">
                  <div className="h-1 bg-[#C8A661]" />
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg bg-[#0A1628] flex items-center justify-center">
                          <Key className="h-5 w-5 text-[#C8A661]" />
                        </div>
                        <div>
                          <CardTitle>API Keys</CardTitle>
                          <CardDescription>Manage your API access for external integrations</CardDescription>
                        </div>
                      </div>
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button className="bg-[#C8A661] hover:bg-[#B8964F]" data-testid="button-create-api-key">
                            <Plus className="h-4 w-4 mr-2" />
                            Create API Key
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Create API Key</DialogTitle>
                            <DialogDescription>
                              Generate a new API key for external access to Blog Factory
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4 py-4">
                            <div className="space-y-2">
                              <Label>Key Name</Label>
                              <Input
                                data-testid="input-api-key-name"
                                placeholder="My Application"
                                value={newApiKeyName}
                                onChange={(e) => setNewApiKeyName(e.target.value)}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Tier</Label>
                              <Select value={newApiKeyTier} onValueChange={setNewApiKeyTier}>
                                <SelectTrigger data-testid="select-api-key-tier">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="starter">Starter (60 req/min)</SelectItem>
                                  <SelectItem value="pro">Pro (300 req/min)</SelectItem>
                                  <SelectItem value="enterprise">Enterprise (1000 req/min)</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                          <DialogFooter>
                            <Button
                              onClick={() => createApiKeyMutation.mutate({ name: newApiKeyName, tier: newApiKeyTier })}
                              disabled={!newApiKeyName || createApiKeyMutation.isPending}
                              className="bg-[#C8A661] hover:bg-[#B8964F]"
                              data-testid="button-confirm-create-key"
                            >
                              Create Key
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {apiKeysData?.keys?.length > 0 ? (
                      <div className="space-y-3">
                        {apiKeysData.keys.map((key: any) => (
                          <div 
                            key={key.id} 
                            className="flex items-center justify-between p-4 rounded-lg border bg-card"
                          >
                            <div className="flex items-center gap-4">
                              <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
                                <Key className="h-5 w-5 text-muted-foreground" />
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-medium">{key.name}</span>
                                  <Badge variant="outline" className={tierColors[key.tier] || tierColors.starter}>
                                    {key.tier}
                                  </Badge>
                                </div>
                                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                  <span className="font-mono">{key.keyPrefix}...</span>
                                  <span>{key.requestsToday}/{key.dailyLimit} today</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge 
                                variant="outline" 
                                className={key.status === 'active' ? 'bg-green-500/10 text-green-600' : 'bg-red-500/10 text-red-600'}
                              >
                                {key.status}
                              </Badge>
                              <Button variant="ghost" size="icon">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-12 text-muted-foreground">
                        <Key className="h-12 w-12 mx-auto mb-4 opacity-20" />
                        <p>No API keys yet</p>
                        <p className="text-sm">Create an API key to access Blog Factory programmatically</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* API Documentation Preview */}
              <Card className="border shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base">API Quick Start</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-3 rounded-lg bg-[#0A1628] text-white font-mono text-xs overflow-x-auto">
                    <pre>{`curl -X POST \\
  https://washbizhub.com/api/v1/generate-blog \\
  -H "Authorization: Bearer wbh_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "title": "Blog Title",
    "targetKeyword": "keyword"
  }'`}</pre>
                  </div>
                  <div className="space-y-2 text-sm">
                    <p className="font-medium">Available Endpoints:</p>
                    <ul className="space-y-1 text-muted-foreground">
                      <li className="flex items-center gap-2">
                        <ChevronRight className="h-3 w-3" />
                        POST /api/v1/generate-blog
                      </li>
                      <li className="flex items-center gap-2">
                        <ChevronRight className="h-3 w-3" />
                        POST /api/v1/research
                      </li>
                      <li className="flex items-center gap-2">
                        <ChevronRight className="h-3 w-3" />
                        POST /api/v1/generate-image
                      </li>
                    </ul>
                  </div>
                  <Button variant="outline" className="w-full" size="sm">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    View Full Documentation
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="space-y-6">
            <Card className="border shadow-sm overflow-hidden">
              <div className="h-1 bg-[#C8A661]" />
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-[#0A1628] flex items-center justify-center">
                    <Clock className="h-5 w-5 text-[#C8A661]" />
                  </div>
                  <div>
                    <CardTitle>Generation History</CardTitle>
                    <CardDescription>View all your generated content</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12 text-muted-foreground">
                  <Clock className="h-12 w-12 mx-auto mb-4 opacity-20" />
                  <p>No generation history yet</p>
                  <p className="text-sm">Generated blogs will appear here</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
