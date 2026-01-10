import { Link } from "wouter";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Calendar, Video, Users, Clock, Star, 
  CheckCircle, ArrowRight, Crown, Award, Shield
} from "lucide-react";
import { RoadshowPromo } from "@/components/RoadshowPromo";
import aadvantageLogo from "@assets/als_logo_1768011670089.png";
import dexterLogo from "@assets/dexter_logo_transparent_1768011670098.png";
import atmDepotLogo from "@assets/WhatsApp_Image_2026-01-09_at_8.43.24_PM_1768013143062.jpeg";

const EVENTS = [
  {
    id: "webinar",
    name: "Live Webinar",
    description: "Join Larry Larsen for live Q&A sessions on laundromat operations, acquisitions, and industry trends.",
    price: 49,
    duration: "60 min",
    format: "Virtual",
    features: ["Live Q&A", "Recording access", "Resource materials"],
    popular: false
  },
  {
    id: "workshop-half",
    name: "Half-Day Workshop",
    description: "Intensive 4-hour virtual workshop. Deep dive into laundromat operations or acquisition strategies.",
    price: 199,
    duration: "4 hours",
    format: "Virtual",
    features: ["Interactive sessions", "Workbook included", "30-day replay access", "Certificate of completion"],
    popular: true
  },
  {
    id: "workshop-full",
    name: "Full-Day Workshop",
    description: "Comprehensive 8-hour virtual workshop. Complete business mastery program covering all aspects.",
    price: 399,
    duration: "8 hours",
    format: "Virtual",
    features: ["Full curriculum", "1-on-1 breakout sessions", "Lifetime replay access", "Bonus templates"],
    popular: false
  },
  {
    id: "bootcamp",
    name: "Laundromat Bootcamp",
    description: "3-day intensive bootcamp. In-person or virtual options. Includes all materials and certification.",
    price: 999,
    duration: "3 days",
    format: "In-Person / Virtual",
    features: ["Comprehensive curriculum", "Networking opportunities", "Expert panel sessions", "Official certification", "Lunch included (in-person)"],
    popular: false
  },
  {
    id: "vip-mastermind",
    name: "VIP Mastermind Day",
    description: "Exclusive full-day mastermind with Larry and select industry experts. Limited to 20 attendees.",
    price: 2499,
    duration: "Full day",
    format: "In-Person",
    features: ["Intimate group setting", "Direct expert access", "Exclusive networking", "VIP dinner included", "Ongoing mastermind access"],
    popular: false,
    exclusive: true
  }
];

const UPCOMING = [
  {
    title: "Laundromat Acquisition 101",
    date: "January 15, 2026",
    time: "2:00 PM EST",
    type: "Webinar",
    spots: 45
  },
  {
    title: "WDF Profitability Masterclass",
    date: "January 22, 2026",
    time: "10:00 AM EST",
    type: "Workshop",
    spots: 20
  },
  {
    title: "Q1 Industry Outlook",
    date: "February 1, 2026",
    time: "1:00 PM EST",
    type: "Webinar",
    spots: 100
  }
];

const structuredData = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  "name": "WashBizHub Events & Training",
  "description": "Live webinars, workshops, and bootcamps for laundromat professionals led by Larry Larsen.",
  "url": "https://washbizhub.com/events",
  "numberOfItems": EVENTS.length,
  "itemListElement": EVENTS.map((event, i) => ({
    "@type": "ListItem",
    "position": i + 1,
    "item": {
      "@type": "Event",
      "name": event.name,
      "description": event.description,
      "eventAttendanceMode": event.format === "Virtual" 
        ? "https://schema.org/OnlineEventAttendanceMode" 
        : "https://schema.org/OfflineEventAttendanceMode",
      "offers": {
        "@type": "Offer",
        "price": event.price,
        "priceCurrency": "USD",
        "availability": "https://schema.org/InStock"
      },
      "organizer": {
        "@type": "Organization",
        "name": "WashBizHub",
        "url": "https://washbizhub.com"
      },
      "performer": {
        "@type": "Person",
        "name": "Larry Larsen",
        "jobTitle": "Laundromat Industry Expert",
        "description": "50+ years of laundromat industry experience"
      }
    }
  }))
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://washbizhub.com" },
    { "@type": "ListItem", "position": 2, "name": "Events & Training", "item": "https://washbizhub.com/events" }
  ]
};

const personSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  "name": "Larry Larsen",
  "jobTitle": "Laundromat Industry Expert",
  "description": "With over 50 years in the laundromat industry, Larry Larsen has helped thousands of operators and investors succeed.",
  "knowsAbout": ["Laundromat Operations", "Business Acquisitions", "Equipment Selection", "Location Analysis"],
  "alumniOf": "School of Hard Knocks - Real World Experience",
  "award": "Recognized industry authority"
};

function EventCard({ event }: { event: typeof EVENTS[0] }) {
  const isExclusive = 'exclusive' in event && event.exclusive;
  
  return (
    <Card className={`overflow-hidden ${event.popular ? 'border-[#C8A661] shadow-lg' : ''} ${isExclusive ? 'bg-[#0A1628] text-white' : ''}`} data-testid={`card-event-${event.id}`}>
      {event.popular && <div className="h-1 bg-[#C8A661]" />}
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-2 mb-4">
          <Badge variant={isExclusive ? "outline" : "secondary"} className={isExclusive ? "border-[#C8A661] text-[#C8A661]" : ""}>
            {event.format}
          </Badge>
          {event.popular && (
            <Badge className="bg-[#C8A661] text-[#0A1628]">Most Chosen</Badge>
          )}
          {isExclusive && (
            <Badge className="bg-[#C8A661] text-[#0A1628]">
              <Crown className="w-3 h-3 mr-1" />
              VIP
            </Badge>
          )}
        </div>
        
        <h3 className={`text-xl font-bold mb-2 ${isExclusive ? 'text-white' : 'text-foreground'}`}>
          {event.name}
        </h3>
        <p className={`text-sm mb-4 ${isExclusive ? 'text-gray-300' : 'text-muted-foreground'}`}>
          {event.description}
        </p>
        
        <div className="flex items-center gap-4 mb-4 text-sm">
          <div className={`flex items-center gap-1 ${isExclusive ? 'text-gray-400' : 'text-muted-foreground'}`}>
            <Clock className="w-4 h-4" />
            {event.duration}
          </div>
        </div>
        
        <ul className="space-y-2 mb-6">
          {event.features.map((f, i) => (
            <li key={i} className={`flex items-center gap-2 text-sm ${isExclusive ? 'text-gray-300' : 'text-muted-foreground'}`}>
              <CheckCircle className="w-4 h-4 text-[#C8A661] shrink-0" />
              {f}
            </li>
          ))}
        </ul>
        
        <div className="flex items-center justify-between pt-4 border-t border-border/50">
          <div>
            <span className="text-3xl font-bold text-[#C8A661]">${event.price}</span>
          </div>
          <Button 
            className={event.popular ? "bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628]" : ""}
            variant={event.popular ? "default" : "outline"}
            data-testid={`button-register-${event.id}`}
          >
            Register Now
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Events() {
  return (
    <>
      <Helmet>
        <title>Laundromat Training Events & Workshops | Larry Larsen | WashBizHub</title>
        <meta name="description" content="Join Larry Larsen for live webinars, workshops, and bootcamps. Learn from 50+ years of laundromat industry expertise. From $49 webinars to VIP masterminds." />
        <meta name="keywords" content="laundromat training, laundry business workshop, laundromat acquisition course, Larry Larsen, laundromat bootcamp" />
        <link rel="canonical" href="https://washbizhub.com/events" />
        <meta property="og:title" content="Laundromat Training Events & Workshops | WashBizHub" />
        <meta property="og:description" content="Learn from Larry Larsen - 50+ years of laundromat industry expertise. Live webinars, workshops, and exclusive masterminds." />
        <meta property="og:url" content="https://washbizhub.com/events" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="author" content="Larry Larsen" />
        <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(personSchema)}</script>
      </Helmet>

      <main className="min-h-screen bg-background pt-20">
        {/* Hero Section */}
        <section className="py-16 bg-[#0A1628]">
          <div className="max-w-6xl mx-auto px-6 text-center">
            <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]">
              <Calendar className="w-3 h-3 mr-1.5" />
              Events & Training
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Learn From the Industry Expert
            </h1>
            <p className="text-gray-300 max-w-2xl mx-auto mb-8">
              Join Larry Larsen and industry leaders for live training sessions, workshops, and exclusive masterminds.
            </p>
            <div className="flex flex-wrap justify-center gap-6 text-sm text-gray-400">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#C8A661]" />
                50+ years expertise
              </div>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#C8A661]" />
                10,000+ trained
              </div>
              <div className="flex items-center gap-2">
                <Video className="w-4 h-4 text-[#C8A661]" />
                Live & recorded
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
                <span>Industry-Recognized Expert</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-[#C8A661]" />
                <span>Certificates of Completion</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#C8A661]" />
                <span>Money-Back Guarantee</span>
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

        {/* Upcoming Events */}
        <section className="py-16 bg-muted/30">
          <div className="max-w-6xl mx-auto px-6">
            <div className="text-center mb-12">
              <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]">
                Coming Soon
              </Badge>
              <h2 className="text-3xl font-bold text-foreground mb-3">Upcoming Events</h2>
            </div>
            <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
              {UPCOMING.map((event, i) => (
                <Card key={i} className="hover-elevate" data-testid={`card-upcoming-${i}`}>
                  <CardContent className="p-6">
                    <Badge variant="outline" className="mb-3">{event.type}</Badge>
                    <h3 className="font-semibold text-foreground mb-2">{event.title}</h3>
                    <div className="text-sm text-muted-foreground space-y-1 mb-4">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        {event.date}
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        {event.time}
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">{event.spots} spots left</span>
                      <Button size="sm" variant="outline">Reserve Spot</Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Event Types */}
        <section className="py-16">
          <div className="max-w-6xl mx-auto px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground mb-3">Training Programs</h2>
              <p className="text-muted-foreground">From quick webinars to intensive bootcamps</p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {EVENTS.slice(0, 3).map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          </div>
        </section>

        {/* Premium Events */}
        <section className="py-16 bg-muted/30">
          <div className="max-w-6xl mx-auto px-6">
            <div className="text-center mb-12">
              <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]">
                <Crown className="w-3 h-3 mr-1.5" />
                Premium Experiences
              </Badge>
              <h2 className="text-3xl font-bold text-foreground mb-3">Intensive Training</h2>
              <p className="text-muted-foreground">For serious investors and operators</p>
            </div>
            <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              {EVENTS.slice(3).map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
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
            <h2 className="text-3xl font-bold text-white mb-4">Want a Private Training Session?</h2>
            <p className="text-gray-300 mb-8">
              Book a custom training session for your team or organization.
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <Link href="/consultation">
                <Button size="lg" className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628]">
                  Book Consultation
                </Button>
              </Link>
              <Link href="/contact">
                <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10">
                  Contact Us <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
