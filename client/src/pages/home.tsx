import { useState, useEffect, memo } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { SEO } from "@/components/SEO";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  MapPin, Search, TrendingUp, DollarSign, Users, Building2,
  ArrowRight, CheckCircle, Star, Calculator, BarChart3,
  FileText, Wrench, ShoppingBag, BookOpen, MessageSquare,
  Shield, Zap, Award, Target, ChevronRight, Play, Phone, Mail, Loader2
} from "lucide-react";
import heroImage from "@assets/big_dexter_laundromat_1765733391377.jpg";
import aadvantageLogo from "@assets/als_logo_1768011670089.png";
import dexterLogo from "@assets/dexter_logo_transparent_1768011670098.png";
import atmDepotLogo from "@assets/WhatsApp_Image_2026-01-09_at_8.43.24_PM_1768013143062.jpeg";
import logoUrl from "@assets/WBH_LOGO_TRANSPARENT_1766327248095.png";

function NewsletterForm() {
  const [email, setEmail] = useState("");
  const { toast } = useToast();

  const subscribeMutation = useMutation({
    mutationFn: async (email: string) => {
      const response = await apiRequest("POST", "/api/newsletter/subscribe", {
        email,
        source: "homepage_footer"
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Subscription failed");
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "You're subscribed!",
        description: "Watch your inbox for industry insights and deal alerts.",
      });
      setEmail("");
    },
    onError: (error: Error) => {
      toast({
        title: "Subscription failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      subscribeMutation.mutate(email.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto" data-testid="form-newsletter">
      <div className="relative flex-1">
        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="email"
          placeholder="Enter your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="pl-10 h-11 bg-background"
          disabled={subscribeMutation.isPending}
          required
          data-testid="input-newsletter-email"
        />
      </div>
      <Button
        type="submit"
        disabled={subscribeMutation.isPending || !email.trim()}
        className="h-11 bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold px-6"
        data-testid="button-newsletter-subscribe"
      >
        {subscribeMutation.isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          "Subscribe"
        )}
      </Button>
    </form>
  );
}

interface Listing {
  id: string;
  title: string;
  city?: string;
  state?: string;
  askingPrice?: string;
  monthlyRevenue?: string;
  featured?: boolean;
  status?: string;
}

export default function Home() {
  const [searchAddress, setSearchAddress] = useState("");
  
  const { data: featuredListings } = useQuery<Listing[]>({
    queryKey: ['/api/listings/featured-carousel'],
    staleTime: 60000,
  });

  const { data: stats } = useQuery<{ listings: number; vendors: number; partners: number }>({
    queryKey: ['/api/stats/overview'],
    staleTime: 300000,
  });

  const handleAnalyze = () => {
    if (searchAddress.trim()) {
      window.location.href = `/cleanbi-explorer?address=${encodeURIComponent(searchAddress)}`;
    }
  };

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : "https://washbizhub.com";
  
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "name": "WashBizHub",
      "alternateName": ["Laundromat Marketplace", "Coin Laundry Business Platform"],
      "url": baseUrl,
      "description": "The #1 platform for buying, selling, and operating laundromats. Find laundromats for sale, analyze locations with AI-powered CLEANBI scoring, calculate ROI, and access SBA financing. Built for 74K+ industry professionals.",
      "potentialAction": {
        "@type": "SearchAction",
        "target": `${baseUrl}/cleanbi-explorer?address={search_term_string}`,
        "query-input": "required name=search_term_string"
      },
      "keywords": "laundromats for sale, buy a laundromat, coin laundry business, laundromat valuation, laundromat ROI, SBA loan laundromat"
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": "WashBizHub",
      "url": baseUrl,
      "logo": `${baseUrl}/washbizhub-logo.png`,
      "description": "The laundromat industry's leading platform connecting buyers, sellers, operators, and service providers. Access professional tools, marketplace listings, and expert consulting.",
      "sameAs": [
        "https://www.facebook.com/groups/thelaundromat"
      ],
      "knowsAbout": ["Laundromat Business", "Coin Laundry Operations", "Laundromat Valuation", "Commercial Laundry Equipment", "SBA Financing"]
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      "name": "CLEANBI Location Analyzer",
      "applicationCategory": "BusinessApplication",
      "operatingSystem": "Web",
      "description": "AI-powered laundromat location analysis tool. Get instant scores for any address with demographics, competition mapping, and investment insights.",
      "url": `${baseUrl}/cleanbi-explorer`,
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD",
        "description": "Free location analysis included"
      }
    }
  ];

  return (
    <>
      <SEO
        title="Laundromats for Sale Near Me | Buy a Laundromat | Coin Laundry Business | WashBizHub"
        description="Find laundromats for sale nationwide. Calculate laundromat ROI, get SBA loan funding, analyze locations with CLEANBI scoring. The #1 platform for buying, selling & operating coin laundry businesses. Built for 74K+ industry professionals."
        canonicalUrl="/"
        ogType="website"
        keywords={[
          "laundromats for sale",
          "laundromats for sale near me",
          "buy a laundromat",
          "coin laundry for sale",
          "laundromat business for sale",
          "laundromat valuation",
          "how much is a laundromat worth",
          "laundromat ROI calculator",
          "laundromat profit margin",
          "SBA loan laundromat",
          "laundromat financing",
          "laundromat location analysis",
          "coin laundry business",
          "self service laundry for sale",
          "washateria for sale",
          "laundromat investment",
          "passive income laundromat",
          "laundromat due diligence",
          "buy coin laundry",
          "laundromat marketplace"
        ]}
        structuredData={structuredData}
      />

      <div className="min-h-screen bg-background">
        {/* HERO SECTION - Premium Obsidian Glass with Laundromat Image */}
        <section className="relative min-h-[80vh] pt-24 pb-20 overflow-hidden" data-testid="section-hero">
          {/* Professional Laundromat Background */}
          <div className="absolute inset-0">
            <div 
              className="absolute inset-0 bg-no-repeat"
              style={{ 
                backgroundImage: `url(${heroImage})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center center'
              }}
              role="img"
              aria-label="Modern laundromat interior with professional Dexter equipment"
            />
            {/* Dark Obsidian Glass Overlay for text readability */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#0A1628]/90 via-[#0A1628]/85 to-[#0A1628]/95" />
            {/* Subtle gold accent glow */}
            <div 
              className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[600px] h-[400px]"
              style={{ background: 'radial-gradient(ellipse at center, rgba(200,166,97,0.1) 0%, transparent 70%)' }}
            />
          </div>
          
          <div className="relative max-w-6xl mx-auto px-6 lg:px-8">
            <div className="text-center max-w-4xl mx-auto">
              <Badge variant="outline" className="mb-6 border-[#C8A661]/40 text-[#C8A661] bg-[#C8A661]/10" data-testid="badge-hero">
                <Users className="w-3 h-3 mr-1.5" />
                Built for the 74K-Member Facebook Community
              </Badge>
              
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight" data-testid="text-hero-title">
                The First Social Network for
                <span className="text-[#C8A661]"> Commercial Laundry</span>
              </h1>
              
              <p className="text-lg md:text-xl text-gray-300 mb-10 max-w-2xl mx-auto" data-testid="text-hero-subtitle">
                Connect with owners, buyers, brokers, technicians, and vendors. Share deals, get advice, find funding, and grow together in the industry's only dedicated community.
              </p>

              {/* Search Bar */}
              <div className="max-w-2xl mx-auto mb-8">
                <div className="flex flex-col sm:flex-row gap-3 bg-white/10 backdrop-blur-sm p-2 rounded-xl border border-white/10">
                  <div className="flex-1 relative">
                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <Input
                      type="text"
                      placeholder="Enter any address to analyze..."
                      value={searchAddress}
                      onChange={(e) => setSearchAddress(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAnalyze()}
                      className="pl-12 h-14 bg-white border-0 text-gray-900 placeholder:text-gray-500 text-lg"
                      data-testid="input-hero-address"
                    />
                  </div>
                  <Button 
                    onClick={handleAnalyze}
                    size="lg"
                    className="h-14 px-8 bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold text-lg"
                    data-testid="button-hero-analyze"
                  >
                    <Search className="w-5 h-5 mr-2" />
                    Analyze Location
                  </Button>
                </div>
                <p className="text-sm text-gray-400 mt-3">
                  Free analysis includes CLEANBI score, competition check, and demographics
                </p>
              </div>

              {/* Quick Stats */}
              <div className="flex flex-wrap justify-center gap-8 text-center">
                <div data-testid="stat-analyses">
                  <div className="text-3xl font-bold text-[#C8A661]">50,000+</div>
                  <div className="text-sm text-gray-400">Locations Analyzed</div>
                </div>
                <div className="hidden sm:block w-px bg-white/20" />
                <div data-testid="stat-states">
                  <div className="text-3xl font-bold text-white">All 50</div>
                  <div className="text-sm text-gray-400">States Covered</div>
                </div>
                <div className="hidden sm:block w-px bg-white/20" />
                <div data-testid="stat-funding">
                  <div className="text-3xl font-bold text-[#C8A661]">$1M+</div>
                  <div className="text-sm text-gray-400">Funding Available</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CREDIBILITY BAR */}
        <section className="py-6 bg-muted/30 border-y border-border" data-testid="section-credibility">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#C8A661]" />
                <span>Human-Verified Data</span>
              </div>
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#C8A661]" />
                <span>Industry-Leading Algorithms</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-[#C8A661]" />
                <span>Trusted Since 2024</span>
              </div>
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-[#C8A661]" />
                <span>4.9/5 Rating</span>
              </div>
            </div>
          </div>
        </section>

        {/* CORE TOOLS GRID */}
        <section className="py-20 bg-background" data-testid="section-tools">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-14">
              <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]">
                <Zap className="w-3 h-3 mr-1.5" />
                Platform Tools
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3" data-testid="text-tools-title">
                Everything You Need to Succeed
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Professional-grade tools built by industry experts for buyers, owners, and investors
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* CLEANBI Explorer */}
              <Link href="/cleanbi-explorer">
                <Card className="h-full border shadow-sm hover-elevate cursor-pointer group" data-testid="card-tool-cleanbi">
                  <div className="h-1 bg-[#C8A661]" />
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4 mb-4">
                      <div className="h-12 w-12 rounded-lg bg-[#0A1628] flex items-center justify-center flex-shrink-0">
                        <Target className="h-6 w-6 text-[#C8A661]" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-foreground group-hover:text-[#C8A661] transition-colors">
                          CLEANBI Location Score
                        </h3>
                        <p className="text-sm text-muted-foreground">17-factor analysis</p>
                      </div>
                    </div>
                    <p className="text-muted-foreground text-sm mb-4">
                      Analyze any address for laundromat potential. Get demographics, competition mapping, and a 0-100 investment grade.
                    </p>
                    <div className="flex items-center text-[#C8A661] text-sm font-medium">
                      Analyze Now <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </CardContent>
                </Card>
              </Link>

              {/* Marketplace */}
              <Link href="/laundromat-listings">
                <Card className="h-full border shadow-sm hover-elevate cursor-pointer group" data-testid="card-tool-marketplace">
                  <div className="h-1 bg-[#C8A661]" />
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4 mb-4">
                      <div className="h-12 w-12 rounded-lg bg-[#0A1628] flex items-center justify-center flex-shrink-0">
                        <Building2 className="h-6 w-6 text-[#C8A661]" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-foreground group-hover:text-[#C8A661] transition-colors">
                          Laundromat Marketplace
                        </h3>
                        <p className="text-sm text-muted-foreground">{stats?.listings || 150}+ active listings</p>
                      </div>
                    </div>
                    <p className="text-muted-foreground text-sm mb-4">
                      Browse verified laundromats for sale across all 50 states. Filter by price, revenue, and location.
                    </p>
                    <div className="flex items-center text-[#C8A661] text-sm font-medium">
                      View Listings <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </CardContent>
                </Card>
              </Link>

              {/* Calculators */}
              <Link href="/calculators">
                <Card className="h-full border shadow-sm hover-elevate cursor-pointer group" data-testid="card-tool-calculators">
                  <div className="h-1 bg-[#C8A661]" />
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4 mb-4">
                      <div className="h-12 w-12 rounded-lg bg-[#0A1628] flex items-center justify-center flex-shrink-0">
                        <Calculator className="h-6 w-6 text-[#C8A661]" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-foreground group-hover:text-[#C8A661] transition-colors">
                          Business Calculators
                        </h3>
                        <p className="text-sm text-muted-foreground">50+ formulas</p>
                      </div>
                    </div>
                    <p className="text-muted-foreground text-sm mb-4">
                      Valuation, ROI, break-even, and operational calculators. Make data-driven decisions.
                    </p>
                    <div className="flex items-center text-[#C8A661] text-sm font-medium">
                      Calculate Now <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </CardContent>
                </Card>
              </Link>

              {/* Funding */}
              <Link href="/funding">
                <Card className="h-full border shadow-sm hover-elevate cursor-pointer group" data-testid="card-tool-funding">
                  <div className="h-1 bg-[#C8A661]" />
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4 mb-4">
                      <div className="h-12 w-12 rounded-lg bg-[#0A1628] flex items-center justify-center flex-shrink-0">
                        <DollarSign className="h-6 w-6 text-[#C8A661]" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-foreground group-hover:text-[#C8A661] transition-colors">
                          Funding Partners
                        </h3>
                        <p className="text-sm text-muted-foreground">Up to $1M+ available</p>
                      </div>
                    </div>
                    <p className="text-muted-foreground text-sm mb-4">
                      Connect with SBA lenders, equipment financiers, and investor networks. Get pre-qualified.
                    </p>
                    <div className="flex items-center text-[#C8A661] text-sm font-medium">
                      Explore Options <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </CardContent>
                </Card>
              </Link>

              {/* Directory */}
              <Link href="/directory">
                <Card className="h-full border shadow-sm hover-elevate cursor-pointer group" data-testid="card-tool-directory">
                  <div className="h-1 bg-[#C8A661]" />
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4 mb-4">
                      <div className="h-12 w-12 rounded-lg bg-[#0A1628] flex items-center justify-center flex-shrink-0">
                        <ShoppingBag className="h-6 w-6 text-[#C8A661]" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-foreground group-hover:text-[#C8A661] transition-colors">
                          Vendor Directory
                        </h3>
                        <p className="text-sm text-muted-foreground">{stats?.vendors || 50}+ verified vendors</p>
                      </div>
                    </div>
                    <p className="text-muted-foreground text-sm mb-4">
                      Find equipment suppliers, service providers, and distributors. All vetted by our team.
                    </p>
                    <div className="flex items-center text-[#C8A661] text-sm font-medium">
                      Browse Directory <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </CardContent>
                </Card>
              </Link>

              {/* Service Guy AI */}
              <Link href="/service-guy-ai">
                <Card className="h-full border shadow-sm hover-elevate cursor-pointer group" data-testid="card-tool-serviceguy">
                  <div className="h-1 bg-[#C8A661]" />
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4 mb-4">
                      <div className="h-12 w-12 rounded-lg bg-[#0A1628] flex items-center justify-center flex-shrink-0">
                        <Wrench className="h-6 w-6 text-[#C8A661]" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-foreground group-hover:text-[#C8A661] transition-colors">
                          Service Guy AI
                        </h3>
                        <p className="text-sm text-muted-foreground">Equipment diagnostics</p>
                      </div>
                    </div>
                    <p className="text-muted-foreground text-sm mb-4">
                      AI-powered equipment troubleshooting. Identify error codes, get repair guides, order parts.
                    </p>
                    <div className="flex items-center text-[#C8A661] text-sm font-medium">
                      Get Diagnosis <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </div>
          </div>
        </section>

        {/* FEATURED LISTINGS */}
        <section className="py-20 bg-muted/30" data-testid="section-listings">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]">
                  <Building2 className="w-3 h-3 mr-1.5" />
                  Marketplace
                </Badge>
                <h2 className="text-3xl md:text-4xl font-bold text-foreground" data-testid="text-listings-title">
                  Featured Opportunities
                </h2>
                <p className="text-muted-foreground mt-2">
                  Verified laundromats for sale with detailed financials
                </p>
              </div>
              <Link href="/laundromat-listings">
                <Button variant="outline" className="border-[#C8A661]/40 text-[#C8A661] hover:bg-[#C8A661]/10" data-testid="button-view-all-listings">
                  View All Listings
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {(featuredListings?.slice(0, 6) || []).map((listing, idx) => (
                <Link key={listing.id || idx} href={`/listings/${listing.id}`}>
                  <Card className="h-full border shadow-sm hover-elevate cursor-pointer group" data-testid={`card-listing-${idx}`}>
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-3">
                        <Badge variant="outline" className="border-[#C8A661]/40 text-[#C8A661]">
                          {listing.featured ? 'Featured' : 'Active'}
                        </Badge>
                        {listing.state && (
                          <span className="text-sm text-muted-foreground">{listing.city}, {listing.state}</span>
                        )}
                      </div>
                      <h3 className="text-lg font-semibold text-foreground mb-3 group-hover:text-[#C8A661] transition-colors line-clamp-2">
                        {listing.title || 'Laundromat Opportunity'}
                      </h3>
                      <div className="flex items-center justify-between text-sm">
                        <div>
                          <div className="text-muted-foreground">Asking Price</div>
                          <div className="font-bold text-foreground">{listing.askingPrice || 'Contact'}</div>
                        </div>
                        {listing.monthlyRevenue && (
                          <div className="text-right">
                            <div className="text-muted-foreground">Monthly Rev</div>
                            <div className="font-bold text-[#C8A661]">{listing.monthlyRevenue}</div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
              
              {(!featuredListings || featuredListings.length === 0) && (
                <>
                  {[1, 2, 3].map((i) => (
                    <Card key={i} className="h-full border shadow-sm">
                      <CardContent className="p-6">
                        <div className="animate-pulse">
                          <div className="h-4 bg-muted rounded w-20 mb-4" />
                          <div className="h-6 bg-muted rounded w-full mb-2" />
                          <div className="h-6 bg-muted rounded w-3/4 mb-4" />
                          <div className="flex justify-between">
                            <div className="h-8 bg-muted rounded w-24" />
                            <div className="h-8 bg-muted rounded w-24" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </>
              )}
            </div>
          </div>
        </section>

        {/* EXPERT CONSULTATION */}
        <section className="py-20 bg-[#0A1628]" data-testid="section-consultation">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661] bg-[#C8A661]/10">
                  <Star className="w-3 h-3 mr-1.5" />
                  Expert Consultation
                </Badge>
                <h2 className="text-3xl md:text-4xl font-bold text-white mb-4" data-testid="text-consultation-title">
                  Talk to Industry Veterans
                </h2>
                <p className="text-gray-300 mb-6">
                  Get personalized guidance from experts with 50+ years of combined laundromat experience. 
                  From deal analysis to operational optimization.
                </p>
                <ul className="space-y-3 mb-8">
                  <li className="flex items-center gap-3 text-gray-300">
                    <CheckCircle className="w-5 h-5 text-[#C8A661] flex-shrink-0" />
                    1-on-1 consultation with Larry Larsen
                  </li>
                  <li className="flex items-center gap-3 text-gray-300">
                    <CheckCircle className="w-5 h-5 text-[#C8A661] flex-shrink-0" />
                    Deal review and due diligence support
                  </li>
                  <li className="flex items-center gap-3 text-gray-300">
                    <CheckCircle className="w-5 h-5 text-[#C8A661] flex-shrink-0" />
                    Operational optimization strategies
                  </li>
                  <li className="flex items-center gap-3 text-gray-300">
                    <CheckCircle className="w-5 h-5 text-[#C8A661] flex-shrink-0" />
                    Exit planning and valuation guidance
                  </li>
                </ul>
                <div className="flex flex-wrap gap-4">
                  <Link href="/larry-larsen">
                    <Button size="lg" className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold" data-testid="button-book-consultation">
                      <Phone className="w-4 h-4 mr-2" />
                      Book Consultation
                    </Button>
                  </Link>
                  <Link href="/ai-consultation-council">
                    <Button size="lg" variant="outline" className="border-[#C8A661]/40 text-[#C8A661] hover:bg-[#C8A661]/10" data-testid="button-ai-council">
                      Try AI Analysis First
                    </Button>
                  </Link>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <Card className="bg-white/5 border-white/10">
                  <CardContent className="p-6 text-center">
                    <div className="text-4xl font-bold text-[#C8A661] mb-2">50+</div>
                    <div className="text-sm text-gray-400">Years Experience</div>
                  </CardContent>
                </Card>
                <Card className="bg-white/5 border-white/10">
                  <CardContent className="p-6 text-center">
                    <div className="text-4xl font-bold text-white mb-2">500+</div>
                    <div className="text-sm text-gray-400">Deals Reviewed</div>
                  </CardContent>
                </Card>
                <Card className="bg-white/5 border-white/10">
                  <CardContent className="p-6 text-center">
                    <div className="text-4xl font-bold text-white mb-2">$50M+</div>
                    <div className="text-sm text-gray-400">Value Analyzed</div>
                  </CardContent>
                </Card>
                <Card className="bg-white/5 border-white/10">
                  <CardContent className="p-6 text-center">
                    <div className="text-4xl font-bold text-[#C8A661] mb-2">4.9</div>
                    <div className="text-sm text-gray-400">Client Rating</div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* TESTIMONIALS */}
        <section className="py-20 bg-background" data-testid="section-testimonials">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-14">
              <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]">
                <MessageSquare className="w-3 h-3 mr-1.5" />
                Testimonials
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3" data-testid="text-testimonials-title">
                Trusted by Industry Professionals
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                See how WashBizHub has helped operators and investors make smarter decisions
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              <Card className="border shadow-sm" data-testid="testimonial-0">
                <CardContent className="p-6">
                  <div className="flex gap-1 mb-4">
                    {[1,2,3,4,5].map(i => <Star key={i} className="w-4 h-4 fill-[#C8A661] text-[#C8A661]" />)}
                  </div>
                  <p className="text-foreground mb-6 leading-relaxed">
                    "CLEANBI saved me from a $180K mistake. The location I was about to buy scored 42 - turns out there were 6 competitors within 2 miles I didn't know about."
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#0A1628] flex items-center justify-center text-[#C8A661] font-bold">MR</div>
                    <div>
                      <div className="font-semibold text-foreground">Mike R.</div>
                      <div className="text-sm text-muted-foreground">Dallas, TX</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border shadow-sm" data-testid="testimonial-1">
                <CardContent className="p-6">
                  <div className="flex gap-1 mb-4">
                    {[1,2,3,4,5].map(i => <Star key={i} className="w-4 h-4 fill-[#C8A661] text-[#C8A661]" />)}
                  </div>
                  <p className="text-foreground mb-6 leading-relaxed">
                    "I've bought 3 laundromats using WashBizHub. The scoring system is scary accurate - my highest scoring location is now my best performer."
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#0A1628] flex items-center justify-center text-[#C8A661] font-bold">SL</div>
                    <div>
                      <div className="font-semibold text-foreground">Sarah L.</div>
                      <div className="text-sm text-muted-foreground">Phoenix, AZ</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border shadow-sm" data-testid="testimonial-2">
                <CardContent className="p-6">
                  <div className="flex gap-1 mb-4">
                    {[1,2,3,4,5].map(i => <Star key={i} className="w-4 h-4 fill-[#C8A661] text-[#C8A661]" />)}
                  </div>
                  <p className="text-foreground mb-6 leading-relaxed">
                    "As a broker, I use CLEANBI for every listing. It gives my buyers confidence and speeds up deals. Worth every penny of the Pro subscription."
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#0A1628] flex items-center justify-center text-[#C8A661] font-bold">JT</div>
                    <div>
                      <div className="font-semibold text-foreground">James T.</div>
                      <div className="text-sm text-muted-foreground">Atlanta, GA</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* RESOURCES */}
        <section className="py-20 bg-muted/30" data-testid="section-resources">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-14">
              <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]">
                <BookOpen className="w-3 h-3 mr-1.5" />
                Learn & Grow
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3" data-testid="text-resources-title">
                Free Resources & Education
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Industry guides, templates, and courses to help you succeed
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Link href="/blog">
                <Card className="h-full border shadow-sm hover-elevate cursor-pointer group" data-testid="card-resource-blog">
                  <CardContent className="p-6 text-center">
                    <div className="w-12 h-12 mx-auto rounded-lg bg-[#0A1628] flex items-center justify-center mb-4">
                      <FileText className="w-6 h-6 text-[#C8A661]" />
                    </div>
                    <h3 className="font-bold text-foreground mb-2 group-hover:text-[#C8A661] transition-colors">Industry Blog</h3>
                    <p className="text-sm text-muted-foreground">Expert articles & guides</p>
                  </CardContent>
                </Card>
              </Link>

              <Link href="/courses">
                <Card className="h-full border shadow-sm hover-elevate cursor-pointer group" data-testid="card-resource-courses">
                  <CardContent className="p-6 text-center">
                    <div className="w-12 h-12 mx-auto rounded-lg bg-[#0A1628] flex items-center justify-center mb-4">
                      <Play className="w-6 h-6 text-[#C8A661]" />
                    </div>
                    <h3 className="font-bold text-foreground mb-2 group-hover:text-[#C8A661] transition-colors">Courses</h3>
                    <p className="text-sm text-muted-foreground">Learn from experts</p>
                  </CardContent>
                </Card>
              </Link>

              <Link href="/template-vault">
                <Card className="h-full border shadow-sm hover-elevate cursor-pointer group" data-testid="card-resource-templates">
                  <CardContent className="p-6 text-center">
                    <div className="w-12 h-12 mx-auto rounded-lg bg-[#0A1628] flex items-center justify-center mb-4">
                      <FileText className="w-6 h-6 text-[#C8A661]" />
                    </div>
                    <h3 className="font-bold text-foreground mb-2 group-hover:text-[#C8A661] transition-colors">Template Vault</h3>
                    <p className="text-sm text-muted-foreground">Business documents</p>
                  </CardContent>
                </Card>
              </Link>

              <Link href="/resources">
                <Card className="h-full border shadow-sm hover-elevate cursor-pointer group" data-testid="card-resource-guides">
                  <CardContent className="p-6 text-center">
                    <div className="w-12 h-12 mx-auto rounded-lg bg-[#0A1628] flex items-center justify-center mb-4">
                      <BookOpen className="w-6 h-6 text-[#C8A661]" />
                    </div>
                    <h3 className="font-bold text-foreground mb-2 group-hover:text-[#C8A661] transition-colors">Free Guides</h3>
                    <p className="text-sm text-muted-foreground">Due diligence & more</p>
                  </CardContent>
                </Card>
              </Link>
            </div>
          </div>
        </section>

        {/* TRUSTED PARTNERS - White background for visibility */}
        <section className="py-12 bg-white" data-testid="section-partners">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-8">
              <p className="text-xs uppercase tracking-widest text-gray-500 mb-1">Trusted By</p>
              <h3 className="text-lg font-semibold text-gray-900">Industry Leaders</h3>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-10 md:gap-16">
              <a 
                href="https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry"
                target="_blank"
                rel="noopener noreferrer"
                className="group"
                data-testid="link-partner-aadvantage"
              >
                <img 
                  src={aadvantageLogo} 
                  alt="AAdvantage Laundry Systems" 
                  className="h-12 md:h-14 w-auto object-contain opacity-90 group-hover:opacity-100 transition-opacity"
                />
              </a>
              <a 
                href="https://Dexter.com"
                target="_blank"
                rel="noopener noreferrer"
                className="group"
                data-testid="link-partner-dexter"
              >
                <img 
                  src={dexterLogo} 
                  alt="Dexter Laundry" 
                  className="h-14 md:h-16 w-auto object-contain opacity-90 group-hover:opacity-100 transition-opacity"
                />
              </a>
              <a 
                href="https://atmdepot.com/laundromat"
                target="_blank"
                rel="noopener noreferrer"
                className="group"
                data-testid="link-partner-atmdepot"
              >
                <img 
                  src={atmDepotLogo} 
                  alt="ATM Depot - The Ultimate Side Hustle" 
                  className="h-14 md:h-16 w-auto object-contain rounded-full opacity-90 group-hover:opacity-100 transition-opacity"
                />
              </a>
            </div>
          </div>
        </section>

        {/* NEWSLETTER SIGNUP */}
        <section className="py-16 bg-muted/30" data-testid="section-newsletter">
          <div className="max-w-3xl mx-auto px-6 lg:px-8 text-center">
            <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661] bg-[#C8A661]/10">
              <MessageSquare className="w-3 h-3 mr-1.5" />
              Stay Informed
            </Badge>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
              Get Industry Insights Delivered
            </h2>
            <p className="text-muted-foreground mb-6 max-w-xl mx-auto">
              Get market updates, deal alerts, and expert tips from the laundry industry's largest community.
            </p>
            <NewsletterForm />
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="py-24 bg-[#0A1628]" data-testid="section-cta">
          <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4" data-testid="text-cta-title">
              Ready to Find Your Next Opportunity?
            </h2>
            <p className="text-gray-300 mb-8 max-w-2xl mx-auto">
              The dedicated platform for the laundry industry's 74K Facebook community. Make smarter investments.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/cleanbi-explorer">
                <Button size="lg" className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold" data-testid="button-cta-analyze">
                  <Search className="w-4 h-4 mr-2" />
                  Analyze a Location
                </Button>
              </Link>
              <Link href="/laundromat-listings">
                <Button size="lg" variant="outline" className="border-[#C8A661]/40 text-[#C8A661] hover:bg-[#C8A661]/10" data-testid="button-cta-browse">
                  Browse Listings
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="py-16 bg-[#0A1628] border-t border-white/10" data-testid="section-footer">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="grid md:grid-cols-4 gap-10 mb-12">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <img src={logoUrl} alt="WashBizHub" className="h-12 w-auto" />
                  <span className="text-xl font-bold text-white">WashBizHub</span>
                </div>
                <p className="text-gray-400 text-sm mb-4">
                  The complete platform for laundromat buyers, owners, and investors.
                </p>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <Shield className="w-4 h-4" />
                  <span>Human-Verified Data</span>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-white mb-4">Tools</h4>
                <ul className="space-y-2 text-sm">
                  <li><Link href="/cleanbi-explorer" className="text-gray-400 hover:text-[#C8A661] transition-colors">CLEANBI Analysis</Link></li>
                  <li><Link href="/laundromat-listings" className="text-gray-400 hover:text-[#C8A661] transition-colors">Marketplace</Link></li>
                  <li><Link href="/calculators" className="text-gray-400 hover:text-[#C8A661] transition-colors">Calculators</Link></li>
                  <li><Link href="/service-guy" className="text-gray-400 hover:text-[#C8A661] transition-colors">Service Guy AI</Link></li>
                </ul>
              </div>

              <div>
                <h4 className="font-semibold text-white mb-4">Resources</h4>
                <ul className="space-y-2 text-sm">
                  <li><Link href="/blog" className="text-gray-400 hover:text-[#C8A661] transition-colors">Blog</Link></li>
                  <li><Link href="/courses" className="text-gray-400 hover:text-[#C8A661] transition-colors">Courses</Link></li>
                  <li><Link href="/template-vault" className="text-gray-400 hover:text-[#C8A661] transition-colors">Templates</Link></li>
                  <li><Link href="/directory" className="text-gray-400 hover:text-[#C8A661] transition-colors">Vendor Directory</Link></li>
                </ul>
              </div>

              <div>
                <h4 className="font-semibold text-white mb-4">Company</h4>
                <ul className="space-y-2 text-sm">
                  <li><Link href="/about" className="text-gray-400 hover:text-[#C8A661] transition-colors">About Us</Link></li>
                  <li><Link href="/pricing" className="text-gray-400 hover:text-[#C8A661] transition-colors">Pricing</Link></li>
                  <li><Link href="/contact" className="text-gray-400 hover:text-[#C8A661] transition-colors">Contact</Link></li>
                  <li><a href="https://facebook.com/groups/thelaundromat" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-[#C8A661] transition-colors">Facebook Group</a></li>
                </ul>
              </div>
            </div>

            <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-gray-500">
              <div>© {new Date().getFullYear()} WashBizHub. All rights reserved.</div>
              <div className="flex items-center gap-6">
                <Link href="/privacy" className="hover:text-[#C8A661] transition-colors">Privacy</Link>
                <Link href="/terms" className="hover:text-[#C8A661] transition-colors">Terms</Link>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
