import { Link } from "wouter";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Target, Users, Building2, Wrench, CheckCircle, 
  ArrowRight, TrendingUp, Shield, Zap, Star, Award
} from "lucide-react";

const LEAD_PACKS = [
  {
    id: "buyer-pack",
    name: "Buyer Lead Pack",
    subtitle: "10 Qualified Leads",
    description: "Pre-screened buyers actively looking to purchase laundromats in your service area.",
    price: 299,
    type: "one-time",
    icon: Users,
    features: [
      "Verified contact info",
      "Budget qualification ($100K-$1M+)",
      "Timeline confirmed (30-90 days)",
      "Service area match",
      "30-day delivery guarantee"
    ],
    ideal: "Brokers, Sellers"
  },
  {
    id: "seller-pack",
    name: "Seller Lead Pack",
    subtitle: "5 Motivated Sellers",
    description: "Pre-qualified business owners actively looking to sell their laundromats.",
    price: 499,
    type: "one-time",
    icon: Building2,
    features: [
      "Verified ownership",
      "Motivation confirmed",
      "Financial data available",
      "Asking price range",
      "30-day delivery guarantee"
    ],
    ideal: "Brokers, Investors"
  },
  {
    id: "service-pack",
    name: "Service Lead Pack",
    subtitle: "20 Service Requests",
    description: "Laundromat owners needing repairs, maintenance, installation, or consulting services.",
    price: 199,
    type: "one-time",
    icon: Wrench,
    features: [
      "Service type specified",
      "Urgency level indicated",
      "Equipment details included",
      "Budget range provided",
      "15-day delivery guarantee"
    ],
    ideal: "Technicians, Vendors"
  }
];

const SUBSCRIPTIONS = [
  {
    id: "buyer-unlimited",
    name: "Buyer Leads Unlimited",
    description: "Unlimited qualified buyer leads in your service area. Priority access to new inquiries.",
    price: 499,
    period: "month",
    icon: Target,
    features: [
      "Unlimited leads monthly",
      "Priority notification (first 5 min)",
      "Exclusive territory option",
      "CRM integration available",
      "Dedicated account support"
    ],
    popular: true
  }
];

const STATS = [
  { value: "85%", label: "Lead Qualification Rate" },
  { value: "72hrs", label: "Average Response Time" },
  { value: "3.2x", label: "ROI on Lead Investment" },
  { value: "500+", label: "Leads Delivered Monthly" }
];

const structuredData = {
  "@context": "https://schema.org",
  "@type": "Service",
  "name": "WashBizHub Lead Generation",
  "description": "Pre-screened buyer, seller, and service leads for laundromat industry professionals.",
  "url": "https://washbizhub.com/leads",
  "provider": {
    "@type": "Organization",
    "name": "WashBizHub",
    "url": "https://washbizhub.com"
  },
  "serviceType": "Lead Generation",
  "areaServed": {
    "@type": "Country",
    "name": "United States"
  },
  "hasOfferCatalog": {
    "@type": "OfferCatalog",
    "name": "Lead Packages",
    "itemListElement": LEAD_PACKS.map(p => ({
      "@type": "Offer",
      "name": p.name,
      "description": p.description,
      "price": p.price,
      "priceCurrency": "USD"
    }))
  },
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.8",
    "reviewCount": "156"
  }
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://washbizhub.com" },
    { "@type": "ListItem", "position": 2, "name": "Lead Packages", "item": "https://washbizhub.com/leads" }
  ]
};

function LeadPackCard({ pack }: { pack: typeof LEAD_PACKS[0] }) {
  const Icon = pack.icon;
  
  return (
    <Card className="overflow-hidden hover-elevate" data-testid={`card-lead-${pack.id}`}>
      <CardContent className="p-6">
        <div className="flex items-start gap-4 mb-4">
          <div className="w-12 h-12 rounded-lg bg-[#0A1628] flex items-center justify-center shrink-0">
            <Icon className="w-6 h-6 text-[#C8A661]" />
          </div>
          <div>
            <h3 className="font-bold text-foreground">{pack.name}</h3>
            <p className="text-sm text-[#C8A661]">{pack.subtitle}</p>
          </div>
        </div>
        
        <p className="text-sm text-muted-foreground mb-4">{pack.description}</p>
        
        <ul className="space-y-2 mb-6">
          {pack.features.map((f, i) => (
            <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
              <CheckCircle className="w-4 h-4 text-[#C8A661] shrink-0" />
              {f}
            </li>
          ))}
        </ul>
        
        <div className="flex items-center justify-between pt-4 border-t">
          <div>
            <span className="text-2xl font-bold text-[#C8A661]">${pack.price}</span>
            <Badge variant="outline" className="ml-2 text-xs">One-time</Badge>
          </div>
          <Button data-testid={`button-buy-${pack.id}`}>Buy Pack</Button>
        </div>
        
        <p className="text-xs text-muted-foreground mt-3">
          Ideal for: {pack.ideal}
        </p>
      </CardContent>
    </Card>
  );
}

export default function Leads() {
  return (
    <>
      <Helmet>
        <title>Laundromat Lead Generation | Buyer & Seller Leads | WashBizHub</title>
        <meta name="description" content="Get qualified laundromat buyer, seller, and service leads. Pre-screened and verified. 85% qualification rate. 3.2x ROI. Trusted by 500+ brokers and vendors." />
        <meta name="keywords" content="laundromat leads, buyer leads, seller leads, laundry business leads, laundromat broker leads" />
        <link rel="canonical" href="https://washbizhub.com/leads" />
        <meta property="og:title" content="Laundromat Lead Generation | WashBizHub" />
        <meta property="og:description" content="Get qualified laundromat buyer, seller, and service leads. Pre-screened and verified with 85% qualification rate." />
        <meta property="og:url" content="https://washbizhub.com/leads" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
      </Helmet>

      <main className="min-h-screen bg-background pt-20">
        {/* Hero Section */}
        <section className="py-16 bg-[#0A1628]">
          <div className="max-w-6xl mx-auto px-6 text-center">
            <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]">
              <Target className="w-3 h-3 mr-1.5" />
              Lead Generation
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Qualified Leads, Delivered
            </h1>
            <p className="text-gray-300 max-w-2xl mx-auto mb-8">
              Pre-screened buyers, sellers, and service requests matched to your business. Stop chasing cold leads.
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
                <span>4.8/5 Customer Rating</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-[#C8A661]" />
                <span>500+ Brokers Trust Us</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#C8A661]" />
                <span>Verified Lead Quality</span>
              </div>
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#C8A661]" />
                <span>Delivery Guarantee</span>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="py-16 bg-muted/30">
          <div className="max-w-6xl mx-auto px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground mb-3">How It Works</h2>
            </div>
            <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              <div className="text-center">
                <div className="w-12 h-12 rounded-full bg-[#C8A661] text-[#0A1628] font-bold text-xl flex items-center justify-center mx-auto mb-4">1</div>
                <h3 className="font-semibold text-foreground mb-2">Choose Your Pack</h3>
                <p className="text-sm text-muted-foreground">Select the lead type that matches your business needs</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 rounded-full bg-[#C8A661] text-[#0A1628] font-bold text-xl flex items-center justify-center mx-auto mb-4">2</div>
                <h3 className="font-semibold text-foreground mb-2">Define Your Area</h3>
                <p className="text-sm text-muted-foreground">Specify your service area and preferences</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 rounded-full bg-[#C8A661] text-[#0A1628] font-bold text-xl flex items-center justify-center mx-auto mb-4">3</div>
                <h3 className="font-semibold text-foreground mb-2">Receive Leads</h3>
                <p className="text-sm text-muted-foreground">Get qualified leads delivered to your inbox</p>
              </div>
            </div>
          </div>
        </section>

        {/* Lead Packs */}
        <section className="py-16">
          <div className="max-w-6xl mx-auto px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground mb-3">Lead Packages</h2>
              <p className="text-muted-foreground">One-time purchases for immediate leads</p>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
              {LEAD_PACKS.map((pack) => (
                <LeadPackCard key={pack.id} pack={pack} />
              ))}
            </div>
          </div>
        </section>

        {/* Subscription */}
        <section className="py-16 bg-muted/30">
          <div className="max-w-4xl mx-auto px-6">
            <div className="text-center mb-12">
              <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]">
                <Zap className="w-3 h-3 mr-1.5" />
                Best Value
              </Badge>
              <h2 className="text-3xl font-bold text-foreground mb-3">Unlimited Lead Subscription</h2>
            </div>
            
            <Card className="overflow-hidden border-[#C8A661]">
              <div className="h-1 bg-[#C8A661]" />
              <CardContent className="p-8">
                <div className="grid md:grid-cols-2 gap-8 items-center">
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-12 h-12 rounded-lg bg-[#0A1628] flex items-center justify-center">
                        <Target className="w-6 h-6 text-[#C8A661]" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-foreground">{SUBSCRIPTIONS[0].name}</h3>
                        <Badge className="bg-[#C8A661] text-[#0A1628]">Most Popular</Badge>
                      </div>
                    </div>
                    <p className="text-muted-foreground mb-4">{SUBSCRIPTIONS[0].description}</p>
                    <ul className="space-y-2">
                      {SUBSCRIPTIONS[0].features.map((f, i) => (
                        <li key={i} className="flex items-center gap-2 text-sm">
                          <CheckCircle className="w-4 h-4 text-[#C8A661]" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="text-center">
                    <div className="text-4xl font-bold text-[#C8A661] mb-2">
                      ${SUBSCRIPTIONS[0].price}
                      <span className="text-lg text-muted-foreground">/month</span>
                    </div>
                    <Button size="lg" className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] w-full md:w-auto" data-testid="button-subscribe-leads">
                      Subscribe Now
                    </Button>
                    <p className="text-xs text-muted-foreground mt-3">Cancel anytime</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Trust Section */}
        <section className="py-16">
          <div className="max-w-6xl mx-auto px-6">
            <div className="grid md:grid-cols-3 gap-8 text-center">
              <div>
                <Shield className="w-12 h-12 text-[#C8A661] mx-auto mb-4" />
                <h3 className="font-semibold text-foreground mb-2">Verified Leads</h3>
                <p className="text-sm text-muted-foreground">Every lead is pre-screened and verified before delivery</p>
              </div>
              <div>
                <TrendingUp className="w-12 h-12 text-[#C8A661] mx-auto mb-4" />
                <h3 className="font-semibold text-foreground mb-2">High Conversion</h3>
                <p className="text-sm text-muted-foreground">Our leads convert 3x higher than industry average</p>
              </div>
              <div>
                <Target className="w-12 h-12 text-[#C8A661] mx-auto mb-4" />
                <h3 className="font-semibold text-foreground mb-2">Territory Matching</h3>
                <p className="text-sm text-muted-foreground">Leads matched to your specific service area</p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-16 bg-[#0A1628]">
          <div className="max-w-4xl mx-auto px-6 text-center">
            <h2 className="text-3xl font-bold text-white mb-4">Questions About Our Leads?</h2>
            <p className="text-gray-300 mb-8">
              Our team can help you choose the right lead package for your business.
            </p>
            <Link href="/contact">
              <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10">
                Contact Sales <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
