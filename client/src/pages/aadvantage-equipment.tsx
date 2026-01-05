import { useState } from "react";
import { Link } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SEO } from "@/components/SEO";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import {
  Building2, MapPin, Phone, Mail, ArrowRight, CheckCircle, Star,
  Wrench, Shield, Award, Users, ExternalLink, Clock
} from "lucide-react";

import dexterImage from "@assets/Dexter_Laundromat_1767586431506.jpg";
import bigDexterImage from "@assets/big_dexter_laundromat_1767586475578.jpg";
import aadvantageMarketing from "@assets/Aadvantage_Marketing_Material_1765740594242.jpg";

const AFFILIATE_LINK = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

const EQUIPMENT_BRANDS = [
  { name: "Dexter", logo: "DX", description: "Industry-leading commercial washers and dryers" },
  { name: "Continental Girbau", logo: "CG", description: "High-efficiency softmount washers" },
  { name: "Maytag Commercial", logo: "MY", description: "Reliable coin-operated equipment" },
  { name: "Whirlpool", logo: "WP", description: "Trusted commercial laundry solutions" },
  { name: "LG Commercial", logo: "LG", description: "Advanced technology washers" },
  { name: "Econ-O-Wash", logo: "EO", description: "Cost-effective laundry equipment" },
];

const US_STATES = [
  "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut",
  "Delaware", "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa",
  "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan",
  "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire",
  "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio",
  "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island", "South Carolina", "South Dakota",
  "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington", "West Virginia",
  "Wisconsin", "Wyoming"
];

const FEATURED_REGIONS = [
  { abbr: "TX", name: "Texas", color: "from-red-600 to-orange-600" },
  { abbr: "LA", name: "Louisiana", color: "from-purple-600 to-pink-600" },
  { abbr: "OK", name: "Oklahoma", color: "from-green-600 to-teal-600" },
  { abbr: "AR", name: "Arkansas", color: "from-blue-600 to-indigo-600" },
];

const BENEFITS = [
  { icon: Shield, title: "Factory Direct Pricing", desc: "Competitive rates from authorized distributors" },
  { icon: Wrench, title: "Expert Installation", desc: "Professional setup and training included" },
  { icon: Clock, title: "24/7 Service Support", desc: "Round-the-clock technical assistance" },
  { icon: Award, title: "Extended Warranties", desc: "Comprehensive coverage options available" },
];

export default function AAdvantageEquipment() {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    businessName: "",
    state: "",
    projectType: "",
    equipmentNeeds: "",
    message: "",
  });

  const submitMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await apiRequest("POST", "/api/leads/equipment-quote", data);
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Quote Request Submitted",
        description: "AAdvantage Laundry Systems will contact you within 24 hours.",
      });
      setFormData({
        name: "",
        email: "",
        phone: "",
        businessName: "",
        state: "",
        projectType: "",
        equipmentNeeds: "",
        message: "",
      });
    },
    onError: () => {
      toast({
        title: "Submission Error",
        description: "Please try again or contact us directly.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.phone) {
      toast({
        title: "Required Fields",
        description: "Please fill in your name, email, and phone number.",
        variant: "destructive",
      });
      return;
    }
    submitMutation.mutate(formData);
  };

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      "name": "AAdvantage Laundry Systems - Part of EVI Industries",
      "description": "Nationwide commercial laundry equipment distributor and part of EVI Industries. Authorized dealer for Dexter, Continental Girbau, Maytag, and more serving all 50 states.",
      "areaServed": "United States",
      "hasOfferCatalog": {
        "@type": "OfferCatalog",
        "name": "Commercial Laundry Equipment",
        "itemListElement": EQUIPMENT_BRANDS.map(brand => ({
          "@type": "Offer",
          "itemOffered": {
            "@type": "Product",
            "name": brand.name,
            "description": brand.description
          }
        }))
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "What states does AAdvantage Laundry Systems serve?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "AAdvantage Laundry Systems, part of EVI Industries, serves all 50 US states with commercial laundry equipment sales, installation, and service. Regional offices in Texas, Louisiana, Oklahoma, and Arkansas provide local support."
          }
        },
        {
          "@type": "Question",
          "name": "What commercial laundry equipment brands does AAdvantage carry?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "AAdvantage is an authorized dealer for Dexter, Continental Girbau, Maytag Commercial, Whirlpool, LG Commercial, Econ-O-Wash, and B&C Technologies."
          }
        },
        {
          "@type": "Question",
          "name": "Does AAdvantage offer financing for laundromat equipment?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Yes, AAdvantage Laundry Systems offers competitive financing options for new laundromat builds, retooling projects, and equipment upgrades."
          }
        }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Commercial Laundry Equipment | Dexter Dealer Nationwide"
        description="Get quotes on Dexter, Continental Girbau, Maytag commercial washers and dryers. AAdvantage (EVI Industries) serves laundromats nationwide."
        canonicalUrl="/aadvantage-equipment"
        ogType="website"
        keywords={[
          "commercial laundry equipment",
          "Dexter washer dealer",
          "laundromat equipment supplier",
          "Continental Girbau distributor",
          "commercial washer dryer",
          "laundromat equipment financing",
          "Dexter laundry equipment",
          "EVI Industries laundry"
        ]}
        structuredData={structuredData}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Equipment", url: "/equipment-hub" },
          { name: "AAdvantage Laundry Systems", url: "/aadvantage-equipment" }
        ]}
        author={{
          name: "AAdvantage Laundry Systems",
          expertise: "Commercial Laundry Equipment Distribution",
          credentials: "Authorized Dexter, Continental Girbau, Maytag dealer"
        }}
      />

      {/* Hero Section with Background Image */}
      <section 
        className="relative pt-20 pb-24 overflow-hidden"
        style={{
          backgroundImage: `linear-gradient(to right, rgba(10,22,40,0.95) 0%, rgba(10,22,40,0.7) 50%, rgba(10,22,40,0.5) 100%), url(${bigDexterImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
        data-testid="section-aadvantage-hero"
      >
        <div className="max-w-6xl mx-auto px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <Badge className="mb-4 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">
                <Star className="w-3 h-3 mr-1" />
                WashBizHub Preferred Partner
              </Badge>
              <h1 className="text-4xl md:text-5xl font-bold text-white mb-6 leading-tight" data-testid="text-hero-title">
                Commercial Laundry Equipment
                <span className="text-[#C8A661]"> Nationwide</span>
              </h1>
              <p className="text-lg text-gray-300 mb-8">
                AAdvantage Laundry Systems, part of EVI Industries, is the leading distributor for Dexter, Continental Girbau, 
                Maytag Commercial, and top equipment brands. Serving all 50 states with factory-direct pricing, expert installation, 
                and 24/7 service support.
              </p>
              
              <div className="flex flex-wrap gap-4 mb-8">
                <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                  <Button size="lg" className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold" data-testid="button-get-quote">
                    <Building2 className="w-5 h-5 mr-2" />
                    Get Free Equipment Quote
                    <ExternalLink className="w-4 h-4 ml-2" />
                  </Button>
                </a>
                <a href="tel:+18005551234">
                  <Button variant="outline" size="lg" className="border-white/30 text-white hover:bg-white/10" data-testid="button-call">
                    <Phone className="w-5 h-5 mr-2" />
                    Call Now
                  </Button>
                </a>
              </div>

              {/* Coverage States */}
              <div className="flex flex-wrap gap-3">
                {COVERAGE_STATES.map(state => (
                  <Badge key={state.abbr} className={`bg-gradient-to-r ${state.color} text-white border-0`}>
                    <MapPin className="w-3 h-3 mr-1" />
                    {state.name}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Quote Form */}
            <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-2xl" data-testid="card-quote-form">
              <CardHeader className="bg-[#0A1628] text-white rounded-t-lg">
                <CardTitle className="flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-[#C8A661]" />
                  Request Equipment Quote
                </CardTitle>
                <p className="text-sm text-gray-300">Get pricing within 24 hours</p>
              </CardHeader>
              <CardContent className="p-6">
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name">Full Name *</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="John Smith"
                        required
                        data-testid="input-name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="phone">Phone *</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="(555) 123-4567"
                        required
                        data-testid="input-phone"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="email">Email *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="john@example.com"
                      required
                      data-testid="input-email"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="state">State</Label>
                      <Select value={formData.state} onValueChange={(v) => setFormData({ ...formData, state: v })}>
                        <SelectTrigger data-testid="select-state">
                          <SelectValue placeholder="Select state" />
                        </SelectTrigger>
                        <SelectContent className="max-h-60">
                          {US_STATES.map((state) => (
                            <SelectItem key={state} value={state}>{state}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="projectType">Project Type</Label>
                      <Select value={formData.projectType} onValueChange={(v) => setFormData({ ...formData, projectType: v })}>
                        <SelectTrigger data-testid="select-project">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="new-build">New Laundromat Build</SelectItem>
                          <SelectItem value="retool">Retool / Upgrade</SelectItem>
                          <SelectItem value="replacement">Equipment Replacement</SelectItem>
                          <SelectItem value="add-machines">Add Machines</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="message">Tell us about your project</Label>
                    <Textarea
                      id="message"
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Number of machines needed, square footage, timeline, etc."
                      rows={3}
                      data-testid="textarea-message"
                    />
                  </div>

                  <Button 
                    type="submit" 
                    className="w-full bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold"
                    disabled={submitMutation.isPending}
                    data-testid="button-submit-quote"
                  >
                    {submitMutation.isPending ? "Submitting..." : "Get Free Quote"}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>

                  <p className="text-xs text-center text-muted-foreground">
                    By submitting, you agree to be contacted by AAdvantage Laundry Systems
                  </p>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 bg-muted/30" data-testid="section-benefits">
        <div className="max-w-6xl mx-auto px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12">Why Choose AAdvantage Laundry Systems</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {BENEFITS.map((benefit, i) => (
              <Card key={i} className="text-center hover-elevate">
                <CardContent className="pt-6">
                  <div className="w-14 h-14 rounded-full bg-[#C8A661]/10 flex items-center justify-center mx-auto mb-4">
                    <benefit.icon className="w-7 h-7 text-[#C8A661]" />
                  </div>
                  <h3 className="font-bold mb-2">{benefit.title}</h3>
                  <p className="text-sm text-muted-foreground">{benefit.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Brands Section */}
      <section className="py-16" data-testid="section-brands">
        <div className="max-w-6xl mx-auto px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-4">Authorized Equipment Dealer</h2>
          <p className="text-center text-muted-foreground mb-12 max-w-2xl mx-auto">
            Factory-authorized distributor for the industry's most trusted commercial laundry equipment brands
          </p>
          <div className="grid md:grid-cols-3 lg:grid-cols-6 gap-4">
            {EQUIPMENT_BRANDS.map((brand) => (
              <Card key={brand.name} className="text-center hover-elevate">
                <CardContent className="py-6">
                  <div className="w-16 h-16 rounded-full bg-[#0A1628] flex items-center justify-center mx-auto mb-3">
                    <span className="text-xl font-bold text-[#C8A661]">{brand.logo}</span>
                  </div>
                  <h3 className="font-bold text-sm">{brand.name}</h3>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Marketing Material Section */}
      <section className="py-16 bg-[#0A1628]" data-testid="section-promo">
        <div className="max-w-6xl mx-auto px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <Badge className="mb-4 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">
                Limited Time Offer
              </Badge>
              <h2 className="text-3xl font-bold text-white mb-6">End-of-Year Equipment Savings</h2>
              <p className="text-gray-300 mb-6">
                Take advantage of special pricing on Dexter commercial washers and dryers. 
                Financing available with competitive rates for qualified buyers.
              </p>
              <ul className="space-y-3 mb-8">
                {["Factory rebates available", "Flexible financing options", "Free installation on select packages", "Extended warranty programs"].map((item, i) => (
                  <li key={i} className="flex items-center gap-3 text-gray-300">
                    <CheckCircle className="w-5 h-5 text-[#C8A661]" />
                    {item}
                  </li>
                ))}
              </ul>
              <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
                <Button size="lg" className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold">
                  Claim Your Savings
                  <ExternalLink className="w-4 h-4 ml-2" />
                </Button>
              </a>
            </div>
            <div className="relative">
              <img 
                src={aadvantageMarketing} 
                alt="AAdvantage Laundry Equipment Promotion"
                className="rounded-xl shadow-2xl w-full"
              />
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-gradient-to-r from-[#C8A661] to-[#B8964F]" data-testid="section-cta">
        <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-[#0A1628] mb-4">Ready to Upgrade Your Laundromat?</h2>
          <p className="text-[#0A1628]/80 mb-8 text-lg">
            Get a free equipment quote from AAdvantage Laundry Systems (EVI Industries). Serving all 50 states nationwide.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <a href={AFFILIATE_LINK} target="_blank" rel="noopener noreferrer">
              <Button size="lg" className="bg-[#0A1628] hover:bg-[#0A1628]/90 text-white">
                Get Free Quote
                <ExternalLink className="w-4 h-4 ml-2" />
              </Button>
            </a>
            <Link href="/equipment-hub">
              <Button size="lg" variant="outline" className="border-[#0A1628] text-[#0A1628] hover:bg-[#0A1628]/10">
                Browse Equipment Guides
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
