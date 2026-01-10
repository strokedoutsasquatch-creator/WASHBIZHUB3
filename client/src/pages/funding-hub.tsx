import { Link } from "wouter";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight,
  DollarSign,
  Building2,
  Briefcase,
  CreditCard,
  TrendingUp,
  Clock,
  Shield,
  FileText,
  Sparkles,
  Landmark,
  Warehouse,
  Receipt,
  Users,
  Star,
  CheckCircle2
} from "lucide-react";
import { fundingTypes, MYPARTNER_AFFILIATE_LINK } from "@/data/fundingTypes";
import { Footer } from "@/components/Footer";

const fundingIcons: Record<string, typeof DollarSign> = {
  "sba-loans": Landmark,
  "equipment-financing": Warehouse,
  "working-capital": DollarSign,
  "business-line-of-credit": CreditCard,
  "bridge-loans": TrendingUp,
  "commercial-real-estate": Building2,
  "startup-capital": Sparkles,
  "term-loans": FileText,
  "merchant-cash-advance": Receipt,
  "ar-financing": Briefcase,
  "franchise-financing": Building2,
  "small-business-loans": Briefcase
};

export default function FundingHub() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": "https://washbizhub.com/funding",
        "url": "https://washbizhub.com/funding",
        "name": "Laundromat Funding & Financing Options | WashBizHub",
        "description": "Explore all financing options for laundromat acquisition, equipment, working capital, and expansion. Compare SBA loans, equipment financing, lines of credit, and more.",
        "isPartOf": { "@id": "https://washbizhub.com/#website" }
      },
      {
        "@type": "ItemList",
        "itemListElement": fundingTypes.map((f, index) => ({
          "@type": "ListItem",
          "position": index + 1,
          "name": f.title,
          "url": `https://washbizhub.com/funding/${f.slug}`
        }))
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://washbizhub.com" },
          { "@type": "ListItem", "position": 2, "name": "Funding", "item": "https://washbizhub.com/funding" }
        ]
      }
    ]
  };

  return (
    <>
      <Helmet>
        <title>Laundromat Funding & Financing Options | WashBizHub</title>
        <meta name="description" content="Explore all financing options for laundromat acquisition, equipment, working capital, and expansion. Compare SBA loans, equipment financing, lines of credit, and more." />
        <meta name="keywords" content="laundromat financing, coin laundry loans, laundromat funding, SBA loans laundromat, equipment financing, working capital" />
        <link rel="canonical" href="https://washbizhub.com/funding" />
        
        <meta property="og:title" content="Laundromat Funding & Financing Options | WashBizHub" />
        <meta property="og:description" content="Explore all financing options for laundromat acquisition, equipment, working capital, and expansion." />
        <meta property="og:url" content="https://washbizhub.com/funding" />
        <meta property="og:type" content="website" />
        
        <script type="application/ld+json">
          {JSON.stringify(jsonLd)}
        </script>
      </Helmet>

      <div className="min-h-screen bg-[#0A1628]" data-testid="page-funding-hub">
        {/* Hero Section */}
        <section className="relative py-16 md:py-24 overflow-hidden" data-testid="section-hero">
          <div className="absolute inset-0 bg-gradient-to-br from-[#0A1628] via-[#0A1628] to-[#1a2d4a]" />
          
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <Badge className="mb-4 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">
              <Sparkles className="w-3 h-3 mr-1.5" />
              Finance Your Laundromat Investment
            </Badge>
            
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4">
              Laundromat Funding & Financing
            </h1>
            
            <p className="text-xl text-gray-300 max-w-3xl mx-auto mb-8">
              From SBA loans to equipment financing, explore every option to fund your laundromat acquisition, 
              expansion, or upgrade. Our partner network specializes in the laundromat industry.
            </p>
            
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/funding-wizard">
                <Button size="lg" className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold px-8" data-testid="button-funding-wizard">
                  <Sparkles className="mr-2 h-5 w-5" />
                  Find Your Best Match
                </Button>
              </Link>
              <a href={MYPARTNER_AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10" data-testid="button-apply-now">
                  Apply Now
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </a>
            </div>
          </div>
        </section>

        {/* Featured: Funding Wizard */}
        <section className="py-12 bg-gradient-to-r from-[#C8A661]/10 to-[#0A1628]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Card className="bg-gradient-to-br from-[#C8A661]/20 to-[#0A1628] border-[#C8A661]/30">
              <CardContent className="p-8 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-[#C8A661] flex items-center justify-center">
                    <Sparkles className="h-8 w-8 text-[#0A1628]" />
                  </div>
                  <div>
                    <Badge className="mb-2 bg-[#C8A661] text-[#0A1628]">Recommended</Badge>
                    <h2 className="text-2xl font-bold text-white">Funding Wizard</h2>
                    <p className="text-gray-300">Answer 5 quick questions to find your best lender match</p>
                  </div>
                </div>
                <Link href="/funding-wizard">
                  <Button size="lg" className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold" data-testid="button-start-wizard">
                    Start Wizard
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* All Funding Options Grid */}
        <section className="py-16" data-testid="section-funding-options">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-white mb-4">
                All Financing Options
              </h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Explore detailed guides for every type of laundromat financing available
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {fundingTypes.map((funding) => {
                const Icon = fundingIcons[funding.id] || DollarSign;
                return (
                  <Link key={funding.id} href={`/funding/${funding.slug}`}>
                    <Card className="h-full bg-white/5 border-white/10 hover-elevate cursor-pointer transition-all group" data-testid={`card-funding-${funding.id}`}>
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div className="w-12 h-12 rounded-lg bg-[#C8A661]/20 flex items-center justify-center group-hover:bg-[#C8A661]/30 transition-colors">
                            <Icon className="h-6 w-6 text-[#C8A661]" />
                          </div>
                          <ArrowRight className="h-5 w-5 text-gray-500 group-hover:text-[#C8A661] transition-colors" />
                        </div>
                        <CardTitle className="text-lg text-white mt-4 group-hover:text-[#C8A661] transition-colors">
                          {funding.shortTitle}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-400 text-sm mb-4 line-clamp-2">
                          {funding.tagline}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="outline" className="border-white/20 text-gray-400 text-xs">
                            {funding.fundingRange.min} - {funding.fundingRange.max}
                          </Badge>
                          <Badge variant="outline" className="border-white/20 text-gray-400 text-xs">
                            <Clock className="w-3 h-3 mr-1" />
                            {funding.timeline}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* Quick Compare Section */}
        <section className="py-16 bg-[#0d1e35]" data-testid="section-compare">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-white mb-4">
                Quick Comparison
              </h2>
              <p className="text-gray-400">
                Compare key metrics across financing options
              </p>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="py-4 px-4 text-[#C8A661] font-semibold">Type</th>
                    <th className="py-4 px-4 text-[#C8A661] font-semibold">Amount</th>
                    <th className="py-4 px-4 text-[#C8A661] font-semibold">Timeline</th>
                    <th className="py-4 px-4 text-[#C8A661] font-semibold">Rates</th>
                    <th className="py-4 px-4 text-[#C8A661] font-semibold">Best For</th>
                  </tr>
                </thead>
                <tbody>
                  {fundingTypes.slice(0, 6).map((funding) => (
                    <tr key={funding.id} className="border-b border-white/5 hover:bg-white/5">
                      <td className="py-4 px-4">
                        <Link href={`/funding/${funding.slug}`} className="text-white hover:text-[#C8A661]">
                          {funding.shortTitle}
                        </Link>
                      </td>
                      <td className="py-4 px-4 text-gray-300">{funding.fundingRange.max}</td>
                      <td className="py-4 px-4 text-gray-300">{funding.timeline}</td>
                      <td className="py-4 px-4 text-gray-300 text-sm">{funding.interestRates}</td>
                      <td className="py-4 px-4 text-gray-400 text-sm">{funding.useCases[0]?.title}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16 bg-gradient-to-br from-[#C8A661]/20 to-[#0A1628]" data-testid="section-cta">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl font-bold text-white mb-4">
              Not Sure Which Option Is Right?
            </h2>
            <p className="text-gray-300 text-lg mb-8">
              Our Funding Wizard matches you with the best lenders based on your specific situation
            </p>
            <Link href="/funding-wizard">
              <Button size="lg" className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold px-8" data-testid="button-cta-wizard">
                <Sparkles className="mr-2 h-5 w-5" />
                Find My Best Match
              </Button>
            </Link>
            
            <div className="mt-8 flex flex-wrap justify-center gap-8 text-sm text-gray-400">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-400" />
                Takes 2 minutes
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-400" />
                No credit impact
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-400" />
                Matched to your profile
              </div>
            </div>
          </div>
        </section>

        {/* Trust Stats */}
        <section className="py-12 bg-[#0A1628] border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              <div className="flex flex-col items-center">
                <Users className="h-8 w-8 text-[#C8A661] mb-2" />
                <div className="text-2xl font-bold text-white">74K+</div>
                <div className="text-xs text-gray-400">Community Members</div>
              </div>
              <div className="flex flex-col items-center">
                <DollarSign className="h-8 w-8 text-[#C8A661] mb-2" />
                <div className="text-2xl font-bold text-white">$500M+</div>
                <div className="text-xs text-gray-400">Funded</div>
              </div>
              <div className="flex flex-col items-center">
                <Building2 className="h-8 w-8 text-[#C8A661] mb-2" />
                <div className="text-2xl font-bold text-white">50+ Yrs</div>
                <div className="text-xs text-gray-400">Industry Experience</div>
              </div>
              <div className="flex flex-col items-center">
                <Star className="h-8 w-8 text-[#C8A661] mb-2" />
                <div className="text-2xl font-bold text-white">4.9/5</div>
                <div className="text-xs text-gray-400">Satisfaction</div>
              </div>
            </div>
          </div>
        </section>

        <Footer />
      </div>
    </>
  );
}
