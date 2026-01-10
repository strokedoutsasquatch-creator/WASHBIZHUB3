import { memo } from "react";
import { Link } from "wouter";
import { ExternalLink, Facebook, Twitter, MapPin, Building2, Mail, MessageCircle, Shield, UserCheck, FileText, Scale, Lock, Cookie, AlertCircle } from "lucide-react";
import { NewsletterSignup } from "@/components/NewsletterSignup";
import { LazyImage } from "@/components/LazyImage";
import logoUrl from "@assets/WBH_LOGO_TRANSPARENT_1766327248095.png";
import laundryHeroImage from "@assets/AdobeStock_711286802_1768016879279.jpeg";
import whatsappQR from "@assets/image_1765639493747.png";

const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL || "consult@washbizhub.com";
const GENERAL_EMAIL = "nick@washbizhub.com";
const CONSULT_EMAIL = "consult@washbizhub.com";

const legalLinks = [
  { href: "/privacy", label: "Privacy Policy", testId: "link-footer-privacy" },
  { href: "/terms", label: "Terms of Service", testId: "link-footer-terms" },
  { href: "/legal-disclaimer", label: "Legal Disclaimer", testId: "link-footer-legal" },
  { href: "/cookie-policy", label: "Cookie Policy", testId: "link-footer-cookies" },
  { href: "/accessibility", label: "Accessibility", testId: "link-footer-accessibility" },
  { href: "/dmca", label: "DMCA", testId: "link-footer-dmca" },
];

const productsLinks = [
  { href: "/cleanbi-explorer", label: "CLEANBI™ Explorer", testId: "link-footer-cleanbi-explorer", featured: true },
  { href: "/design-studio-pro", label: "Design Studio", testId: "link-footer-design-studio" },
  { href: "/service-guy-ai", label: "Service Guy AI", testId: "link-footer-service-guy-ai" },
];

const calculatorLinks = [
  { href: "/calculators", label: "Calculator Suite", testId: "link-footer-calculators", featured: true },
  { href: "/valuation-calculator", label: "Valuation Calculator", testId: "link-footer-valuation" },
  { href: "/roi-calculator", label: "ROI Calculator", testId: "link-footer-roi" },
  { href: "/loan-calculator", label: "Loan Calculator", testId: "link-footer-loan" },
  { href: "/utility-calculator", label: "Utility Costs", testId: "link-footer-utility" },
];

const marketplaceLinks = [
  { href: "/equipment", label: "Equipment Hub", testId: "link-footer-equipment-hub", featured: true },
  { href: "/buy-laundromat", label: "Buy a Laundromat", testId: "link-footer-buy-laundromat" },
  { href: "/sell-your-laundromat", label: "Sell Your Business", testId: "link-footer-sell-business" },
  { href: "/equipment-financing", label: "Equipment Financing", testId: "link-footer-equipment-financing" },
  { href: "/directory", label: "Vendor Directory", testId: "link-footer-vendor-directory" },
];

const resourcesLinks = [
  { href: "/forum", label: "Community Forum", testId: "link-footer-forum", featured: true },
  { href: "/blog", label: "Blog", testId: "link-footer-blog" },
  { href: "/courses", label: "Courses", testId: "link-footer-courses" },
  { href: "/book", label: "The Laundromat Bible", testId: "link-footer-laundromat-bible" },
  { href: "/industry-benchmarks", label: "Industry Benchmarks", testId: "link-footer-industry-benchmarks" },
];

const companyLinks = [
  { href: "/consultation", label: "Consult with Larry", testId: "link-footer-larry", featured: true },
  { href: "/pricing", label: "Pricing", testId: "link-footer-pricing" },
  { href: "/courses", label: "Academy", testId: "link-footer-academy" },
  { href: "/brokers", label: "Brokers", testId: "link-footer-brokers" },
  { href: "/our-partnership", label: "About Us", testId: "link-footer-about" },
  { href: "/support", label: "Support", testId: "link-footer-support" },
  { href: "/feedback", label: "Feedback", testId: "link-footer-feedback" },
];

function FooterComponent() {
  return (
    <footer className="relative mt-auto border-t border-[#d4af37]/10" data-testid="footer-main">
      {/* Navy brand background - matching header */}
      <div className="absolute inset-0 bg-[#0A1628]" aria-hidden="true" />
      
      <div className="relative z-10">
        {/* Trust Stats Bar */}
        <div className="border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 py-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              <div data-testid="stat-community">
                <div className="text-2xl md:text-3xl font-bold text-[#d4af37]">74K+</div>
                <div className="text-xs text-white/50 uppercase tracking-wider mt-1">Facebook Community</div>
              </div>
              <div data-testid="stat-analyses">
                <div className="text-2xl md:text-3xl font-bold text-[#d4af37]">50K+</div>
                <div className="text-xs text-white/50 uppercase tracking-wider mt-1">Analyses</div>
              </div>
              <div data-testid="stat-funding">
                <div className="text-2xl md:text-3xl font-bold text-[#d4af37]">$500M+</div>
                <div className="text-xs text-white/50 uppercase tracking-wider mt-1">Funding</div>
              </div>
              <div data-testid="stat-experience">
                <div className="text-2xl md:text-3xl font-bold text-[#d4af37]">50+ Yrs</div>
                <div className="text-xs text-white/50 uppercase tracking-wider mt-1">Experience</div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Footer Content */}
        <div className="max-w-7xl mx-auto px-4 py-10">
          <div className="grid grid-cols-2 md:grid-cols-6 gap-8">
            
            {/* Brand Column */}
            <div className="col-span-2 md:col-span-1">
              <LazyImage 
                src={logoUrl} 
                alt="WashBizHub" 
                className="h-12 w-auto mb-4" 
                width={120}
                height={48}
                data-testid="img-footer-logo"
              />
              <p className="text-white/50 text-sm mb-4 leading-relaxed">
                The #1 resource for laundromat owners and investors.
              </p>
              <div className="flex flex-col gap-2">
                <a
                  href="https://facebook.com/groups/thelaundromat"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-white/60 hover:text-[#d4af37] transition-colors text-sm"
                  data-testid="link-footer-facebook-group"
                >
                  <Facebook className="h-4 w-4" />
                  Join the 74K Facebook Group
                </a>
                <div className="flex items-center gap-3">
                  <a
                    href="https://facebook.com/washbizhub1"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-white/60 hover:text-[#d4af37] transition-colors"
                    data-testid="link-footer-facebook-page"
                  >
                    <Facebook className="h-4 w-4" />
                  </a>
                  <a
                    href="https://twitter.com/washbizhub"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-white/60 hover:text-[#d4af37] transition-colors"
                    data-testid="link-footer-twitter"
                  >
                    <Twitter className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </div>

            {/* Products */}
            <div>
              <h3 className="text-white font-semibold text-sm mb-4">Products</h3>
              <ul className="space-y-2.5">
                {productsLinks.map((link) => (
                  <li key={link.href}>
                    <Link 
                      href={link.href}
                      className={`text-sm cursor-pointer transition-colors block ${
                        link.featured 
                          ? "text-[#d4af37] hover:text-[#d4a030]" 
                          : "text-white/60 hover:text-white"
                      }`}
                      data-testid={link.testId}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Calculators */}
            <div>
              <h3 className="text-white font-semibold text-sm mb-4">Calculators</h3>
              <ul className="space-y-2.5">
                {calculatorLinks.map((link) => (
                  <li key={link.href}>
                    <Link 
                      href={link.href}
                      className={`text-sm cursor-pointer transition-colors block ${
                        link.featured 
                          ? "text-[#d4af37] hover:text-[#d4a030]" 
                          : "text-white/60 hover:text-white"
                      }`}
                      data-testid={link.testId}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Marketplace */}
            <div>
              <h3 className="text-white font-semibold text-sm mb-4">Marketplace</h3>
              <ul className="space-y-2.5">
                {marketplaceLinks.map((link) => (
                  <li key={link.href}>
                    <Link 
                      href={link.href}
                      className={`text-sm cursor-pointer transition-colors block ${
                        link.featured 
                          ? "text-[#d4af37] hover:text-[#d4a030]" 
                          : "text-white/60 hover:text-white"
                      }`}
                      data-testid={link.testId}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Resources */}
            <div>
              <h3 className="text-white font-semibold text-sm mb-4">Resources</h3>
              <ul className="space-y-2.5">
                {resourcesLinks.map((link) => (
                  <li key={link.href}>
                    <Link 
                      href={link.href}
                      className={`text-sm cursor-pointer transition-colors block ${
                        link.featured 
                          ? "text-[#d4af37] hover:text-[#d4a030]" 
                          : "text-white/60 hover:text-white"
                      }`}
                      data-testid={link.testId}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Company */}
            <div>
              <h3 className="text-white font-semibold text-sm mb-4">Company</h3>
              <ul className="space-y-2.5">
                {companyLinks.map((link) => (
                  <li key={link.href}>
                    <Link 
                      href={link.href}
                      className={`text-sm cursor-pointer transition-colors block ${
                        link.featured 
                          ? "text-[#d4af37] hover:text-[#d4a030]" 
                          : "text-white/60 hover:text-white"
                      }`}
                      data-testid={link.testId}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Newsletter Row */}
          <div className="mt-10 pt-8 border-t border-white/10">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div>
                <h3 className="text-white font-semibold text-sm mb-1">Stay Updated</h3>
                <p className="text-white/50 text-sm">Get industry insights and deals.</p>
              </div>
              <div className="w-full md:w-auto md:min-w-[320px]">
                <NewsletterSignup variant="compact" source="footer" />
              </div>
            </div>
          </div>

          {/* E-E-A-T Section: Human Oversight & Direct Contact */}
          <div className="mt-10 pt-8 border-t border-white/10">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Human Oversight */}
              <div className="flex items-start gap-4" data-testid="section-human-oversight">
                <div className="flex-shrink-0 p-2 bg-[#d4af37]/10 rounded-lg">
                  <UserCheck className="h-6 w-6 text-[#d4af37]" />
                </div>
                <div>
                  <h4 className="text-white font-semibold text-sm mb-1">Human-Verified Intelligence</h4>
                  <p className="text-white/50 text-xs leading-relaxed">
                    Every consultation reviewed by our expert team. 
                    AI-enhanced tools with human oversight for accurate, trustworthy guidance.
                  </p>
                </div>
              </div>

              {/* Direct Contact */}
              <div className="flex items-start gap-4" data-testid="section-direct-contact">
                <div className="flex-shrink-0 p-2 bg-[#d4af37]/10 rounded-lg">
                  <Mail className="h-6 w-6 text-[#d4af37]" />
                </div>
                <div>
                  <h4 className="text-white font-semibold text-sm mb-2">Contact Us</h4>
                  <div className="space-y-1.5">
                    <a 
                      href={`mailto:${GENERAL_EMAIL}`}
                      className="flex items-center gap-2 text-white/70 hover:text-[#d4af37] transition-colors text-sm"
                      data-testid="link-footer-general-email"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      {GENERAL_EMAIL}
                    </a>
                    <a 
                      href={`mailto:${CONSULT_EMAIL}`}
                      className="flex items-center gap-2 text-white/70 hover:text-[#d4af37] transition-colors text-sm"
                      data-testid="link-footer-consult-email"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      {CONSULT_EMAIL}
                    </a>
                  </div>
                </div>
              </div>

              {/* WhatsApp QR */}
              <div className="flex items-start gap-4" data-testid="section-whatsapp">
                <div className="flex-shrink-0">
                  <LazyImage 
                    src={whatsappQR}
                    alt="Scan to message us on WhatsApp"
                    className="w-20 h-20 rounded-lg border border-white/10"
                    width={80}
                    height={80}
                    data-testid="img-whatsapp-qr"
                  />
                </div>
                <div>
                  <h4 className="text-white font-semibold text-sm mb-1 flex items-center gap-1.5">
                    <MessageCircle className="h-4 w-4 text-[#25D366]" />
                    WhatsApp Direct
                  </h4>
                  <p className="text-white/50 text-xs leading-relaxed">
                    Scan to message us directly. Real answers from our team, usually within 24 hours.
                  </p>
                </div>
              </div>
            </div>

            {/* Editorial Standards Note */}
            <div className="mt-6 p-4 bg-white/5 rounded-lg border border-white/10" data-testid="section-editorial-standards">
              <div className="flex items-start gap-3">
                <Shield className="h-5 w-5 text-[#d4af37] flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-white font-semibold text-sm mb-1">Editorial Standards</h4>
                  <p className="text-white/50 text-xs leading-relaxed">
                    All content on WashBizHub is created and reviewed by laundromat industry professionals with combined 50+ years of experience. 
                    Our CLEANBI scores, calculators, and guides are regularly updated to reflect current market conditions. 
                    We maintain strict editorial independence and never accept payment for positive coverage.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Contact */}
          <div className="mt-8 pt-6 border-t border-white/10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="text-white/50 hover:text-[#d4af37] transition-colors text-sm"
              data-testid="link-footer-email"
            >
              {CONTACT_EMAIL}
            </a>
            <p className="text-white/30 text-xs">
              Consultations by appointment only
            </p>
          </div>
        </div>

        {/* Laundry Hero Banner with Legal Links */}
        <div className="relative h-48 md:h-56 overflow-hidden border-t border-white/10">
          <img 
            src={laundryHeroImage} 
            alt="Professional laundry services" 
            className="absolute inset-0 w-full h-full object-cover object-top opacity-20"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A1628]/98 via-[#0A1628]/85 to-[#0A1628]/98" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A1628] via-transparent to-[#0A1628]/95" />
          <div className="relative h-full flex flex-col items-center justify-center px-4">
            <div className="text-center mb-6">
              <p className="text-white/70 text-sm max-w-xl">
                Built for the <span className="text-[#d4af37] font-bold">74K-member</span> Facebook community across{" "}
                <span className="text-[#d4af37] font-bold">220+ countries</span>
              </p>
            </div>
            
            {/* Legal Links Grid */}
            <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 max-w-2xl">
              {legalLinks.map((link) => (
                <Link key={link.href} href={link.href}>
                  <span 
                    className="text-white/40 hover:text-[#d4af37] text-xs transition-colors cursor-pointer"
                    data-testid={link.testId}
                  >
                    {link.label}
                  </span>
                </Link>
              ))}
              <a 
                href="/sitemap.xml"
                className="text-white/40 hover:text-[#d4af37] text-xs transition-colors"
                data-testid="link-footer-sitemap"
              >
                Sitemap
              </a>
            </div>
          </div>
        </div>

        {/* Legal Disclaimer */}
        <div className="border-t border-white/10 py-6">
          <div className="max-w-7xl mx-auto px-4">
            <div className="text-center max-w-4xl mx-auto">
              <p className="text-white/40 text-xs leading-relaxed" data-testid="text-legal-disclaimer">
                <strong className="text-white/50">Disclaimer:</strong> All calculators, valuation tools, CLEANBI scores, 
                and business analysis provided on WashBizHub are for informational and educational purposes only. 
                They do not constitute financial, legal, or professional advice. Results are estimates based on 
                user inputs and publicly available data. Always consult qualified professionals (accountants, attorneys, 
                business brokers, and appraisers) before making business decisions. WashBizHub makes no guarantees 
                regarding accuracy, completeness, or suitability for any purpose. Use at your own risk.
              </p>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="border-t border-white/5 py-4">
          <div className="max-w-7xl mx-auto px-4 text-center">
            <p className="text-white/30 text-xs">
              © 2025 WashBizHub. All rights reserved. WashBizHub™ and CLEANBI™ are trademarks.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

// Memoized for performance - Footer rarely changes
export const Footer = memo(FooterComponent);
