import { Link } from "wouter";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CheckCircle2,
  XCircle,
  ArrowRight,
  Clock,
  DollarSign,
  FileText,
  Shield,
  TrendingUp,
  Building2,
  Percent,
  Calendar,
  ChevronRight,
  ExternalLink,
  Sparkles,
  Phone,
  Users,
  Star,
  Zap
} from "lucide-react";
import { FundingType } from "@/data/fundingTypes";
import { Footer } from "@/components/Footer";

interface FundingLandingPageProps {
  funding: FundingType;
}

export function FundingLandingPage({ funding }: FundingLandingPageProps) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `https://washbizhub.com/funding/${funding.slug}`,
        "url": `https://washbizhub.com/funding/${funding.slug}`,
        "name": funding.metaTitle,
        "description": funding.metaDescription,
        "isPartOf": { "@id": "https://washbizhub.com/#website" },
        "about": { "@id": `https://washbizhub.com/funding/${funding.slug}#service` }
      },
      {
        "@type": "FinancialProduct",
        "@id": `https://washbizhub.com/funding/${funding.slug}#service`,
        "name": funding.title,
        "description": funding.description,
        "provider": {
          "@type": "Organization",
          "name": "WashBizHub Partner Network",
          "url": "https://washbizhub.com"
        },
        "category": "Business Financing",
        "feesAndCommissionsSpecification": funding.interestRates,
        "annualPercentageRate": {
          "@type": "QuantitativeValue",
          "description": funding.interestRates
        }
      },
      {
        "@type": "FAQPage",
        "mainEntity": funding.faqs.map(faq => ({
          "@type": "Question",
          "name": faq.question,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": faq.answer
          }
        }))
      },
      {
        "@type": "HowTo",
        "name": `How to Get ${funding.title}`,
        "description": `Step-by-step guide to obtaining ${funding.title.toLowerCase()} for your laundromat business.`,
        "step": funding.processSteps.map(step => ({
          "@type": "HowToStep",
          "position": step.step,
          "name": step.title,
          "text": step.description
        }))
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://washbizhub.com" },
          { "@type": "ListItem", "position": 2, "name": "Funding", "item": "https://washbizhub.com/funding" },
          { "@type": "ListItem", "position": 3, "name": funding.shortTitle, "item": `https://washbizhub.com/funding/${funding.slug}` }
        ]
      }
    ]
  };

  return (
    <>
      <Helmet>
        <title>{funding.metaTitle}</title>
        <meta name="description" content={funding.metaDescription} />
        <meta name="keywords" content={funding.longTailKeywords.join(", ")} />
        <link rel="canonical" href={`https://washbizhub.com/funding/${funding.slug}`} />
        
        <meta property="og:title" content={funding.metaTitle} />
        <meta property="og:description" content={funding.metaDescription} />
        <meta property="og:url" content={`https://washbizhub.com/funding/${funding.slug}`} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="WashBizHub" />
        
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={funding.metaTitle} />
        <meta name="twitter:description" content={funding.metaDescription} />
        
        <script type="application/ld+json">
          {JSON.stringify(jsonLd)}
        </script>
      </Helmet>

      <div className="min-h-screen bg-[#0A1628]" data-testid={`page-funding-${funding.slug}`}>
        {/* Breadcrumb */}
        <div className="bg-[#0A1628] border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
            <nav className="flex items-center gap-2 text-sm text-gray-400" aria-label="Breadcrumb">
              <Link href="/" className="hover:text-[#C8A661] transition-colors">Home</Link>
              <ChevronRight className="w-4 h-4" />
              <Link href="/funding" className="hover:text-[#C8A661] transition-colors">Funding</Link>
              <ChevronRight className="w-4 h-4" />
              <span className="text-[#C8A661]">{funding.shortTitle}</span>
            </nav>
          </div>
        </div>

        {/* Hero Section */}
        <section className="relative py-16 md:py-24 overflow-hidden" data-testid="section-hero">
          <div className="absolute inset-0 bg-gradient-to-br from-[#0A1628] via-[#0A1628] to-[#1a2d4a]" />
          <div className="absolute inset-0 opacity-10">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml,...')] bg-repeat opacity-20" />
          </div>
          
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <Badge className="mb-4 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">
                  <Sparkles className="w-3 h-3 mr-1.5" />
                  Laundromat Industry Specialists
                </Badge>
                
                <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4 leading-tight">
                  {funding.title}
                </h1>
                
                <p className="text-xl text-[#C8A661] font-medium mb-4">
                  {funding.tagline}
                </p>
                
                <p className="text-gray-300 text-lg mb-8 leading-relaxed">
                  {funding.description}
                </p>
                
                <div className="flex flex-wrap gap-4">
                  <a href={funding.affiliateLink} target="_blank" rel="noopener noreferrer">
                    <Button size="lg" className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold px-8" data-testid="button-cta-primary">
                      {funding.ctaText}
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </Button>
                  </a>
                  <Link href="/funding-wizard">
                    <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10" data-testid="button-cta-wizard">
                      Compare All Options
                    </Button>
                  </Link>
                </div>
                
                <p className="mt-4 text-sm text-gray-400">
                  {funding.ctaDescription}
                </p>
              </div>
              
              {/* Hero Stats Grid */}
              <div className="grid grid-cols-2 gap-4">
                {funding.heroStats.map((stat, index) => (
                  <Card key={index} className="bg-white/5 border-white/10 backdrop-blur">
                    <CardContent className="p-6 text-center">
                      <div className="text-3xl md:text-4xl font-bold text-[#C8A661] mb-1">
                        {stat.value}
                      </div>
                      <div className="text-sm text-gray-400 uppercase tracking-wider">
                        {stat.label}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Key Metrics Bar */}
        <section className="bg-[#0d1e35] border-y border-white/10 py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              <div className="flex flex-col items-center gap-2">
                <DollarSign className="h-6 w-6 text-[#C8A661]" />
                <div className="text-lg font-semibold text-white">{funding.fundingRange.min} - {funding.fundingRange.max}</div>
                <div className="text-xs text-gray-400 uppercase tracking-wider">Funding Range</div>
              </div>
              <div className="flex flex-col items-center gap-2">
                <Clock className="h-6 w-6 text-[#C8A661]" />
                <div className="text-lg font-semibold text-white">{funding.timeline}</div>
                <div className="text-xs text-gray-400 uppercase tracking-wider">Timeline</div>
              </div>
              <div className="flex flex-col items-center gap-2">
                <Percent className="h-6 w-6 text-[#C8A661]" />
                <div className="text-lg font-semibold text-white">{funding.interestRates}</div>
                <div className="text-xs text-gray-400 uppercase tracking-wider">Rates</div>
              </div>
              <div className="flex flex-col items-center gap-2">
                <Calendar className="h-6 w-6 text-[#C8A661]" />
                <div className="text-lg font-semibold text-white">{funding.termLength}</div>
                <div className="text-xs text-gray-400 uppercase tracking-wider">Term Length</div>
              </div>
            </div>
          </div>
        </section>

        {/* Requirements Section */}
        <section className="py-16 bg-[#0A1628]" data-testid="section-requirements">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-white mb-4">
                Qualification Requirements
              </h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Understanding what's needed helps you prepare for a successful application
              </p>
            </div>
            
            <Card className="bg-white/5 border-white/10 overflow-hidden">
              <div className="overflow-x-auto">
                <Table className="min-w-full">
                  <TableHeader>
                    <TableRow className="border-white/10 hover:bg-white/5">
                      <TableHead className="text-[#C8A661] font-semibold whitespace-nowrap">Requirement</TableHead>
                      <TableHead className="text-[#C8A661] font-semibold">Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {funding.requirements.map((req, index) => (
                      <TableRow key={index} className="border-white/10 hover:bg-white/5">
                        <TableCell className="text-white font-medium whitespace-nowrap">{req.label}</TableCell>
                        <TableCell className="text-gray-300">{req.value}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>
          </div>
        </section>

        {/* Use Cases Section */}
        <section className="py-16 bg-[#0d1e35]" data-testid="section-use-cases">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-white mb-4">
                Perfect For These Laundromat Needs
              </h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                {funding.shortTitle} is ideal for these common laundromat business situations
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {funding.useCases.map((useCase, index) => (
                <Card key={index} className="bg-white/5 border-white/10 hover-elevate transition-all">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-[#C8A661]/20 flex items-center justify-center">
                        <TrendingUp className="h-5 w-5 text-[#C8A661]" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-white mb-2">{useCase.title}</h3>
                        <p className="text-gray-400 text-sm">{useCase.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Process Steps Section */}
        <section className="py-16 bg-[#0A1628]" data-testid="section-process">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-white mb-4">
                How to Get {funding.shortTitle}
              </h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Follow these steps to secure financing for your laundromat
              </p>
            </div>
            
            <div className="relative">
              {/* Desktop timeline line */}
              <div className="hidden lg:block absolute left-1/2 top-0 bottom-0 w-0.5 bg-[#C8A661]/30 -translate-x-1/2" />
              {/* Mobile timeline line */}
              <div className="lg:hidden absolute left-6 top-0 bottom-0 w-0.5 bg-[#C8A661]/30" />
              
              <div className="space-y-6 lg:space-y-8">
                {funding.processSteps.map((step, index) => (
                  <div key={index} className={`flex items-start lg:items-center gap-4 lg:gap-8 ${index % 2 === 0 ? 'lg:flex-row' : 'lg:flex-row-reverse'}`}>
                    {/* Mobile: Step number on left */}
                    <div className="relative flex-shrink-0 w-12 h-12 rounded-full bg-[#C8A661] flex items-center justify-center text-[#0A1628] font-bold text-lg z-10 lg:order-none order-first">
                      {step.step}
                    </div>
                    
                    <div className={`flex-1 ${index % 2 === 0 ? 'lg:text-right' : 'lg:text-left'}`}>
                      <Card className="bg-white/5 border-white/10 lg:inline-block w-full lg:w-auto">
                        <CardContent className="p-4 lg:p-6">
                          <h3 className="text-base lg:text-lg font-semibold text-white mb-2">{step.title}</h3>
                          <p className="text-gray-400 text-sm">{step.description}</p>
                        </CardContent>
                      </Card>
                    </div>
                    
                    <div className="flex-1 hidden lg:block" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Pros and Cons Section */}
        <section className="py-16 bg-[#0d1e35]" data-testid="section-pros-cons">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-white mb-4">
                Advantages & Considerations
              </h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Make an informed decision with complete transparency
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 gap-8">
              <Card className="bg-white/5 border-white/10">
                <CardHeader>
                  <CardTitle className="text-green-400 flex items-center gap-2">
                    <CheckCircle2 className="h-6 w-6" />
                    Advantages
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {funding.pros.map((pro, index) => (
                      <li key={index} className="flex items-start gap-3">
                        <CheckCircle2 className="h-5 w-5 text-green-400 flex-shrink-0 mt-0.5" />
                        <span className="text-gray-300">{pro}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
              
              <Card className="bg-white/5 border-white/10">
                <CardHeader>
                  <CardTitle className="text-amber-400 flex items-center gap-2">
                    <XCircle className="h-6 w-6" />
                    Considerations
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {funding.cons.map((con, index) => (
                      <li key={index} className="flex items-start gap-3">
                        <XCircle className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />
                        <span className="text-gray-300">{con}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="py-16 bg-[#0A1628]" data-testid="section-faq">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-white mb-4">
                Frequently Asked Questions
              </h2>
              <p className="text-gray-400">
                Get answers to common questions about {funding.title.toLowerCase()}
              </p>
            </div>
            
            <Accordion type="single" collapsible className="space-y-4">
              {funding.faqs.map((faq, index) => (
                <AccordionItem 
                  key={index} 
                  value={`faq-${index}`}
                  className="bg-white/5 border border-white/10 rounded-lg px-6"
                >
                  <AccordionTrigger className="text-white hover:text-[#C8A661] text-left py-4">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-gray-300 pb-4">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        {/* Secondary Partner Section (if available) */}
        {funding.secondaryPartner && (
          <section className="py-12 bg-gradient-to-r from-[#C8A661]/5 to-[#0A1628]" data-testid="section-secondary-partner">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
              <Card className="bg-gradient-to-br from-amber-500/10 to-[#0A1628] border-amber-500/30 overflow-hidden">
                <CardContent className="p-6 md:p-8">
                  <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0 w-12 h-12 rounded-full bg-amber-500 flex items-center justify-center">
                        <Zap className="h-6 w-6 text-[#0A1628]" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-xl font-bold text-white">{funding.secondaryPartner.name}</h3>
                          <Badge className="bg-amber-500 text-[#0A1628] border-0">
                            {funding.secondaryPartner.badge}
                          </Badge>
                        </div>
                        <p className="text-gray-300">{funding.secondaryPartner.description}</p>
                      </div>
                    </div>
                    <a href={funding.secondaryPartner.link} target="_blank" rel="noopener noreferrer" className="flex-shrink-0">
                      <Button size="lg" className="bg-amber-500 hover:bg-amber-600 text-[#0A1628] font-semibold whitespace-nowrap">
                        {funding.secondaryPartner.ctaText}
                        <ExternalLink className="ml-2 h-4 w-4" />
                      </Button>
                    </a>
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>
        )}

        {/* CTA Section */}
        <section className="py-16 bg-gradient-to-br from-[#C8A661]/20 to-[#0A1628]" data-testid="section-cta">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <Badge className="mb-4 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">
              <Shield className="w-3 h-3 mr-1.5" />
              Free Pre-Qualification
            </Badge>
            
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Ready to Finance Your Laundromat?
            </h2>
            
            <p className="text-gray-300 text-lg mb-8 max-w-2xl mx-auto">
              Pre-qualify in minutes with no impact to your credit score. Our partner network specializes in laundromat industry financing.
            </p>
            
            <div className="flex flex-wrap justify-center gap-4">
              <a href={funding.affiliateLink} target="_blank" rel="noopener noreferrer">
                <Button size="lg" className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold px-8" data-testid="button-cta-bottom">
                  {funding.ctaText}
                  <ExternalLink className="ml-2 h-5 w-5" />
                </Button>
              </a>
              <Link href="/consultation">
                <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10">
                  <Phone className="mr-2 h-5 w-5" />
                  Talk to an Expert
                </Button>
              </Link>
            </div>
            
            <div className="mt-8 flex flex-wrap justify-center gap-8 text-sm text-gray-400">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-400" />
                No credit impact
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-400" />
                Compare multiple offers
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-400" />
                Industry specialists
              </div>
            </div>
          </div>
        </section>

        {/* Related Funding Options */}
        <section className="py-16 bg-[#0A1628] border-t border-white/10" data-testid="section-related">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-2xl font-bold text-white mb-4">
                Explore Other Funding Options
              </h2>
              <p className="text-gray-400">
                Find the best financing solution for your specific needs
              </p>
            </div>
            
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/funding/sba-laundromat-loans">
                <Badge variant="outline" className="cursor-pointer hover:bg-white/10 border-white/30 text-gray-300">
                  SBA Loans
                </Badge>
              </Link>
              <Link href="/funding/equipment-financing">
                <Badge variant="outline" className="cursor-pointer hover:bg-white/10 border-white/30 text-gray-300">
                  Equipment Financing
                </Badge>
              </Link>
              <Link href="/funding/working-capital-loans">
                <Badge variant="outline" className="cursor-pointer hover:bg-white/10 border-white/30 text-gray-300">
                  Working Capital
                </Badge>
              </Link>
              <Link href="/funding/business-line-of-credit">
                <Badge variant="outline" className="cursor-pointer hover:bg-white/10 border-white/30 text-gray-300">
                  Lines of Credit
                </Badge>
              </Link>
              <Link href="/funding/bridge-loans">
                <Badge variant="outline" className="cursor-pointer hover:bg-white/10 border-white/30 text-gray-300">
                  Bridge Loans
                </Badge>
              </Link>
              <Link href="/funding/commercial-real-estate-financing">
                <Badge variant="outline" className="cursor-pointer hover:bg-white/10 border-white/30 text-gray-300">
                  Commercial Real Estate
                </Badge>
              </Link>
              <Link href="/funding-wizard">
                <Badge className="cursor-pointer bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">
                  Funding Wizard
                </Badge>
              </Link>
            </div>
          </div>
        </section>

        {/* Trust Section */}
        <section className="py-12 bg-[#0d1e35] border-t border-white/10">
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

export default FundingLandingPage;
