import { Link } from "wouter";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { 
  Megaphone, Eye, Mail, Star, CheckCircle, 
  ArrowRight, BarChart3, Users, TrendingUp, Shield, Award, HelpCircle
} from "lucide-react";

const ADVERTISING_FAQS = [
  {
    question: "How do I advertise my laundromat?",
    answer: "Advertise effectively through: 1) Industry platforms like WashBizHub reaching 74K+ professionals, 2) Google Ads targeting local searches, 3) Social media on Facebook/Instagram, 4) Local SEO optimization. WashBizHub offers B2B advertising packages starting at $149/month."
  },
  {
    question: "What are the best laundromat marketing ideas?",
    answer: "Top marketing ideas include: loyalty programs, referral bonuses, apartment complex partnerships, wash-dry-fold services, community events, strong social media presence, optimized Google Business Profile, and advertising on industry platforms like WashBizHub."
  },
  {
    question: "How much should I budget for laundromat advertising?",
    answer: "Budget 3-5% of gross revenue for marketing. For a store grossing $15,000/month, that's $450-750/month across Google Ads, social media, and B2B advertising on industry platforms."
  },
  {
    question: "What is the ROI of advertising on WashBizHub?",
    answer: "WashBizHub delivers strong ROI with 74,000+ monthly visitors who are laundromat owners, operators, and investors. Average click-through rates of 2.5-7.1% far exceed industry averages. Packages start at $149/month."
  }
];

const AD_PRODUCTS = [
  {
    id: "homepage-banner",
    name: "Homepage Banner",
    description: "Premium banner placement on the homepage. Maximum visibility to all visitors.",
    price: 499,
    period: "month",
    icon: Eye,
    features: [
      "Prime homepage placement",
      "Desktop & mobile optimized",
      "30-day rotation",
      "Click tracking analytics",
      "50,000+ monthly impressions"
    ],
    tier: "Premium"
  },
  {
    id: "category-sponsor",
    name: "Category Sponsorship",
    description: "Sponsored placement at the top of Equipment, Parts, or Services category pages.",
    price: 299,
    period: "month",
    icon: Star,
    features: [
      "Category page header",
      "Target specific audience",
      "Logo + description",
      "Link to your listing",
      "20,000+ category views"
    ],
    tier: "Featured"
  },
  {
    id: "spotlight",
    name: "Featured Spotlight",
    description: "Rotating spotlight placement in search results and listing pages.",
    price: 199,
    period: "month",
    icon: TrendingUp,
    features: [
      "Search result highlighting",
      "Listing page sidebar",
      "Weekly refresh",
      "Performance reports",
      "15,000+ impressions"
    ],
    tier: "Standard"
  },
  {
    id: "newsletter",
    name: "Newsletter Sponsorship",
    description: "Sponsored placement in our weekly newsletter reaching 10,000+ subscribers.",
    price: 149,
    period: "one-time",
    icon: Mail,
    features: [
      "10,000+ email subscribers",
      "Top newsletter placement",
      "Logo + 100-word description",
      "Direct link to your site",
      "Open rate tracking"
    ],
    tier: "Standard"
  }
];

const STATS = [
  { value: "74,000+", label: "Monthly Visitors" },
  { value: "10,000+", label: "Newsletter Subscribers" },
  { value: "92%", label: "Industry Professionals" },
  { value: "4.2%", label: "Average CTR" }
];

const AUDIENCE = [
  { segment: "Laundromat Owners", percent: 45 },
  { segment: "Investors & Buyers", percent: 25 },
  { segment: "Brokers & Agents", percent: 15 },
  { segment: "Service Providers", percent: 15 }
];

const structuredData = {
  "@context": "https://schema.org",
  "@type": "Service",
  "name": "WashBizHub Advertising",
  "description": "Premium advertising placements reaching 74,000+ laundromat industry professionals monthly.",
  "url": "https://washbizhub.com/advertise",
  "provider": {
    "@type": "Organization",
    "name": "WashBizHub",
    "url": "https://washbizhub.com"
  },
  "serviceType": "Digital Advertising",
  "areaServed": {
    "@type": "Country",
    "name": "United States"
  },
  "hasOfferCatalog": {
    "@type": "OfferCatalog",
    "name": "Advertising Options",
    "itemListElement": AD_PRODUCTS.map(p => ({
      "@type": "Offer",
      "name": p.name,
      "description": p.description,
      "price": p.price,
      "priceCurrency": "USD"
    }))
  },
  "audience": {
    "@type": "Audience",
    "audienceType": "Laundromat Industry Professionals",
    "geographicArea": {
      "@type": "Country",
      "name": "United States"
    }
  }
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://washbizhub.com" },
    { "@type": "ListItem", "position": 2, "name": "Advertise", "item": "https://washbizhub.com/advertise" }
  ]
};

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": ADVERTISING_FAQS.map(faq => ({
    "@type": "Question",
    "name": faq.question,
    "acceptedAnswer": {
      "@type": "Answer",
      "text": faq.answer
    }
  }))
};

function AdCard({ product }: { product: typeof AD_PRODUCTS[0] }) {
  const Icon = product.icon;
  
  return (
    <Card className="overflow-hidden hover-elevate" data-testid={`card-ad-${product.id}`}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-2 mb-4">
          <div className="w-12 h-12 rounded-lg bg-[#0A1628] flex items-center justify-center">
            <Icon className="w-6 h-6 text-[#C8A661]" />
          </div>
          <Badge variant="outline">{product.tier}</Badge>
        </div>
        
        <h3 className="text-xl font-bold text-foreground mb-2">{product.name}</h3>
        <p className="text-sm text-muted-foreground mb-4">{product.description}</p>
        
        <ul className="space-y-2 mb-6">
          {product.features.map((f, i) => (
            <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
              <CheckCircle className="w-4 h-4 text-[#C8A661] shrink-0" />
              {f}
            </li>
          ))}
        </ul>
        
        <div className="flex items-center justify-between pt-4 border-t">
          <div>
            <span className="text-2xl font-bold text-[#C8A661]">${product.price}</span>
            <span className="text-sm text-muted-foreground">
              /{product.period === "one-time" ? "placement" : product.period}
            </span>
          </div>
          <Button data-testid={`button-book-${product.id}`}>Book Now</Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Advertise() {
  return (
    <>
      <Helmet>
        <title>Advertise to Laundromat Owners | 74K+ Monthly Visitors | WashBizHub</title>
        <meta name="description" content="Reach 74,000+ laundromat industry professionals. Premium advertising placements for equipment vendors, service providers, and industry partners. 4.2% average CTR." />
        <meta name="keywords" content="laundromat advertising, laundry industry marketing, equipment vendor advertising, laundromat banner ads" />
        <link rel="canonical" href="https://washbizhub.com/advertise" />
        <meta property="og:title" content="Advertise to Laundromat Owners | WashBizHub" />
        <meta property="og:description" content="Reach 74,000+ laundromat industry professionals. Premium banner ads, sponsorships, and newsletter placements." />
        <meta property="og:url" content="https://washbizhub.com/advertise" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
      </Helmet>

      <main className="min-h-screen bg-background pt-20">
        {/* Hero Section */}
        <section className="py-16 bg-[#0A1628]">
          <div className="max-w-6xl mx-auto px-6 text-center">
            <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]">
              <Megaphone className="w-3 h-3 mr-1.5" />
              Advertising
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Reach the Laundromat Industry
            </h1>
            <p className="text-gray-300 max-w-2xl mx-auto mb-8">
              Connect with 74,000+ laundromat owners, investors, and industry professionals through premium advertising placements.
            </p>
            
            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mx-auto mt-12">
              {STATS.map((stat, i) => (
                <div key={i} className="text-center">
                  <div className="text-3xl font-bold text-[#C8A661]">{stat.value}</div>
                  <div className="text-sm text-gray-400">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* E-E-A-T Trust Signals */}
        <section className="py-8 bg-muted/20 border-b">
          <div className="max-w-6xl mx-auto px-6">
            <div className="flex flex-wrap justify-center gap-8 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-[#C8A661]" />
                <span>Industry-Leading Platform</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-[#C8A661]" />
                <span>Verified Traffic Data</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#C8A661]" />
                <span>Brand-Safe Environment</span>
              </div>
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#C8A661]" />
                <span>Performance Tracking</span>
              </div>
            </div>
          </div>
        </section>

        {/* Audience */}
        <section className="py-16 bg-muted/30">
          <div className="max-w-6xl mx-auto px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground mb-3">Our Audience</h2>
              <p className="text-muted-foreground">Decision-makers in the laundromat industry</p>
            </div>
            <div className="grid md:grid-cols-4 gap-6 max-w-4xl mx-auto">
              {AUDIENCE.map((seg, i) => (
                <Card key={i} className="text-center">
                  <CardContent className="p-6">
                    <div className="text-3xl font-bold text-[#C8A661] mb-2">{seg.percent}%</div>
                    <div className="text-sm text-muted-foreground">{seg.segment}</div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Ad Products */}
        <section className="py-16">
          <div className="max-w-6xl mx-auto px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground mb-3">Advertising Options</h2>
              <p className="text-muted-foreground">Premium placements for maximum visibility</p>
            </div>
            <div className="grid md:grid-cols-2 gap-8">
              {AD_PRODUCTS.map((product) => (
                <AdCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>

        {/* Why Advertise */}
        <section className="py-16 bg-muted/30">
          <div className="max-w-6xl mx-auto px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground mb-3">Why Advertise With Us</h2>
            </div>
            <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              <div className="text-center">
                <Users className="w-12 h-12 text-[#C8A661] mx-auto mb-4" />
                <h3 className="font-semibold text-foreground mb-2">Targeted Audience</h3>
                <p className="text-sm text-muted-foreground">Reach decision-makers actively looking for solutions</p>
              </div>
              <div className="text-center">
                <BarChart3 className="w-12 h-12 text-[#C8A661] mx-auto mb-4" />
                <h3 className="font-semibold text-foreground mb-2">Measurable Results</h3>
                <p className="text-sm text-muted-foreground">Detailed analytics and performance tracking</p>
              </div>
              <div className="text-center">
                <TrendingUp className="w-12 h-12 text-[#C8A661] mx-auto mb-4" />
                <h3 className="font-semibold text-foreground mb-2">High Engagement</h3>
                <p className="text-sm text-muted-foreground">Industry-leading click-through rates</p>
              </div>
            </div>
          </div>
        </section>

        {/* Custom Packages */}
        <section className="py-16">
          <div className="max-w-4xl mx-auto px-6">
            <Card className="overflow-hidden border-[#C8A661]">
              <div className="h-1 bg-[#C8A661]" />
              <CardContent className="p-8 text-center">
                <Megaphone className="w-12 h-12 text-[#C8A661] mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-foreground mb-3">Need a Custom Package?</h2>
                <p className="text-muted-foreground mb-6 max-w-xl mx-auto">
                  We offer custom advertising packages for equipment manufacturers, national service providers, and industry partners. Multi-month discounts available.
                </p>
                <div className="flex flex-wrap gap-4 justify-center">
                  <Link href="/contact">
                    <Button size="lg" className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628]">
                      Request Media Kit
                    </Button>
                  </Link>
                  <Link href="/contact">
                    <Button size="lg" variant="outline">
                      Contact Sales <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="py-16">
          <div className="max-w-4xl mx-auto px-6">
            <div className="text-center mb-12">
              <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]">
                <HelpCircle className="w-3 h-3 mr-1.5" />
                FAQ
              </Badge>
              <h2 className="text-3xl font-bold text-foreground mb-3">Frequently Asked Questions</h2>
            </div>
            <Accordion type="single" collapsible className="w-full">
              {ADVERTISING_FAQS.map((faq, i) => (
                <AccordionItem key={i} value={`faq-${i}`}>
                  <AccordionTrigger className="text-left" data-testid={`accordion-faq-${i}`}>
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        {/* CTA */}
        <section className="py-16 bg-[#0A1628]">
          <div className="max-w-4xl mx-auto px-6 text-center">
            <h2 className="text-3xl font-bold text-white mb-4">Ready to Grow Your Reach?</h2>
            <p className="text-gray-300 mb-8">
              Start advertising today and connect with the laundromat industry.
            </p>
            <Link href="/contact">
              <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10">
                Get Started <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
