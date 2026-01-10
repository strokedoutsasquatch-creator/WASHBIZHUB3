import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  CheckCircle, Users, TrendingUp, Shield, Award, 
  Mail, ArrowRight, Star, Building2, MessageCircle,
  DollarSign, Target, Clock, Globe, Zap,
  ChevronDown, ChevronUp
} from "lucide-react";
import { useState } from "react";
import { motion } from "framer-motion";
import { SEO } from "@/components/SEO";
import { Helmet } from "react-helmet-async";
import logoUrl from "@assets/WBH_LOGO_TRANSPARENT_1766327248095.png";

// FAQ data for structured content
const faqs = [
  {
    question: "How do I become a verified laundromat broker on WashBizHub?",
    answer: "Complete our broker application form with your company details, license information, and areas of expertise. Our team reviews all applications within 48 hours. Verified brokers receive a premium profile listing, qualified buyer leads, and access to our exclusive broker tools."
  },
  {
    question: "What are the requirements to join the WashBizHub broker network?",
    answer: "We require active real estate or business broker licensing, minimum 2 years experience in commercial transactions, professional liability insurance, and a commitment to ethical business practices. Laundromat-specific experience is preferred but not required."
  },
  {
    question: "How much does it cost to list as a broker on WashBizHub?",
    answer: "Basic broker listings are completely FREE. Premium verified broker profiles with enhanced visibility, priority leads, and marketing tools are available through our partnership program. Contact us for current partnership opportunities."
  },
  {
    question: "What kind of leads will I receive as a WashBizHub broker partner?",
    answer: "Our platform generates highly qualified buyer leads actively searching for laundromats. These include first-time buyers, experienced operators expanding their portfolio, and institutional investors. All leads are pre-screened with verified contact information and buying criteria."
  },
  {
    question: "How does WashBizHub verify broker credentials?",
    answer: "We verify all broker licenses through state regulatory databases, confirm insurance coverage, check professional references, and review transaction history. Verified brokers display a trust badge on their profile and receive priority placement in search results."
  },
  {
    question: "Can I list my laundromat clients' businesses for sale on WashBizHub?",
    answer: "Absolutely! Verified brokers can list unlimited laundromat businesses for sale with enhanced listing features including CLEANBI scores, financial analysis tools, and premium placement. Our platform reaches thousands of active buyers monthly."
  }
];

// Success metrics for E-E-A-T
const successMetrics = [
  { value: "$250M+", label: "Transaction Volume", icon: DollarSign },
  { value: "500+", label: "Laundromats Sold", icon: Building2 },
  { value: "150+", label: "Verified Brokers", icon: Users },
  { value: "50K+", label: "Monthly Buyers", icon: Target },
];

// Process steps for HowTo schema
const processSteps = [
  {
    step: 1,
    title: "Submit Application",
    description: "Complete our online broker application with your company information, licensing details, and areas of specialization.",
    duration: "5 minutes"
  },
  {
    step: 2,
    title: "Verification Review",
    description: "Our team verifies your broker license, insurance, and professional credentials through official databases.",
    duration: "24-48 hours"
  },
  {
    step: 3,
    title: "Profile Setup",
    description: "Create your verified broker profile with bio, specializations, coverage areas, and past transaction highlights.",
    duration: "15 minutes"
  },
  {
    step: 4,
    title: "Start Receiving Leads",
    description: "Get matched with qualified buyers based on your expertise and coverage area. Premium partners receive priority leads.",
    duration: "Immediate"
  }
];

// Benefits for brokers
const brokerBenefits = [
  {
    icon: Target,
    title: "Qualified Buyer Leads",
    description: "Connect with pre-screened buyers actively searching for laundromats in your market. Our CLEANBI scoring helps match serious buyers with quality listings."
  },
  {
    icon: Globe,
    title: "National Exposure",
    description: "Your listings reach our network of 50,000+ monthly visitors, including first-time buyers, experienced operators, and institutional investors."
  },
  {
    icon: Zap,
    title: "CLEANBI Analytics",
    description: "Access our proprietary location intelligence system to provide clients with data-driven valuations and market analysis."
  },
  {
    icon: Shield,
    title: "Verified Trust Badge",
    description: "Stand out with our verified broker badge, showing buyers you've passed our credential verification and meet professional standards."
  },
  {
    icon: TrendingUp,
    title: "Market Intelligence",
    description: "Receive exclusive market reports, pricing trends, and industry insights to better serve your laundromat clients."
  },
  {
    icon: Award,
    title: "Premium Tools",
    description: "Access valuation calculators, ROI analyzers, and due diligence checklists designed specifically for laundromat transactions."
  }
];

// Testimonials for social proof
const testimonials = [
  {
    quote: "WashBizHub has become my primary source for qualified laundromat buyers. The CLEANBI system helps me price listings accurately and close deals faster.",
    author: "Michael Chen",
    title: "Senior Business Broker",
    company: "Pacific Business Advisors",
    location: "Los Angeles, CA",
    transactions: "75+ laundromats sold"
  },
  {
    quote: "The quality of leads from WashBizHub is exceptional. These are serious buyers with verified financials, not tire-kickers. My conversion rate has doubled.",
    author: "Sarah Martinez",
    title: "Commercial Broker",
    company: "Sunbelt Business Brokers",
    location: "Miami, FL",
    transactions: "120+ transactions"
  },
  {
    quote: "As a specialized laundromat broker, having access to WashBizHub's valuation tools and market data gives me a competitive edge in every listing presentation.",
    author: "Robert Thompson",
    title: "Laundromat Specialist",
    company: "Empire Laundry Brokers",
    location: "New York, NY",
    transactions: "200+ deals closed"
  }
];

function FAQItem({ question, answer, isOpen, onClick }: { 
  question: string; 
  answer: string; 
  isOpen: boolean; 
  onClick: () => void;
}) {
  return (
    <div className="border-b border-border last:border-0">
      <button
        className="flex items-center justify-between w-full py-4 text-left hover-elevate rounded-md px-2"
        onClick={onClick}
        data-testid={`faq-toggle-${question.slice(0, 20).replace(/\s+/g, '-').toLowerCase()}`}
      >
        <span className="font-medium text-foreground pr-4">{question}</span>
        {isOpen ? (
          <ChevronUp className="h-5 w-5 text-muted-foreground flex-shrink-0" />
        ) : (
          <ChevronDown className="h-5 w-5 text-muted-foreground flex-shrink-0" />
        )}
      </button>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="pb-4 px-2"
        >
          <p className="text-muted-foreground">{answer}</p>
        </motion.div>
      )}
    </div>
  );
}

export default function BrokerPartnersPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Generate FAQ Schema
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqs.map(faq => ({
      "@type": "Question",
      "name": faq.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.answer
      }
    }))
  };

  // Generate HowTo Schema
  const howToSchema = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    "name": "How to Become a Verified Laundromat Broker on WashBizHub",
    "description": "Step-by-step guide to joining the WashBizHub broker partner network and receiving qualified laundromat buyer leads.",
    "totalTime": "PT48H",
    "step": processSteps.map((step, index) => ({
      "@type": "HowToStep",
      "position": index + 1,
      "name": step.title,
      "text": step.description
    }))
  };

  // Organization schema for E-E-A-T
  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "WashBizHub",
    "description": "The #1 laundromat marketplace and business intelligence platform connecting buyers, sellers, and brokers.",
    "url": "https://washbizhub.com",
    "logo": "https://washbizhub.com/logo.png",
    "founder": {
      "@type": "Person",
      "name": "Nick Kremers",
      "jobTitle": "Founder & CEO"
    },
    "expert": {
      "@type": "Person",
      "name": "Larry Larsen",
      "jobTitle": "Laundromat Industry Expert",
      "description": "50+ years of laundromat industry experience, author, and consultant."
    },
    "areaServed": "United States",
    "sameAs": [
      "https://www.linkedin.com/company/washbizhub",
      "https://www.facebook.com/washbizhub"
    ]
  };

  return (
    <>
      <SEO
        title="Become a Verified Laundromat Broker | WashBizHub Broker Partner Program"
        description="Join WashBizHub's verified broker network and receive qualified laundromat buyer leads. Free listing for licensed brokers. Access CLEANBI analytics, valuation tools, and 50,000+ monthly buyers."
        keywords={["laundromat broker", "business broker", "sell laundromat", "laundry business broker", "coin laundry broker", "laundromat listings", "broker leads", "commercial broker"]}
        canonicalUrl="/broker-partners"
        ogType="website"
      />
      <Helmet>
        <script type="application/ld+json">
          {JSON.stringify(faqSchema)}
        </script>
        <script type="application/ld+json">
          {JSON.stringify(howToSchema)}
        </script>
        <script type="application/ld+json">
          {JSON.stringify(organizationSchema)}
        </script>
      </Helmet>

      <div className="min-h-screen bg-background">
        {/* Hero Section with dark wash for readability */}
        <section className="relative bg-gradient-to-br from-primary/95 via-primary to-primary/90 text-primary-foreground py-20 lg:py-28 overflow-hidden">
          <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" />
          <div className="container mx-auto px-4 relative z-10">
            <div className="max-w-4xl mx-auto text-center">
              <Badge variant="secondary" className="mb-4" data-testid="badge-broker-program">
                Broker Partner Program
              </Badge>
              
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6" data-testid="heading-main">
                Grow Your Laundromat Brokerage with{" "}
                <span className="text-[#C8A661]">Qualified Buyer Leads</span>
              </h1>
              
              <p className="text-xl md:text-2xl text-primary-foreground/90 mb-8 max-w-3xl mx-auto">
                Join 150+ verified brokers on the #1 laundromat marketplace. 
                Access 50,000+ monthly buyers, CLEANBI analytics, and industry-leading tools.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
                <Link href="/broker-signup">
                  <Button size="lg" variant="secondary" className="text-lg px-8" data-testid="button-apply-now">
                    Apply Now - It's Free
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
                <Link href="/brokers">
                  <Button size="lg" variant="outline" className="text-lg px-8 bg-white/10 backdrop-blur-sm border-white/30 text-white hover:bg-white/20" data-testid="button-view-directory">
                    View Broker Directory
                  </Button>
                </Link>
              </div>

              {/* Trust Indicators */}
              <div className="flex flex-wrap justify-center gap-6 text-sm text-primary-foreground/80">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-[#C8A661]" />
                  <span>Free Basic Listing</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-[#C8A661]" />
                  <span>Verified Badge</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-[#C8A661]" />
                  <span>Qualified Leads</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-[#C8A661]" />
                  <span>No Upfront Fees</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Success Metrics Section - E-E-A-T Social Proof */}
        <section className="py-12 bg-muted/30 border-b">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {successMetrics.map((metric, index) => (
                <motion.div
                  key={metric.label}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="text-center"
                >
                  <metric.icon className="h-8 w-8 mx-auto mb-2 text-primary" />
                  <div className="text-3xl md:text-4xl font-bold text-foreground" data-testid={`metric-${metric.label.toLowerCase().replace(/\s+/g, '-')}`}>
                    {metric.value}
                  </div>
                  <div className="text-sm text-muted-foreground">{metric.label}</div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="py-16 lg:py-24">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="heading-benefits">
                Why Brokers Choose WashBizHub
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Our platform is designed specifically for laundromat transactions, 
                giving you tools and leads that generic marketplaces can't match.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {brokerBenefits.map((benefit, index) => (
                <motion.div
                  key={benefit.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="h-full hover-elevate" data-testid={`card-benefit-${index}`}>
                    <CardHeader>
                      <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                        <benefit.icon className="h-6 w-6 text-primary" />
                      </div>
                      <CardTitle className="text-xl">{benefit.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground">{benefit.description}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works - HowTo Content */}
        <section className="py-16 lg:py-24 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="heading-how-it-works">
                How to Become a Verified Broker
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Get started in minutes. Our streamlined process gets you verified 
                and receiving leads within 48 hours.
              </p>
            </div>

            <div className="max-w-4xl mx-auto">
              <div className="grid md:grid-cols-2 gap-6">
                {processSteps.map((step, index) => (
                  <motion.div
                    key={step.step}
                    initial={{ opacity: 0, x: index % 2 === 0 ? -20 : 20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card className="relative overflow-hidden" data-testid={`step-${step.step}`}>
                      <div className="absolute top-0 left-0 h-full w-1 bg-primary" />
                      <CardHeader className="pb-2">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                            {step.step}
                          </div>
                          <div>
                            <CardTitle className="text-lg">{step.title}</CardTitle>
                            <Badge variant="outline" className="mt-1">
                              <Clock className="h-3 w-3 mr-1" />
                              {step.duration}
                            </Badge>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="text-muted-foreground">{step.description}</p>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="text-center mt-10">
              <Link href="/broker-signup">
                <Button size="lg" className="text-lg px-8" data-testid="button-get-started">
                  Get Started Today
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Testimonials - E-E-A-T Social Proof */}
        <section className="py-16 lg:py-24">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="heading-testimonials">
                What Brokers Are Saying
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Join the growing network of successful laundromat brokers using WashBizHub.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {testimonials.map((testimonial, index) => (
                <motion.div
                  key={testimonial.author}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="h-full" data-testid={`testimonial-${index}`}>
                    <CardContent className="pt-6">
                      <div className="flex gap-1 mb-4">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="h-5 w-5 fill-[#C8A661] text-[#C8A661]" />
                        ))}
                      </div>
                      <blockquote className="text-foreground mb-4 italic">
                        "{testimonial.quote}"
                      </blockquote>
                      <div className="border-t pt-4">
                        <div className="font-semibold">{testimonial.author}</div>
                        <div className="text-sm text-muted-foreground">{testimonial.title}</div>
                        <div className="text-sm text-muted-foreground">{testimonial.company}</div>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="secondary" className="text-xs">
                            {testimonial.location}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {testimonial.transactions}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Expert Credibility Section - E-E-A-T */}
        <section className="py-16 lg:py-24 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              <Card className="overflow-hidden">
                <div className="md:flex">
                  <div className="md:w-1/3 bg-primary/5 p-8 flex items-center justify-center">
                    <div className="text-center">
                      <div className="w-24 h-24 rounded-full bg-primary/20 mx-auto mb-4 flex items-center justify-center">
                        <Users className="h-12 w-12 text-primary" />
                      </div>
                      <div className="text-2xl font-bold">Larry Larsen</div>
                      <div className="text-muted-foreground">Industry Expert</div>
                    </div>
                  </div>
                  <CardContent className="md:w-2/3 p-8">
                    <h3 className="text-2xl font-bold mb-4" data-testid="heading-expert">
                      Backed by 50+ Years of Industry Expertise
                    </h3>
                    <p className="text-muted-foreground mb-4">
                      WashBizHub's valuation methodologies and market analysis are developed 
                      in partnership with Larry Larsen, a recognized authority in the laundromat 
                      industry with over five decades of hands-on experience.
                    </p>
                    <p className="text-muted-foreground mb-6">
                      Our platform combines Larry's deep industry knowledge with cutting-edge 
                      technology, including our proprietary CLEANBI location intelligence system, 
                      to give brokers the most accurate market data available.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <Badge variant="outline">
                        <Award className="h-3 w-3 mr-1" />
                        50+ Years Experience
                      </Badge>
                      <Badge variant="outline">
                        <Building2 className="h-3 w-3 mr-1" />
                        500+ Transactions
                      </Badge>
                      <Badge variant="outline">
                        <Users className="h-3 w-3 mr-1" />
                        Industry Author
                      </Badge>
                    </div>
                  </CardContent>
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="py-16 lg:py-24">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="heading-faq">
                  Frequently Asked Questions
                </h2>
                <p className="text-lg text-muted-foreground">
                  Everything you need to know about joining our broker network.
                </p>
              </div>

              <Card>
                <CardContent className="pt-6">
                  {faqs.map((faq, index) => (
                    <FAQItem
                      key={index}
                      question={faq.question}
                      answer={faq.answer}
                      isOpen={openFaq === index}
                      onClick={() => setOpenFaq(openFaq === index ? null : index)}
                    />
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Final CTA Section */}
        <section className="py-16 lg:py-24 bg-primary text-primary-foreground">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-3xl md:text-4xl font-bold mb-6" data-testid="heading-cta">
              Ready to Grow Your Laundromat Business?
            </h2>
            <p className="text-xl text-primary-foreground/90 mb-8 max-w-2xl mx-auto">
              Join the #1 platform for laundromat transactions. Apply in 5 minutes, 
              get verified in 48 hours, and start receiving qualified leads immediately.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
              <Link href="/broker-signup">
                <Button size="lg" variant="secondary" className="text-lg px-8" data-testid="button-apply-cta">
                  Apply Now - Free
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>

            <div className="flex flex-col sm:flex-row gap-6 justify-center text-primary-foreground/80">
              <a href="mailto:brokers@washbizhub.com" className="flex items-center gap-2 hover:text-white" data-testid="link-email">
                <Mail className="h-5 w-5" />
                <span>brokers@washbizhub.com</span>
              </a>
              <a href="https://wa.me/14798834314" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-white" data-testid="link-whatsapp">
                <MessageCircle className="h-5 w-5" />
                <span>WhatsApp Us</span>
              </a>
            </div>
          </div>
        </section>

        {/* Internal Links Footer for SEO */}
        <section className="py-8 bg-muted/30 border-t">
          <div className="container mx-auto px-4">
            <div className="flex flex-wrap justify-center gap-4 text-sm">
              <Link href="/brokers" className="text-muted-foreground hover:text-foreground">
                Broker Directory
              </Link>
              <span className="text-muted-foreground">•</span>
              <Link href="/laundromat-listings" className="text-muted-foreground hover:text-foreground">
                Laundromat Listings
              </Link>
              <span className="text-muted-foreground">•</span>
              <Link href="/list-on-washbizhub" className="text-muted-foreground hover:text-foreground">
                Sell Your Laundromat
              </Link>
              <span className="text-muted-foreground">•</span>
              <Link href="/cleanbi-explorer" className="text-muted-foreground hover:text-foreground">
                CLEANBI Explorer
              </Link>
              <span className="text-muted-foreground">•</span>
              <Link href="/consultation" className="text-muted-foreground hover:text-foreground">
                Talk to an Expert
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
