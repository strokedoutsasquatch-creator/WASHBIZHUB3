import { Link } from "wouter";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Calendar, Users, Star, CheckCircle, ArrowRight, Award, Shield
} from "lucide-react";
import { RoadshowPromo } from "@/components/RoadshowPromo";
import aadvantageLogo from "@assets/als_logo_1768011670089.png";
import dexterLogo from "@assets/dexter_logo_transparent_1768011670098.png";
import atmDepotLogo from "@assets/WhatsApp_Image_2026-01-09_at_8.43.24_PM_1768013143062.jpeg";

const structuredData = {
  "@context": "https://schema.org",
  "@type": "Event",
  "name": "Houston Roadshow",
  "description": "Industry roadshow for laundromat professionals. Network with funding partners, see equipment demos, and get exclusive show pricing.",
  "url": "https://washbizhub.com/events",
  "startDate": "2026-02-21",
  "location": {
    "@type": "Place",
    "name": "Houston, TX",
    "address": {
      "@type": "PostalAddress",
      "addressLocality": "Houston",
      "addressRegion": "TX",
      "addressCountry": "US"
    }
  },
  "organizer": {
    "@type": "Organization",
    "name": "AAdvantage Laundry Systems",
    "url": "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry"
  },
  "performer": {
    "@type": "Organization",
    "name": "WashBizHub",
    "url": "https://washbizhub.com"
  }
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://washbizhub.com" },
    { "@type": "ListItem", "position": 2, "name": "Events", "item": "https://washbizhub.com/events" }
  ]
};

export default function Events() {
  return (
    <>
      <Helmet>
        <title>Laundromat Industry Events | Houston Roadshow | WashBizHub</title>
        <meta name="description" content="Join the Houston Roadshow on February 21, 2026. Network with industry professionals, see live equipment demos, and explore laundromat opportunities." />
        <meta name="keywords" content="laundromat events, Houston Roadshow, laundry industry, equipment demos, networking" />
        <link rel="canonical" href="https://washbizhub.com/events" />
        <meta property="og:title" content="Laundromat Industry Events | WashBizHub" />
        <meta property="og:description" content="Join the Houston Roadshow - Network with industry professionals, see live equipment demos, and explore opportunities." />
        <meta property="og:url" content="https://washbizhub.com/events" />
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
              <Calendar className="w-3 h-3 mr-1.5" />
              Industry Events
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Upcoming Industry Events
            </h1>
            <p className="text-gray-300 max-w-2xl mx-auto mb-8">
              Connect with industry leaders, see live equipment demos, and discover new opportunities at our featured events.
            </p>
            <div className="flex flex-wrap justify-center gap-6 text-sm text-gray-400">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#C8A661]" />
                Industry Experts
              </div>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#C8A661]" />
                Networking
              </div>
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-[#C8A661]" />
                Live Demos
              </div>
            </div>
          </div>
        </section>

        {/* E-E-A-T Trust Signals */}
        <section className="py-8 bg-muted/20 border-b">
          <div className="max-w-6xl mx-auto px-6">
            <div className="flex flex-wrap justify-center gap-8 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-[#C8A661]" />
                <span>Industry-Recognized Partners</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-[#C8A661]" />
                <span>Exclusive Show Pricing</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#C8A661]" />
                <span>Trusted Vendors</span>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Live Event - AAdvantage Houston Roadshow */}
        <section className="py-12 bg-gradient-to-b from-muted/10 to-transparent">
          <div className="max-w-4xl mx-auto px-6">
            <div className="text-center mb-6">
              <Badge className="bg-[#C8A661] text-[#0A1628] mb-3">Featured Live Event</Badge>
              <h2 className="text-2xl font-bold text-foreground">Industry Roadshow</h2>
            </div>
            <RoadshowPromo variant="card" />
          </div>
        </section>

        {/* Industry Partners / Sponsors */}
        <section className="py-10 border-y border-border/50 bg-card/30">
          <div className="max-w-4xl mx-auto px-6">
            <div className="text-center mb-6">
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Proud Partners</p>
              <h3 className="text-lg font-semibold text-foreground">Trusted by Industry Leaders</h3>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-8 md:gap-12">
              <a 
                href="https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry"
                target="_blank"
                rel="noopener noreferrer"
                className="group"
                data-testid="link-sponsor-aadvantage"
              >
                <img 
                  src={aadvantageLogo} 
                  alt="AAdvantage Laundry Systems" 
                  className="h-12 md:h-14 w-auto object-contain opacity-80 group-hover:opacity-100 transition-opacity"
                />
              </a>
              <a 
                href="https://Dexter.com"
                target="_blank"
                rel="noopener noreferrer"
                className="group"
                data-testid="link-sponsor-dexter"
              >
                <img 
                  src={dexterLogo} 
                  alt="Dexter Laundry" 
                  className="h-14 md:h-16 w-auto object-contain opacity-80 group-hover:opacity-100 transition-opacity dark:invert dark:brightness-200"
                />
              </a>
              <a 
                href="https://atmdepot.com/laundromat"
                target="_blank"
                rel="noopener noreferrer"
                className="group"
                data-testid="link-sponsor-atmdepot"
              >
                <img 
                  src={atmDepotLogo} 
                  alt="ATM Depot - The Ultimate Side Hustle" 
                  className="h-14 md:h-16 w-auto object-contain rounded-full opacity-80 group-hover:opacity-100 transition-opacity"
                />
              </a>
            </div>
            <p className="text-center text-xs text-muted-foreground mt-6">
              Interested in becoming a partner? <a href="/contact" className="text-[#C8A661] hover:underline">Contact us</a>
            </p>
          </div>
        </section>

        {/* Trade Show Calendar Link */}
        <section className="py-12">
          <div className="max-w-4xl mx-auto px-6">
            <Card className="hover-elevate border-dashed" data-testid="card-trade-shows">
              <CardContent className="p-6 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-[#0A1628] flex items-center justify-center shrink-0">
                    <Calendar className="w-6 h-6 text-[#C8A661]" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">Industry Trade Shows & Conferences</h3>
                    <p className="text-sm text-muted-foreground">Clean Show, CLA Excellence, and more industry events</p>
                  </div>
                </div>
                <Link href="/industry-events">
                  <Button variant="outline" data-testid="button-trade-shows">
                    View Trade Show Calendar <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* CTA */}
        <section className="py-16 bg-[#0A1628]">
          <div className="max-w-4xl mx-auto px-6 text-center">
            <h2 className="text-3xl font-bold text-white mb-4">Want to Partner With Us?</h2>
            <p className="text-gray-300 mb-8">
              Reach 74,000+ laundromat professionals through our platform and Facebook community.
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <Link href="/contact">
                <Button size="lg" className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628]">
                  Become a Partner
                </Button>
              </Link>
              <Link href="/consultation">
                <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10">
                  Book Consultation <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
