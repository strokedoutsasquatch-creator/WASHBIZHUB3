import { useState } from "react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { 
  DollarSign, CheckCircle2, Shield, Zap, Clock, Star, 
  ArrowRight, Building2, Users, TrendingUp, Phone, 
  BadgeCheck, Award, Loader2, Mail, MapPin, BookOpen,
  Calculator, Briefcase, Target, Lightbulb, GraduationCap
} from "lucide-react";
import { SEO } from "@/components/SEO";
import { AuthorBox, LARRY_LARSEN } from "@/components/EEATComponents";
import dexterImage from "@assets/Dexter-Newport_Laundry_1764784750639.png";

const EXPERIENCE_LEVELS = [
  { value: "complete-beginner", label: "Complete Beginner - Never owned a business" },
  { value: "business-owner", label: "Business Owner - Own other businesses, new to laundromats" },
  { value: "researching", label: "Actively Researching - Been studying for 1-6 months" },
  { value: "ready-to-buy", label: "Ready to Buy - Looking at specific opportunities" },
  { value: "investor", label: "Investor - Looking to add laundromats to portfolio" },
];

const INVESTMENT_RANGES = [
  { value: "under-100k", label: "Under $100,000" },
  { value: "100k-250k", label: "$100,000 - $250,000" },
  { value: "250k-500k", label: "$250,000 - $500,000" },
  { value: "500k-1m", label: "$500,000 - $1,000,000" },
  { value: "over-1m", label: "Over $1,000,000" },
];

const TIMELINE_OPTIONS = [
  { value: "asap", label: "As soon as possible" },
  { value: "1-3-months", label: "1-3 months" },
  { value: "3-6-months", label: "3-6 months" },
  { value: "6-12-months", label: "6-12 months" },
  { value: "just-learning", label: "Just learning for now" },
];

const HOW_WE_HELP = [
  { icon: Target, title: "Find the Right Opportunity", desc: "We help you identify laundromats that match your budget, goals, and market preferences." },
  { icon: Calculator, title: "Analyze the Numbers", desc: "Our tools and experts help you understand valuations, ROI, and cash flow projections." },
  { icon: DollarSign, title: "Secure Funding", desc: "Connect with our pre-vetted lending partners for SBA loans, equipment financing, and more." },
  { icon: Users, title: "Expert Guidance", desc: "Get advice from Larry Larsen and our team who've built 135+ laundromats." },
  { icon: BookOpen, title: "Education & Training", desc: "Access our courses, templates, and resources to learn the business inside and out." },
  { icon: Briefcase, title: "Close the Deal", desc: "We guide you through due diligence, negotiations, and closing your acquisition." },
];

const TRUST_SIGNALS = [
  { icon: BadgeCheck, stat: "135+", label: "Laundromats Designed" },
  { icon: Award, stat: "50+", label: "Years Combined Experience" },
  { icon: Users, stat: "10,000+", label: "Community Members" },
  { icon: Star, stat: "4.9/5", label: "Client Satisfaction" },
];

const FAQ_ITEMS = [
  {
    question: "How much money do I need to buy a laundromat?",
    answer: "Entry-level laundromats can be purchased for $50,000-$150,000, while mid-range opportunities typically run $200,000-$500,000. Premium, high-volume stores can exceed $1 million. Most buyers use SBA loans with 10-20% down payment."
  },
  {
    question: "Do I need laundromat experience to get started?",
    answer: "No prior laundromat experience is required. Many successful owners come from completely different industries. Our educational resources and expert guidance help you learn everything you need to know."
  },
  {
    question: "How long does it take to buy a laundromat?",
    answer: "The typical acquisition process takes 60-120 days from finding an opportunity to closing. This includes due diligence, financing approval, lease assignment, and closing procedures."
  },
  {
    question: "What kind of returns can I expect?",
    answer: "Well-run laundromats typically generate 20-35% cash-on-cash returns. Industry averages show $200,000-$400,000 in annual revenue for mid-sized stores. Returns depend on location, management, and market conditions."
  },
  {
    question: "Is a laundromat a good investment in 2025?",
    answer: "Yes, laundromats remain one of the most stable small businesses with a 94% success rate. The $6.8-7.1 billion industry benefits from recession-resistant demand and growing population in urban areas."
  },
];

export default function GetStartedPage() {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    state: "",
    experienceLevel: "",
    investmentRange: "",
    timeline: "",
    goals: "",
    questions: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.firstName || !formData.email || !formData.experienceLevel) {
      toast({
        title: "Please fill required fields",
        description: "Name, email, and experience level are required.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    
    try {
      const response = await fetch("/api/leads/get-started", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!response.ok) throw new Error("Failed to submit");

      toast({
        title: "Request Received!",
        description: "Our team will contact you within 24 hours to discuss your laundromat goals.",
      });

      setFormData({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        state: "",
        experienceLevel: "",
        investmentRange: "",
        timeline: "",
        goals: "",
        questions: "",
      });
    } catch (error) {
      toast({
        title: "Submission failed",
        description: "Please try again or email consult@washbizhub.com directly.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      "name": "Laundromat Investment Consulting",
      "description": "Expert guidance for first-time laundromat buyers. From finding opportunities to closing deals, we help you navigate every step of laundromat ownership.",
      "provider": {
        "@type": "Organization",
        "name": "WashBizHub",
        "url": "https://washbizhub.com"
      },
      "areaServed": "United States",
      "serviceType": "Business Consulting"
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
      "name": "Get Started in the Laundromat Business | Expert Guidance",
      "description": "New to laundromats? Get expert guidance from industry veterans who've built 135+ stores. Free consultation to discuss your goals.",
      "breadcrumb": {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://washbizhub.com" },
          { "@type": "ListItem", "position": 2, "name": "Get Started", "item": "https://washbizhub.com/get-started" }
        ]
      }
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Start a Laundromat Business | Expert Guidance for Beginners"
        description="New to laundromats? Get expert guidance from veterans who've built 135+ stores. Free consultation, funding help, deal analysis."
        canonicalUrl="/get-started"
        ogType="website"
        keywords={[
          "how to buy a laundromat",
          "start laundromat business",
          "laundromat investment guide",
          "first time laundromat buyer",
          "coin laundry business",
          "laundromat consulting",
          "buy laundromat beginner",
          "laundromat ownership"
        ]}
        structuredData={structuredData}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Get Started", url: "/get-started" }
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
              <GraduationCap className="w-3 h-3 mr-1" />
              New to Laundromats? Start Here
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-6 leading-tight" data-testid="text-hero-title">
              Your Journey to
              <span className="text-[#C8A661]"> Laundromat Ownership</span>
              <span className="text-white"> Starts Here</span>
            </h1>
            <p className="text-lg text-gray-300 mb-8">
              Whether you're a complete beginner or an experienced investor looking to diversify, 
              we'll connect you with the right resources, funding partners, and expert guidance 
              to make your laundromat dreams a reality. Our team has designed 135+ laundromats 
              and helped hundreds of first-time buyers succeed.
            </p>
            
            {/* Trust Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
              {TRUST_SIGNALS.map((signal, i) => (
                <div key={i} className="text-center" data-testid={`stat-${i}`}>
                  <signal.icon className="w-6 h-6 text-[#C8A661] mx-auto mb-2" />
                  <p className="text-2xl font-bold text-white">{signal.stat}</p>
                  <p className="text-xs text-gray-400">{signal.label}</p>
                </div>
              ))}
            </div>

            <Button 
              size="lg" 
              className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold"
              onClick={() => document.getElementById('consultation-form')?.scrollIntoView({ behavior: 'smooth' })}
              data-testid="button-scroll-form"
            >
              Get Free Consultation
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      </section>

      {/* How We Help Section */}
      <section className="py-16 bg-muted/30" data-testid="section-how-we-help">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">How We Help You Succeed</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              From your first question to closing day, we're with you every step of the way.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {HOW_WE_HELP.map((item, i) => (
              <Card key={i} className="hover-elevate" data-testid={`card-help-${i}`}>
                <CardContent className="pt-6">
                  <div className="w-12 h-12 rounded-full bg-[#C8A661]/20 flex items-center justify-center mb-4">
                    <item.icon className="w-6 h-6 text-[#C8A661]" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-2">{item.title}</h3>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Consultation Form + EEAT */}
      <section className="py-16" id="consultation-form" data-testid="section-form">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12">
            {/* Form */}
            <div>
              <Badge className="mb-4" variant="secondary">Free Consultation</Badge>
              <h2 className="text-3xl font-bold text-foreground mb-4">
                Tell Us About Your Goals
              </h2>
              <p className="text-muted-foreground mb-8">
                Fill out this form and our team will reach out within 24 hours to discuss 
                your laundromat aspirations and create a personalized action plan.
              </p>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="firstName">First Name *</Label>
                    <Input
                      id="firstName"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      placeholder="John"
                      required
                      data-testid="input-firstname"
                    />
                  </div>
                  <div>
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input
                      id="lastName"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      placeholder="Smith"
                      data-testid="input-lastname"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="email">Email Address *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="john@email.com"
                      required
                      data-testid="input-email"
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="(555) 123-4567"
                      data-testid="input-phone"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="state">State/Region</Label>
                  <Input
                    id="state"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    placeholder="California, Texas, etc."
                    data-testid="input-state"
                  />
                </div>

                <div>
                  <Label>Your Experience Level *</Label>
                  <Select value={formData.experienceLevel} onValueChange={(v) => setFormData({ ...formData, experienceLevel: v })}>
                    <SelectTrigger data-testid="select-experience">
                      <SelectValue placeholder="Select your experience level" />
                    </SelectTrigger>
                    <SelectContent>
                      {EXPERIENCE_LEVELS.map((level) => (
                        <SelectItem key={level.value} value={level.value}>{level.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Investment Budget</Label>
                  <Select value={formData.investmentRange} onValueChange={(v) => setFormData({ ...formData, investmentRange: v })}>
                    <SelectTrigger data-testid="select-investment">
                      <SelectValue placeholder="Select your budget range" />
                    </SelectTrigger>
                    <SelectContent>
                      {INVESTMENT_RANGES.map((range) => (
                        <SelectItem key={range.value} value={range.value}>{range.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Timeline to Purchase</Label>
                  <Select value={formData.timeline} onValueChange={(v) => setFormData({ ...formData, timeline: v })}>
                    <SelectTrigger data-testid="select-timeline">
                      <SelectValue placeholder="When are you looking to buy?" />
                    </SelectTrigger>
                    <SelectContent>
                      {TIMELINE_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="goals">Your Goals</Label>
                  <Textarea
                    id="goals"
                    value={formData.goals}
                    onChange={(e) => setFormData({ ...formData, goals: e.target.value })}
                    placeholder="Tell us about your goals - passive income, career change, portfolio diversification, etc."
                    rows={3}
                    data-testid="textarea-goals"
                  />
                </div>

                <div>
                  <Label htmlFor="questions">Any Questions?</Label>
                  <Textarea
                    id="questions"
                    value={formData.questions}
                    onChange={(e) => setFormData({ ...formData, questions: e.target.value })}
                    placeholder="What would you like to learn or discuss with our team?"
                    rows={3}
                    data-testid="textarea-questions"
                  />
                </div>

                <Button 
                  type="submit" 
                  size="lg" 
                  className="w-full bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold"
                  disabled={isSubmitting}
                  data-testid="button-submit"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      Get Free Consultation
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </>
                  )}
                </Button>

                <p className="text-xs text-muted-foreground text-center">
                  By submitting, you agree to receive communications from WashBizHub. 
                  We respect your privacy and will never share your information.
                </p>
              </form>
            </div>

            {/* EEAT / Larry Card */}
            <div className="space-y-6">
              <AuthorBox author={LARRY_LARSEN} />
              
              <Card className="bg-gradient-to-br from-[#0A1628] to-[#1a2942]">
                <CardContent className="pt-6">
                  <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                    <Phone className="w-5 h-5 text-[#C8A661]" />
                    Prefer to Talk?
                  </h3>
                  <p className="text-gray-400 text-sm mb-4">
                    Call or email us directly to discuss your laundromat goals with our team.
                  </p>
                  <div className="space-y-2">
                    <a href="tel:4798834314" className="flex items-center gap-2 text-white hover:text-[#C8A661] transition-colors">
                      <Phone className="w-4 h-4" />
                      (479) 883-4314
                    </a>
                    <a href="mailto:consult@washbizhub.com" className="flex items-center gap-2 text-white hover:text-[#C8A661] transition-colors">
                      <Mail className="w-4 h-4" />
                      consult@washbizhub.com
                    </a>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                    <Lightbulb className="w-5 h-5 text-[#C8A661]" />
                    What Happens Next?
                  </h3>
                  <ol className="space-y-3 text-sm text-muted-foreground">
                    <li className="flex gap-3">
                      <span className="w-6 h-6 rounded-full bg-[#C8A661] text-[#0A1628] font-bold text-xs flex items-center justify-center shrink-0">1</span>
                      <span>We review your submission within 24 hours</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="w-6 h-6 rounded-full bg-[#C8A661] text-[#0A1628] font-bold text-xs flex items-center justify-center shrink-0">2</span>
                      <span>A team member calls to understand your goals</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="w-6 h-6 rounded-full bg-[#C8A661] text-[#0A1628] font-bold text-xs flex items-center justify-center shrink-0">3</span>
                      <span>We create a personalized action plan</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="w-6 h-6 rounded-full bg-[#C8A661] text-[#0A1628] font-bold text-xs flex items-center justify-center shrink-0">4</span>
                      <span>Connect you with resources, funding, and opportunities</span>
                    </li>
                  </ol>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 bg-muted/30" data-testid="section-faq">
        <div className="max-w-4xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">Frequently Asked Questions</h2>
            <p className="text-muted-foreground">
              Common questions from first-time laundromat buyers.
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
          <h2 className="text-3xl font-bold text-[#0A1628] mb-4">Ready to Start Your Laundromat Journey?</h2>
          <p className="text-[#0A1628]/80 mb-8 text-lg">
            Join thousands of successful laundromat owners who started exactly where you are now.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button 
              size="lg" 
              className="bg-[#0A1628] hover:bg-[#0A1628]/90 text-white"
              onClick={() => document.getElementById('consultation-form')?.scrollIntoView({ behavior: 'smooth' })}
              data-testid="button-cta-consult"
            >
              Get Free Consultation
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
            <Link href="/laundromat-listings">
              <Button size="lg" variant="outline" className="border-[#0A1628] text-[#0A1628] hover:bg-[#0A1628]/10" data-testid="button-cta-listings">
                <Building2 className="w-4 h-4 mr-2" />
                Browse Laundromats
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
