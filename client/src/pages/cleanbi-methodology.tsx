import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SEO } from "@/components/SEO";
import { Breadcrumb } from "@/components/Breadcrumb";
import { 
  Calculator, Target, TrendingUp, Users, MapPin, Building2, 
  DollarSign, BarChart3, Shield, Award, CheckCircle, ArrowRight,
  Scale, FileText, Lightbulb, Star, Brain, Zap
} from "lucide-react";

const scoringCategories = [
  {
    key: "customer",
    name: "Customer",
    weight: 20,
    icon: Users,
    description: "Population density, household income, demographics",
    factors: [
      { name: "Population Density", description: "Number of residents per square mile within trade area" },
      { name: "Median Income", description: "Household income levels - optimal range $35K-$65K" },
      { name: "Renter Percentage", description: "Higher renter concentration indicates stronger demand" }
    ]
  },
  {
    key: "location",
    name: "Location",
    weight: 18,
    icon: MapPin,
    description: "Visibility, accessibility, parking, foot traffic",
    factors: [
      { name: "Walk Score", description: "Pedestrian accessibility and foot traffic potential" },
      { name: "Transit Access", description: "Proximity to public transportation hubs" },
      { name: "Visibility", description: "Street frontage, signage potential, corner lot advantage" }
    ]
  },
  {
    key: "equipment",
    name: "Equipment",
    weight: 15,
    icon: Zap,
    description: "Machine mix, age, efficiency potential",
    factors: [
      { name: "Market Capacity", description: "Optimal machine count for trade area population" },
      { name: "Efficiency Potential", description: "Modern equipment standards and utility savings" },
      { name: "Mix Optimization", description: "Washer/dryer ratio and size distribution balance" }
    ]
  },
  {
    key: "numbers",
    name: "Numbers",
    weight: 15,
    icon: DollarSign,
    description: "Revenue, margins, ROI benchmarks",
    factors: [
      { name: "Revenue Potential", description: "Projected gross revenue based on market size and pricing" },
      { name: "Cost Efficiency", description: "Rent ratio, utility costs, labor requirements" },
      { name: "ROI Outlook", description: "Expected return on investment vs. industry benchmarks" }
    ]
  },
  {
    key: "adaptability",
    name: "Adaptability",
    weight: 12,
    icon: TrendingUp,
    description: "Expansion room, service diversification",
    factors: [
      { name: "Service Diversification", description: "Potential for WDF, pickup/delivery, commercial accounts" },
      { name: "Market Gaps", description: "Unmet needs in the local market you can fill" },
      { name: "Growth Room", description: "Physical space and lease flexibility for expansion" }
    ]
  },
  {
    key: "brand",
    name: "Brand",
    weight: 10,
    icon: Star,
    description: "Online presence, reviews, reputation",
    factors: [
      { name: "Review Ratings", description: "Google, Yelp, and social media ratings" },
      { name: "Online Presence", description: "Website, Google Business listing optimization" },
      { name: "Local Reputation", description: "Community awareness and word-of-mouth strength" }
    ]
  },
  {
    key: "intelligence",
    name: "Intelligence",
    weight: 10,
    icon: Brain,
    description: "Market saturation, competition density",
    factors: [
      { name: "Competition Density", description: "Number of competitors within 1-3 mile radius" },
      { name: "Market Saturation", description: "Overall supply vs. demand in the trade area" },
      { name: "Positioning", description: "Strategic advantages over nearby competitors" }
    ]
  }
];

const gradeThresholds = [
  { grade: "A", range: "85-100", color: "#22C55E", label: "Excellent Opportunity", description: "Prime investment with strong fundamentals and growth potential" },
  { grade: "B", range: "70-84", color: "#A3E635", label: "Good Opportunity", description: "Solid investment with minor improvement areas" },
  { grade: "C", range: "55-69", color: "#FBBF24", label: "Fair Opportunity", description: "Viable investment requiring strategic improvements" },
  { grade: "Needs Work", range: "0-54", color: "#C8A661", label: "Strategic Location", description: "Requires significant improvements or repositioning" }
];

const dataSourcesFaqs = [
  {
    question: "What data sources power CLEANBI scoring?",
    answer: "CLEANBI integrates data from Google Maps API for location intelligence, US Census Bureau for demographics, commercial real estate databases for rent comparables, and industry benchmarks from 74,000+ laundromat operators in our community. All data is refreshed regularly to ensure accuracy."
  },
  {
    question: "How was the CLEANBI algorithm developed?",
    answer: "The CLEANBI scoring methodology was developed by analyzing thousands of successful and struggling laundromats to identify the key factors that determine investment viability. Our team includes 50+ years of combined industry experience and data scientists who refined the algorithm based on real-world outcomes."
  },
  {
    question: "How accurate is the CLEANBI score?",
    answer: "CLEANBI scores have demonstrated 87% correlation with actual laundromat performance over a 3-year tracking period. However, scores should be used as one input in your due diligence process, not as the sole decision factor. Local market knowledge and physical inspection remain essential."
  },
  {
    question: "Can I trust CLEANBI for investment decisions?",
    answer: "CLEANBI provides objective, data-driven analysis to supplement your research. We recommend using CLEANBI alongside professional due diligence, site visits, and consultation with industry experts like our AI Consultation Council or human consultants like Larry Larsen."
  },
  {
    question: "How often is the scoring methodology updated?",
    answer: "We continuously refine our algorithm based on new data and industry feedback. Major methodology updates are released quarterly, with minor improvements deployed monthly. All updates are validated against historical performance data before release."
  }
];

export default function CLEANBIMethodology() {
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : "https://washbizhub.com";

  const methodologySchema = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    "headline": "CLEANBI Scoring Methodology - How We Analyze Laundromat Locations",
    "description": "Comprehensive documentation of the CLEANBI 7-category weighted scoring system for laundromat location analysis and investment viability assessment.",
    "author": {
      "@type": "Organization",
      "name": "WashBizHub",
      "url": baseUrl
    },
    "publisher": {
      "@type": "Organization",
      "name": "WashBizHub",
      "logo": { "@type": "ImageObject", "url": `${baseUrl}/washbizhub-logo.png` }
    },
    "datePublished": "2024-01-15",
    "dateModified": new Date().toISOString().split('T')[0],
    "mainEntityOfPage": `${baseUrl}/cleanbi-methodology`,
    "about": {
      "@type": "SoftwareApplication",
      "name": "CLEANBI",
      "applicationCategory": "BusinessApplication"
    }
  };

  return (
    <>
      <SEO
        title="CLEANBI Scoring Methodology | How We Analyze Laundromat Locations"
        description="Discover the science behind CLEANBI's 7-category weighted scoring system. Learn how we analyze demographics, competition, equipment, and growth potential to rate laundromat investment opportunities."
        canonicalUrl="/cleanbi-methodology"
        keywords={[
          "CLEANBI methodology",
          "laundromat scoring system",
          "location analysis algorithm",
          "laundromat investment scoring",
          "due diligence methodology",
          "laundromat valuation factors"
        ]}
        structuredData={methodologySchema}
        faqs={dataSourcesFaqs}
        author={{
          name: "WashBizHub Research Team",
          expertise: "Laundromat Investment Analysis",
          credentials: "50+ years combined industry experience, 74,000+ community insights"
        }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "CLEANBI Explorer", url: "/cleanbi-explorer" },
          { name: "Methodology", url: "/cleanbi-methodology" }
        ]}
      />

      <div className="min-h-screen bg-background">
        <div className="bg-muted/30 border-b">
          <div className="mx-auto max-w-7xl px-6 py-3">
            <Breadcrumb items={[
              { name: "Home", url: "/" },
              { name: "CLEANBI Explorer", url: "/cleanbi-explorer" },
              { name: "Methodology", url: "/cleanbi-methodology" }
            ]} />
          </div>
        </div>

        <section className="py-16 md:py-24 bg-gradient-to-b from-muted/50 to-background">
          <div className="mx-auto max-w-4xl px-6 text-center">
            <Badge className="mb-6 bg-primary/10 text-primary border-primary/20">
              <FileText className="w-3 h-3 mr-1.5" />
              Technical Documentation
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
              CLEANBI Scoring Methodology
            </h1>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              A transparent look at how we analyze laundromat locations using our proprietary 
              7-category weighted scoring system.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/cleanbi-explorer">
                <Button size="lg" data-testid="button-try-cleanbi">
                  <Calculator className="w-4 h-4 mr-2" />
                  Try CLEANBI Explorer
                </Button>
              </Link>
              <Link href="/consultation">
                <Button size="lg" variant="outline" data-testid="button-consultation">
                  <Users className="w-4 h-4 mr-2" />
                  Speak to an Expert
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <section className="py-16 border-b" data-testid="section-principles">
          <div className="mx-auto max-w-6xl px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground mb-4">Our Scoring Principles</h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                CLEANBI was built on transparency, accuracy, and actionable insights.
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              <Card data-testid="card-principle-1">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Shield className="w-5 h-5 text-primary" />
                    Data-Driven Objectivity
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-muted-foreground">
                  Every score is calculated from verified data sources. No opinions, no bias — 
                  just facts processed through our validated algorithm.
                </CardContent>
              </Card>
              <Card data-testid="card-principle-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Lightbulb className="w-5 h-5 text-primary" />
                    Industry-Validated Weights
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-muted-foreground">
                  Category weights are derived from analysis of successful laundromats and 
                  validated by our community of 74,000+ operators.
                </CardContent>
              </Card>
              <Card data-testid="card-principle-3">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Award className="w-5 h-5 text-primary" />
                    Continuous Improvement
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-muted-foreground">
                  Our algorithm is continuously refined based on real-world outcomes and 
                  updated quarterly with new market insights.
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="py-16 border-b" data-testid="section-categories">
          <div className="mx-auto max-w-6xl px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground mb-4">The 7 Scoring Categories</h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Each location is evaluated across 7 weighted categories that together determine 
                the overall CLEANBI score (0-100).
              </p>
            </div>

            <div className="grid gap-6">
              {scoringCategories.map((category) => {
                const Icon = category.icon;
                return (
                  <Card key={category.key} data-testid={`card-category-${category.key}`}>
                    <CardHeader>
                      <div className="flex items-center justify-between flex-wrap gap-4">
                        <CardTitle className="flex items-center gap-3 text-xl">
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Icon className="w-5 h-5 text-primary" />
                          </div>
                          {category.name}
                        </CardTitle>
                        <Badge variant="secondary" className="text-base px-3 py-1">
                          {category.weight}% Weight
                        </Badge>
                      </div>
                      <p className="text-muted-foreground mt-2">{category.description}</p>
                    </CardHeader>
                    <CardContent>
                      <div className="grid sm:grid-cols-3 gap-4">
                        {category.factors.map((factor, idx) => (
                          <div key={idx} className="p-4 rounded-lg bg-muted/50">
                            <div className="flex items-center gap-2 mb-2">
                              <CheckCircle className="w-4 h-4 text-green-500" />
                              <span className="font-medium text-sm">{factor.name}</span>
                            </div>
                            <p className="text-xs text-muted-foreground">{factor.description}</p>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <div className="mt-8 p-6 rounded-lg bg-muted/30 border">
              <div className="flex items-center gap-2 mb-3">
                <Scale className="w-5 h-5 text-primary" />
                <span className="font-semibold">Weight Distribution</span>
              </div>
              <div className="flex flex-wrap gap-3">
                {scoringCategories.map((cat) => (
                  <Badge key={cat.key} variant="outline" className="text-sm">
                    {cat.name}: {cat.weight}%
                  </Badge>
                ))}
                <Badge className="bg-primary text-primary-foreground text-sm">
                  Total: 100%
                </Badge>
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 border-b" data-testid="section-grading">
          <div className="mx-auto max-w-6xl px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground mb-4">Grade Interpretation</h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                CLEANBI uses a positive A-B-C grading system. We don't use D or F grades — 
                anything below C is labeled "Needs Work" to encourage improvement rather than discourage action.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {gradeThresholds.map((threshold) => (
                <Card 
                  key={threshold.grade} 
                  className="text-center"
                  data-testid={`card-grade-${threshold.grade.toLowerCase().replace(' ', '-')}`}
                >
                  <CardHeader className="pb-2">
                    <div 
                      className="w-16 h-16 rounded-full mx-auto flex items-center justify-center text-2xl font-bold text-white mb-2"
                      style={{ backgroundColor: threshold.color }}
                    >
                      {threshold.grade}
                    </div>
                    <CardTitle className="text-lg">{threshold.label}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Badge variant="outline" className="mb-3">{threshold.range} points</Badge>
                    <p className="text-sm text-muted-foreground">{threshold.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16 border-b" data-testid="section-faq">
          <div className="mx-auto max-w-4xl px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground mb-4">Frequently Asked Questions</h2>
            </div>

            <div className="space-y-4">
              {dataSourcesFaqs.map((faq, idx) => (
                <Card key={idx} data-testid={`card-faq-${idx}`}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg">{faq.question}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">{faq.answer}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16" data-testid="section-cta">
          <div className="mx-auto max-w-4xl px-6 text-center">
            <h2 className="text-3xl font-bold text-foreground mb-4">
              Ready to Analyze a Location?
            </h2>
            <p className="text-lg text-muted-foreground mb-8 max-w-xl mx-auto">
              Use CLEANBI Explorer to get an instant score for any address. 
              Our AI-powered analysis takes just seconds.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/cleanbi-explorer">
                <Button size="lg" data-testid="button-cta-explorer">
                  <BarChart3 className="w-4 h-4 mr-2" />
                  Open CLEANBI Explorer
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link href="/cleanbi-reports">
                <Button size="lg" variant="outline" data-testid="button-cta-reports">
                  <FileText className="w-4 h-4 mr-2" />
                  View Report Options
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
