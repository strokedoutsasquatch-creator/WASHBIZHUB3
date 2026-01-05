import { useState } from "react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  DollarSign, CheckCircle2, Shield, Zap, Clock, Star, 
  ArrowRight, Building2, Wrench, TrendingUp, Phone, 
  BadgeCheck, Award, Users, Calculator, FileText
} from "lucide-react";
import { SEO } from "@/components/SEO";
import dexterImage from "@assets/Dexter-Newport_Laundry_1764784750639.png";

const AFFILIATE_LINK = "https://go.mypartner.io/business-financing/?ref=001Qk00000KW1FBIA1";

const FUNDING_BENEFITS = [
  { icon: Clock, title: "24-48 Hour Approval", desc: "Fast decisions to keep your project moving" },
  { icon: DollarSign, title: "$25K - $5M Available", desc: "Finance any equipment package size" },
  { icon: Shield, title: "Equipment as Collateral", desc: "Easier approval than unsecured loans" },
  { icon: Zap, title: "Flexible Terms", desc: "12-84 month financing options" },
];

const EQUIPMENT_TYPES = [
  { name: "Commercial Washers", brands: "Dexter, Continental Girbau, Maytag, Speed Queen" },
  { name: "Commercial Dryers", brands: "Dexter, Huebsch, Alliance Laundry" },
  { name: "Coin/Card Systems", brands: "CCI, Setomatic, ESD" },
  { name: "Water Heating", brands: "AO Smith, Raypak, Lochinvar" },
  { name: "Folding Tables & Carts", brands: "Premier, Best, Continental" },
  { name: "Complete Store Build-Outs", brands: "Full equipment packages" },
];

const TRUST_SIGNALS = [
  { icon: BadgeCheck, text: "Pre-Vetted Lender Network" },
  { icon: Award, text: "BBB Accredited Partners" },
  { icon: Users, text: "500+ Laundromats Funded" },
  { icon: Shield, text: "No Upfront Fees" },
];

const FAQ_ITEMS = [
  {
    question: "What credit score do I need for equipment financing?",
    answer: "Most equipment financing programs require a minimum credit score of 600-650. However, some lenders work with scores as low as 500 by using equipment as collateral and requiring larger down payments."
  },
  {
    question: "How much down payment is required?",
    answer: "Down payments typically range from 0-20% depending on your credit profile and the lender. Strong credit applicants may qualify for zero-down financing."
  },
  {
    question: "Can I finance used laundromat equipment?",
    answer: "Yes, many lenders finance quality used commercial laundry equipment. The equipment must be in good working condition and have remaining useful life of at least the loan term."
  },
  {
    question: "How long does the approval process take?",
    answer: "Most equipment financing approvals take 24-48 hours. Once approved, funding can occur within 1-2 weeks after documentation is complete."
  },
  {
    question: "What documentation do I need to apply?",
    answer: "Typical requirements include: 3-6 months bank statements, 2 years tax returns (for existing businesses), equipment quote, valid ID, and business registration documents."
  },
];

export default function EquipmentFundingPage() {
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "FinancialProduct",
      "name": "Commercial Laundry Equipment Financing",
      "description": "Equipment financing for laundromat washers, dryers, and complete store build-outs. Fast approval with competitive rates.",
      "provider": {
        "@type": "Organization",
        "name": "WashBizHub Funding Partners"
      },
      "areaServed": "United States",
      "category": "Equipment Financing"
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": FAQ_ITEMS.map(item => ({
        "@type": "Question",
        "name": item.question,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": item.answer
        }
      }))
    },
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "name": "Laundromat Equipment Financing | Commercial Washer & Dryer Loans",
      "description": "Finance Dexter, Speed Queen, Continental Girbau commercial laundry equipment. Fast approval, flexible terms, $25K-$5M available.",
      "breadcrumb": {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://washbizhub.com" },
          { "@type": "ListItem", "position": 2, "name": "Funding", "item": "https://washbizhub.com/funding" },
          { "@type": "ListItem", "position": 3, "name": "Equipment Financing", "item": "https://washbizhub.com/equipment-funding" }
        ]
      }
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Laundromat Equipment Financing | Washer Dryer Loans 2025"
        description="Finance commercial laundry equipment with fast 24-48hr approval. Dexter, Speed Queen, Continental loans $25K-$5M. No upfront fees."
        canonicalUrl="/equipment-funding"
        ogType="website"
        keywords={[
          "laundromat equipment financing",
          "commercial washer financing",
          "Dexter equipment loans",
          "laundry equipment leasing",
          "coin laundry financing",
          "Speed Queen financing",
          "commercial dryer loans",
          "laundromat equipment loans"
        ]}
        structuredData={structuredData}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Funding", url: "/funding" },
          { name: "Equipment Financing", url: "/equipment-funding" }
        ]}
      />

      {/* Hero Section */}
      <section className="relative py-20 overflow-hidden" data-testid="section-hero">
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${dexterImage})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A1628]/95 via-[#0A1628]/85 to-[#0A1628]/70" />
        
        <div className="relative max-w-7xl mx-auto px-6 lg:px-8">
          <div className="max-w-3xl">
            <Badge className="mb-4 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">
              <Star className="w-3 h-3 mr-1" />
              WashBizHub Preferred Partner Network
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-6 leading-tight" data-testid="text-hero-title">
              Commercial Laundry
              <span className="text-[#C8A661]"> Equipment Financing</span>
            </h1>
            <p className="text-lg text-gray-300 mb-8">
              Finance your laundromat equipment with our pre-vetted lender network. Get fast approvals, 
              competitive rates, and flexible terms for Dexter, Speed Queen, Continental Girbau, and all major brands. 
              Equipment serves as collateral for easier qualification.
            </p>
            
            <div className="flex flex-wrap gap-4 mb-8">
              <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                <Button size="lg" className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold" data-testid="button-get-funded">
                  Get Equipment Financing
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </a>
              <Link href="/funding-wizard">
                <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10" data-testid="button-funding-wizard">
                  <Calculator className="w-4 h-4 mr-2" />
                  Try Funding Wizard
                </Button>
              </Link>
            </div>

            {/* Trust Signals */}
            <div className="flex flex-wrap gap-4">
              {TRUST_SIGNALS.map((signal, i) => (
                <div key={i} className="flex items-center gap-2 text-gray-300 text-sm">
                  <signal.icon className="w-4 h-4 text-[#C8A661]" />
                  <span>{signal.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 bg-muted/30" data-testid="section-benefits">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">Why Choose Our Funding Partners</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              We've vetted dozens of equipment lenders to bring you the best options for commercial laundry financing.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {FUNDING_BENEFITS.map((benefit, i) => (
              <Card key={i} className="text-center hover-elevate" data-testid={`card-benefit-${i}`}>
                <CardContent className="pt-6">
                  <div className="w-12 h-12 rounded-full bg-[#C8A661]/20 flex items-center justify-center mx-auto mb-4">
                    <benefit.icon className="w-6 h-6 text-[#C8A661]" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-2">{benefit.title}</h3>
                  <p className="text-sm text-muted-foreground">{benefit.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Equipment Types Section */}
      <section className="py-16" data-testid="section-equipment">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <Badge className="mb-4" variant="secondary">All Major Brands</Badge>
              <h2 className="text-3xl font-bold text-foreground mb-6">
                Finance Any Commercial Laundry Equipment
              </h2>
              <p className="text-muted-foreground mb-8">
                Our lender network finances all types of commercial laundry equipment from leading manufacturers. 
                Whether you're opening a new laundromat or upgrading existing equipment, we can help.
              </p>
              
              <div className="space-y-4">
                {EQUIPMENT_TYPES.map((type, i) => (
                  <div key={i} className="flex items-start gap-3" data-testid={`equipment-type-${i}`}>
                    <CheckCircle2 className="w-5 h-5 text-[#C8A661] mt-0.5 shrink-0" />
                    <div>
                      <p className="font-medium text-foreground">{type.name}</p>
                      <p className="text-sm text-muted-foreground">{type.brands}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Card className="bg-gradient-to-br from-[#0A1628] to-[#1a2942]">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-[#C8A661]" />
                  Quick Financing Overview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center py-3 border-b border-white/10">
                  <span className="text-gray-400">Loan Amounts</span>
                  <span className="text-white font-semibold">$25,000 - $5,000,000</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-white/10">
                  <span className="text-gray-400">Term Length</span>
                  <span className="text-white font-semibold">12 - 84 months</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-white/10">
                  <span className="text-gray-400">Min. Credit Score</span>
                  <span className="text-white font-semibold">500+</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-white/10">
                  <span className="text-gray-400">Approval Speed</span>
                  <span className="text-white font-semibold">24-48 hours</span>
                </div>
                <div className="flex justify-between items-center py-3">
                  <span className="text-gray-400">Down Payment</span>
                  <span className="text-white font-semibold">0-20%</span>
                </div>
                
                <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer" className="block mt-6">
                  <Button className="w-full bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold" data-testid="button-apply-now">
                    Apply Now - Free Quote
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </a>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 bg-muted/30" data-testid="section-process">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">How Equipment Financing Works</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Get funded in as little as 1-2 weeks with our streamlined process.
            </p>
          </div>

          <div className="grid md:grid-cols-4 gap-8">
            {[
              { step: "1", title: "Get Your Quote", desc: "Tell us about your equipment needs and get matched with lenders." },
              { step: "2", title: "Submit Documents", desc: "Provide bank statements, tax returns, and equipment details." },
              { step: "3", title: "Receive Approval", desc: "Get a decision within 24-48 hours from multiple lenders." },
              { step: "4", title: "Get Funded", desc: "Close the loan and receive funds to purchase your equipment." },
            ].map((item, i) => (
              <div key={i} className="text-center" data-testid={`step-${i}`}>
                <div className="w-12 h-12 rounded-full bg-[#C8A661] text-[#0A1628] font-bold text-xl flex items-center justify-center mx-auto mb-4">
                  {item.step}
                </div>
                <h3 className="font-semibold text-foreground mb-2">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16" data-testid="section-faq">
        <div className="max-w-4xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">Frequently Asked Questions</h2>
            <p className="text-muted-foreground">
              Common questions about financing commercial laundry equipment.
            </p>
          </div>

          <div className="space-y-4">
            {FAQ_ITEMS.map((item, i) => (
              <Card 
                key={i} 
                className="cursor-pointer hover-elevate"
                onClick={() => setExpandedFaq(expandedFaq === i ? null : i)}
                data-testid={`faq-${i}`}
              >
                <CardContent className="py-4">
                  <div className="flex justify-between items-center">
                    <h3 className="font-medium text-foreground">{item.question}</h3>
                    <ArrowRight className={`w-4 h-4 text-muted-foreground transition-transform ${expandedFaq === i ? 'rotate-90' : ''}`} />
                  </div>
                  {expandedFaq === i && (
                    <p className="mt-3 text-muted-foreground text-sm">{item.answer}</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-gradient-to-r from-[#C8A661] to-[#B8964F]" data-testid="section-cta">
        <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-[#0A1628] mb-4">Ready to Finance Your Equipment?</h2>
          <p className="text-[#0A1628]/80 mb-8 text-lg">
            Get pre-qualified in minutes. No impact to your credit score for initial quote.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
              <Button size="lg" className="bg-[#0A1628] hover:bg-[#0A1628]/90 text-white" data-testid="button-cta-apply">
                Get Equipment Financing
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </a>
            <Link href="/aadvantage-equipment">
              <Button size="lg" variant="outline" className="border-[#0A1628] text-[#0A1628] hover:bg-[#0A1628]/10" data-testid="button-cta-equipment">
                <Wrench className="w-4 h-4 mr-2" />
                Shop Equipment
              </Button>
            </Link>
          </div>
          <p className="mt-6 text-[#0A1628]/60 text-sm">
            Questions? Contact us at <a href="mailto:consult@washbizhub.com" className="underline">consult@washbizhub.com</a>
          </p>
        </div>
      </section>
    </div>
  );
}
