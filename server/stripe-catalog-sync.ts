/**
 * Stripe Product Catalog Sync
 * 
 * This script creates all WashBizHub products and prices in Stripe.
 * Run via: npx tsx server/stripe-catalog-sync.ts
 * Or call the API endpoint: POST /api/admin/stripe/sync-catalog
 */

import Stripe from 'stripe';
import { fileURLToPath } from 'url';

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('STRIPE_SECRET_KEY is required');
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-06-20' as any,
});

// Complete product catalog definition
export const PRODUCT_CATALOG = {
  // ================================================
  // CLEANBI LOCATION INTELLIGENCE
  // ================================================
  cleanbi: {
    starter: {
      name: 'CLEANBI Starter',
      description: 'Unlimited CLEANBI location analyses with full breakdowns, competitor mapping, and PDF exports.',
      metadata: { tier: 'starter', product_line: 'cleanbi' },
      prices: {
        monthly: { amount: 2900, interval: 'month' as const, envKey: 'STRIPE_PRICE_STARTER_MONTHLY' },
        annual: { amount: 29000, interval: 'year' as const, envKey: 'STRIPE_PRICE_STARTER_ANNUAL' },
      }
    },
    pro: {
      name: 'CLEANBI Pro',
      description: 'Everything in Starter plus API access (500 calls/mo), ROI calculator, Monte Carlo simulation, and phone support.',
      metadata: { tier: 'pro', product_line: 'cleanbi' },
      prices: {
        monthly: { amount: 9900, interval: 'month' as const, envKey: 'STRIPE_PRICE_PRO_MONTHLY' },
        annual: { amount: 99000, interval: 'year' as const, envKey: 'STRIPE_PRICE_PRO_ANNUAL' },
      }
    },
    enterprise: {
      name: 'CLEANBI Enterprise',
      description: 'Full access with unlimited API, white-label, ownership data, motivated seller scores, and dedicated account manager.',
      metadata: { tier: 'enterprise', product_line: 'cleanbi' },
      prices: {
        monthly: { amount: 69900, interval: 'month' as const, envKey: 'STRIPE_PRICE_ENTERPRISE_MONTHLY' },
        annual: { amount: 699000, interval: 'year' as const, envKey: 'STRIPE_PRICE_ENTERPRISE_ANNUAL' },
      }
    },
  },

  // ================================================
  // ALL-ACCESS BUNDLES (matches pricing page)
  // ================================================
  bundles: {
    business: {
      name: 'WashBizHub All-Access',
      description: 'Complete access to CLEANBI Pro, Service Guy AI Pro, POS Suite, and all premium templates.',
      metadata: { tier: 'business', product_line: 'bundle' },
      prices: {
        monthly: { amount: 14900, interval: 'month' as const, envKey: 'STRIPE_BUSINESS_MONTHLY_PRICE_ID' },
        annual: { amount: 149000, interval: 'year' as const, envKey: 'STRIPE_BUSINESS_ANNUAL_PRICE_ID' },
      }
    },
    enterprise: {
      name: 'WashBizHub Enterprise',
      description: 'Everything in All-Access plus API access, white-label reports, multi-location management, team seats, and dedicated account manager.',
      metadata: { tier: 'enterprise', product_line: 'bundle' },
      prices: {
        monthly: { amount: 29900, interval: 'month' as const, envKey: 'STRIPE_ENTERPRISE_MONTHLY_PRICE_ID' },
        annual: { amount: 299000, interval: 'year' as const, envKey: 'STRIPE_ENTERPRISE_ANNUAL_PRICE_ID' },
      }
    },
    academyBundle: {
      name: 'Forensic Investor Academy Bundle',
      description: 'All academy courses, templates, and exclusive Larry Larsen content.',
      metadata: { tier: 'academy_bundle', product_line: 'education' },
      prices: {
        oneTime: { amount: 99700, interval: null, envKey: 'STRIPE_PRICE_ACADEMY_BUNDLE' },
      }
    },
    vaultBundle: {
      name: 'Template Vault Bundle',
      description: 'All premium templates: Business Plan, Due Diligence, LOI, Financial Model, and more.',
      metadata: { tier: 'vault_bundle', product_line: 'templates' },
      prices: {
        oneTime: { amount: 29700, interval: null, envKey: 'STRIPE_PRICE_VAULT_BUNDLE' },
      }
    },
  },

  // ================================================
  // SERVICE GUY AI
  // ================================================
  serviceGuyAi: {
    pro: {
      name: 'Service Guy AI Pro',
      description: 'AI-powered equipment diagnostics with voice input, photo analysis, job tracking, and parts ordering.',
      metadata: { tier: 'pro', product_line: 'service_guy_ai' },
      prices: {
        monthly: { amount: 4900, interval: 'month' as const, envKey: 'STRIPE_SERVICE_GUY_AI_PRO_MONTHLY_PRICE_ID' },
        annual: { amount: 49000, interval: 'year' as const, envKey: 'STRIPE_SERVICE_GUY_AI_PRO_ANNUAL_PRICE_ID' },
      }
    },
  },

  // ================================================
  // POS SUITE
  // ================================================
  pos: {
    pro: {
      name: 'POS Suite Pro',
      description: 'Complete point-of-sale system with transaction register, WDF calculator, cash drawer, and daily summary.',
      metadata: { tier: 'pro', product_line: 'pos' },
      prices: {
        monthly: { amount: 7900, interval: 'month' as const, envKey: 'STRIPE_POS_PRO_MONTHLY_PRICE_ID' },
        annual: { amount: 79000, interval: 'year' as const, envKey: 'STRIPE_POS_PRO_ANNUAL_PRICE_ID' },
      }
    },
  },

  // ================================================
  // MARKETPLACE LISTINGS
  // ================================================
  // FREE TIER: "Basic" - 90 days, 5 photos, standard listing (NO Stripe product - handled in DB)
  // PAID TIERS: Showcase and Diamond with active-while-paying subscriptions
  listings: {
    showcase: {
      name: 'Marketplace Listing - Showcase',
      description: 'Featured placement, 30 photos, priority search, CLEANBI report, video support, phone inquiries. Active as long as subscription is active.',
      metadata: { tier: 'showcase', product_line: 'marketplace' },
      prices: {
        monthly: { amount: 9900, interval: 'month' as const, envKey: 'STRIPE_LISTING_SHOWCASE_PRICE_ID' },
      }
    },
    diamond: {
      name: 'Marketplace Listing - Diamond',
      description: 'Homepage featured, unlimited media, social promotion, broker assistance, valuation report, NDA protection. Active as long as subscription is active.',
      metadata: { tier: 'diamond', product_line: 'marketplace' },
      prices: {
        monthly: { amount: 29900, interval: 'month' as const, envKey: 'STRIPE_LISTING_DIAMOND_PRICE_ID' },
      }
    },
  },

  // ================================================
  // DISTRIBUTOR COMMAND CENTER
  // ================================================
  distributor: {
    enterprise: {
      name: 'Distributor Command Center',
      description: 'Enterprise AI hub for equipment distributors with fleet health dashboard, parts intelligence, and technician dispatch.',
      metadata: { tier: 'enterprise', product_line: 'distributor' },
      prices: {
        monthly: { amount: 99900, interval: 'month' as const, envKey: 'STRIPE_DISTRIBUTOR_MONTHLY_PRICE_ID' },
        annual: { amount: 999000, interval: 'year' as const, envKey: 'STRIPE_DISTRIBUTOR_ANNUAL_PRICE_ID' },
      }
    },
  },

  // ================================================
  // INDIVIDUAL TEMPLATES
  // ================================================
  templates: {
    dueDiligence: {
      name: 'Due Diligence Checklist Template',
      description: 'Comprehensive 200+ item checklist for laundromat acquisitions.',
      metadata: { type: 'template', template_id: 'due_diligence' },
      prices: {
        oneTime: { amount: 9700, interval: null, envKey: 'STRIPE_PRICE_TEMPLATE_DUE_DILIGENCE' },
      }
    },
    grandOpening: {
      name: 'Grand Opening Marketing Kit',
      description: 'Complete marketing materials for laundromat grand openings.',
      metadata: { type: 'template', template_id: 'grand_opening' },
      prices: {
        oneTime: { amount: 4700, interval: null, envKey: 'STRIPE_PRICE_TEMPLATE_GRAND_OPENING' },
      }
    },
    employeeHandbook: {
      name: 'Employee Handbook Template',
      description: 'Professional employee handbook customizable for laundromat operations.',
      metadata: { type: 'template', template_id: 'employee_handbook' },
      prices: {
        oneTime: { amount: 4700, interval: null, envKey: 'STRIPE_PRICE_TEMPLATE_EMPLOYEE_HANDBOOK' },
      }
    },
    wdfManual: {
      name: 'Wash-Dry-Fold Operations Manual',
      description: 'Complete WDF service operations guide with pricing, workflows, and customer management.',
      metadata: { type: 'template', template_id: 'wdf_manual' },
      prices: {
        oneTime: { amount: 7900, interval: null, envKey: 'STRIPE_PRICE_TEMPLATE_WDF_MANUAL' },
      }
    },
  },

  // ================================================
  // CLEANBI SINGLE REPORTS (One-time purchases)
  // Pricing: $29 Quick → $149 Standard → $349 Pro → $599 Enterprise
  // ================================================
  cleanbiReports: {
    quick: {
      name: 'CLEANBI Quick Score Report',
      description: 'Instant location grade with overall score summary. Gateway product for quick assessments.',
      metadata: { type: 'report', report_tier: 'quick' },
      prices: {
        oneTime: { amount: 2900, interval: null, envKey: 'STRIPE_PRICE_CLEANBI_QUICK' },
      }
    },
    standard: {
      name: 'CLEANBI Location Intelligence Report',
      description: 'Full 17-factor analysis with competitor mapping, Walk Score, demographics, and PDF export.',
      metadata: { type: 'report', report_tier: 'standard' },
      prices: {
        oneTime: { amount: 14900, interval: null, envKey: 'STRIPE_PRICE_CLEANBI_STANDARD' },
      }
    },
    pro: {
      name: 'CLEANBI Due Diligence Report',
      description: 'Comprehensive analysis with ROI projections, property intelligence, growth signals, and valuation estimates.',
      metadata: { type: 'report', report_tier: 'pro' },
      prices: {
        oneTime: { amount: 34900, interval: null, envKey: 'STRIPE_PRICE_CLEANBI_PRO' },
      }
    },
    enterprise: {
      name: 'CLEANBI Acquisition Ready Report',
      description: 'Full enterprise analysis with ownership data, motivated seller detection, AI insights, and deep competitor intelligence.',
      metadata: { type: 'report', report_tier: 'enterprise' },
      prices: {
        oneTime: { amount: 59900, interval: null, envKey: 'STRIPE_PRICE_CLEANBI_ENTERPRISE' },
      }
    },
  },

  // ================================================
  // BUSINESS DIRECTORY
  // ================================================
  directory: {
    boost: {
      name: 'Directory Boost',
      description: 'Enhanced visibility in the service provider directory.',
      metadata: { tier: 'boost', product_line: 'directory' },
      prices: {
        monthly: { amount: 4900, interval: 'month' as const, envKey: 'STRIPE_DIRECTORY_BOOST_PRICE_ID' },
      }
    },
    spotlight: {
      name: 'Directory Spotlight',
      description: 'Featured placement with logo and expanded profile.',
      metadata: { tier: 'spotlight', product_line: 'directory' },
      prices: {
        monthly: { amount: 14900, interval: 'month' as const, envKey: 'STRIPE_DIRECTORY_SPOTLIGHT_PRICE_ID' },
      }
    },
    pro: {
      name: 'Directory Pro',
      description: 'Premium placement with video, reviews, and lead generation tools.',
      metadata: { tier: 'pro', product_line: 'directory' },
      prices: {
        monthly: { amount: 29900, interval: 'month' as const, envKey: 'STRIPE_DIRECTORY_PRO_PRICE_ID' },
      }
    },
  },

  // ================================================
  // DIGITAL SHOWROOM - EQUIPMENT MARKETPLACE
  // ================================================
  showroom: {
    equipmentBasic: {
      name: 'Equipment Listing - Basic',
      description: 'List one equipment item for 30 days. Includes 5 photos and standard placement.',
      metadata: { tier: 'basic', product_line: 'showroom', listing_type: 'equipment' },
      prices: {
        oneTime: { amount: 1900, interval: null, envKey: 'STRIPE_SHOWROOM_EQUIPMENT_BASIC_PRICE_ID' },
      }
    },
    equipmentFeatured: {
      name: 'Equipment Listing - Featured',
      description: 'Featured equipment listing for 30 days. Priority placement, 15 photos, highlighted in search.',
      metadata: { tier: 'featured', product_line: 'showroom', listing_type: 'equipment' },
      prices: {
        oneTime: { amount: 4900, interval: null, envKey: 'STRIPE_SHOWROOM_EQUIPMENT_FEATURED_PRICE_ID' },
      }
    },
    equipmentPremium: {
      name: 'Equipment Listing - Premium',
      description: 'Premium equipment listing for 60 days. Top placement, unlimited photos, video support, social promotion.',
      metadata: { tier: 'premium', product_line: 'showroom', listing_type: 'equipment' },
      prices: {
        oneTime: { amount: 9900, interval: null, envKey: 'STRIPE_SHOWROOM_EQUIPMENT_PREMIUM_PRICE_ID' },
      }
    },
    vendorMonthly: {
      name: 'Equipment Vendor Subscription',
      description: 'Unlimited equipment listings for distributors and vendors. Priority support and analytics dashboard.',
      metadata: { tier: 'vendor', product_line: 'showroom' },
      prices: {
        monthly: { amount: 9900, interval: 'month' as const, envKey: 'STRIPE_SHOWROOM_VENDOR_MONTHLY_PRICE_ID' },
        annual: { amount: 99000, interval: 'year' as const, envKey: 'STRIPE_SHOWROOM_VENDOR_ANNUAL_PRICE_ID' },
      }
    },
    boostListing: {
      name: 'Showroom Boost - 7 Days',
      description: 'Boost any listing to featured placement for 7 days.',
      metadata: { tier: 'boost', product_line: 'showroom' },
      prices: {
        oneTime: { amount: 1900, interval: null, envKey: 'STRIPE_SHOWROOM_BOOST_PRICE_ID' },
      }
    },
  },

  // ================================================
  // PROFESSIONAL DIRECTORY LISTINGS
  // ================================================
  professionalDirectory: {
    basic: {
      name: 'Professional Directory - Basic',
      description: 'Basic listing in the professional directory. Includes profile, contact info, and service areas.',
      metadata: { tier: 'basic', product_line: 'professional_directory' },
      prices: {
        monthly: { amount: 2900, interval: 'month' as const, envKey: 'STRIPE_PRODIR_BASIC_MONTHLY_PRICE_ID' },
        annual: { amount: 29000, interval: 'year' as const, envKey: 'STRIPE_PRODIR_BASIC_ANNUAL_PRICE_ID' },
      }
    },
    featured: {
      name: 'Professional Directory - Featured',
      description: 'Featured listing with priority placement, logo display, expanded bio, and verification badge.',
      metadata: { tier: 'featured', product_line: 'professional_directory' },
      prices: {
        monthly: { amount: 7900, interval: 'month' as const, envKey: 'STRIPE_PRODIR_FEATURED_MONTHLY_PRICE_ID' },
        annual: { amount: 79000, interval: 'year' as const, envKey: 'STRIPE_PRODIR_FEATURED_ANNUAL_PRICE_ID' },
      }
    },
    premium: {
      name: 'Professional Directory - Premium',
      description: 'Premium listing with top placement, video profile, reviews section, lead generation, and dedicated support.',
      metadata: { tier: 'premium', product_line: 'professional_directory' },
      prices: {
        monthly: { amount: 14900, interval: 'month' as const, envKey: 'STRIPE_PRODIR_PREMIUM_MONTHLY_PRICE_ID' },
        annual: { amount: 149000, interval: 'year' as const, envKey: 'STRIPE_PRODIR_PREMIUM_ANNUAL_PRICE_ID' },
      }
    },
  },

  // ================================================
  // PARTS LISTINGS
  // ================================================
  partsListings: {
    basic: {
      name: 'Parts Listing - Basic',
      description: 'List parts for 30 days. 3 photos, standard placement.',
      metadata: { tier: 'basic', product_line: 'parts', listing_type: 'parts' },
      prices: {
        oneTime: { amount: 900, interval: null, envKey: 'STRIPE_PARTS_BASIC_PRICE_ID' },
      }
    },
    featured: {
      name: 'Parts Listing - Featured',
      description: 'Featured parts listing for 30 days. Priority placement, 10 photos.',
      metadata: { tier: 'featured', product_line: 'parts', listing_type: 'parts' },
      prices: {
        oneTime: { amount: 2900, interval: null, envKey: 'STRIPE_PARTS_FEATURED_PRICE_ID' },
      }
    },
    vendorUnlimited: {
      name: 'Parts Vendor Subscription',
      description: 'Unlimited parts listings for distributors. Priority support and bulk upload tools.',
      metadata: { tier: 'vendor', product_line: 'parts' },
      prices: {
        monthly: { amount: 4900, interval: 'month' as const, envKey: 'STRIPE_PARTS_VENDOR_MONTHLY_PRICE_ID' },
        annual: { amount: 49000, interval: 'year' as const, envKey: 'STRIPE_PARTS_VENDOR_ANNUAL_PRICE_ID' },
      }
    },
  },

  // ================================================
  // SERVICE PROVIDER LISTINGS
  // ================================================
  serviceProviders: {
    basic: {
      name: 'Service Provider - Basic',
      description: 'Basic service listing. Profile, contact info, service area coverage.',
      metadata: { tier: 'basic', product_line: 'services' },
      prices: {
        monthly: { amount: 2900, interval: 'month' as const, envKey: 'STRIPE_SERVICE_BASIC_MONTHLY_PRICE_ID' },
        annual: { amount: 29000, interval: 'year' as const, envKey: 'STRIPE_SERVICE_BASIC_ANNUAL_PRICE_ID' },
      }
    },
    featured: {
      name: 'Service Provider - Featured',
      description: 'Featured service listing. Priority placement, reviews, and lead notifications.',
      metadata: { tier: 'featured', product_line: 'services' },
      prices: {
        monthly: { amount: 7900, interval: 'month' as const, envKey: 'STRIPE_SERVICE_FEATURED_MONTHLY_PRICE_ID' },
        annual: { amount: 79000, interval: 'year' as const, envKey: 'STRIPE_SERVICE_FEATURED_ANNUAL_PRICE_ID' },
      }
    },
    premium: {
      name: 'Service Provider - Premium',
      description: 'Premium service listing. Top placement, video profile, instant lead alerts, verified badge.',
      metadata: { tier: 'premium', product_line: 'services' },
      prices: {
        monthly: { amount: 14900, interval: 'month' as const, envKey: 'STRIPE_SERVICE_PREMIUM_MONTHLY_PRICE_ID' },
        annual: { amount: 149000, interval: 'year' as const, envKey: 'STRIPE_SERVICE_PREMIUM_ANNUAL_PRICE_ID' },
      }
    },
  },

  // ================================================
  // LAUNDROMAT FOR SALE LISTINGS
  // ================================================
  businessListings: {
    basic: {
      name: 'Business Listing - Basic',
      description: 'List your laundromat for sale. 60-day listing, 10 photos, basic placement.',
      metadata: { tier: 'basic', product_line: 'business_sale' },
      prices: {
        oneTime: { amount: 9900, interval: null, envKey: 'STRIPE_BUSINESS_BASIC_PRICE_ID' },
      }
    },
    featured: {
      name: 'Business Listing - Featured',
      description: 'Featured business listing. 90-day listing, priority placement, 20 photos, highlighted in search.',
      metadata: { tier: 'featured', product_line: 'business_sale' },
      prices: {
        oneTime: { amount: 24900, interval: null, envKey: 'STRIPE_BUSINESS_FEATURED_PRICE_ID' },
      }
    },
    premium: {
      name: 'Business Listing - Premium',
      description: 'Premium business listing. 120-day listing, top placement, video tour, broker matching, social promotion.',
      metadata: { tier: 'premium', product_line: 'business_sale' },
      prices: {
        oneTime: { amount: 49900, interval: null, envKey: 'STRIPE_BUSINESS_PREMIUM_PRICE_ID' },
      }
    },
    brokerPackage: {
      name: 'Broker Listing Package',
      description: 'Unlimited business listings for brokers. Priority placement for all listings.',
      metadata: { tier: 'broker', product_line: 'business_sale' },
      prices: {
        monthly: { amount: 29900, interval: 'month' as const, envKey: 'STRIPE_BUSINESS_BROKER_MONTHLY_PRICE_ID' },
        annual: { amount: 299000, interval: 'year' as const, envKey: 'STRIPE_BUSINESS_BROKER_ANNUAL_PRICE_ID' },
      }
    },
  },

  // ================================================
  // SPONSORED PLACEMENTS / ADVERTISING
  // ================================================
  advertising: {
    homepageBanner: {
      name: 'Homepage Banner Ad',
      description: 'Premium banner placement on homepage. High visibility, 30-day rotation.',
      metadata: { tier: 'homepage', product_line: 'advertising' },
      prices: {
        monthly: { amount: 49900, interval: 'month' as const, envKey: 'STRIPE_AD_HOMEPAGE_MONTHLY_PRICE_ID' },
      }
    },
    categorySponsor: {
      name: 'Category Sponsorship',
      description: 'Sponsored placement at top of a category page. Equipment, Parts, or Services.',
      metadata: { tier: 'category', product_line: 'advertising' },
      prices: {
        monthly: { amount: 29900, interval: 'month' as const, envKey: 'STRIPE_AD_CATEGORY_MONTHLY_PRICE_ID' },
      }
    },
    featuredSpotlight: {
      name: 'Featured Spotlight',
      description: 'Rotating spotlight placement in search results and listings pages.',
      metadata: { tier: 'spotlight', product_line: 'advertising' },
      prices: {
        weekly: { amount: 9900, interval: null, envKey: 'STRIPE_AD_SPOTLIGHT_WEEKLY_PRICE_ID' },
        monthly: { amount: 19900, interval: 'month' as const, envKey: 'STRIPE_AD_SPOTLIGHT_MONTHLY_PRICE_ID' },
      }
    },
    newsletterSponsorship: {
      name: 'Newsletter Sponsorship',
      description: 'Sponsored placement in weekly newsletter to 10,000+ subscribers.',
      metadata: { tier: 'newsletter', product_line: 'advertising' },
      prices: {
        oneTime: { amount: 14900, interval: null, envKey: 'STRIPE_AD_NEWSLETTER_PRICE_ID' },
      }
    },
  },

  // ================================================
  // LEAD GENERATION
  // ================================================
  leadGeneration: {
    buyerLeadPack: {
      name: 'Buyer Lead Pack - 10 Leads',
      description: 'Receive 10 qualified buyer leads in your service area. Pre-screened and verified.',
      metadata: { tier: 'pack10', product_line: 'leads' },
      prices: {
        oneTime: { amount: 29900, interval: null, envKey: 'STRIPE_LEADS_PACK10_PRICE_ID' },
      }
    },
    buyerLeadSubscription: {
      name: 'Buyer Lead Subscription',
      description: 'Unlimited buyer leads in your service area. Priority access to new inquiries.',
      metadata: { tier: 'unlimited', product_line: 'leads' },
      prices: {
        monthly: { amount: 49900, interval: 'month' as const, envKey: 'STRIPE_LEADS_UNLIMITED_MONTHLY_PRICE_ID' },
      }
    },
    sellerLeadPack: {
      name: 'Seller Lead Pack - 5 Leads',
      description: 'Receive 5 motivated seller leads. Pre-qualified business owners looking to sell.',
      metadata: { tier: 'seller5', product_line: 'leads' },
      prices: {
        oneTime: { amount: 49900, interval: null, envKey: 'STRIPE_LEADS_SELLER5_PRICE_ID' },
      }
    },
    serviceLeadPack: {
      name: 'Service Lead Pack - 20 Leads',
      description: 'Receive 20 service request leads. Owners needing repairs, maintenance, or installation.',
      metadata: { tier: 'service20', product_line: 'leads' },
      prices: {
        oneTime: { amount: 19900, interval: null, envKey: 'STRIPE_LEADS_SERVICE20_PRICE_ID' },
      }
    },
  },

  // ================================================
  // EVENTS, WORKSHOPS & WEBINARS
  // ================================================
  events: {
    webinarLive: {
      name: 'Live Webinar Ticket',
      description: 'Access to live webinar with Larry Larsen. Q&A session included.',
      metadata: { tier: 'webinar', product_line: 'events' },
      prices: {
        oneTime: { amount: 4900, interval: null, envKey: 'STRIPE_EVENT_WEBINAR_PRICE_ID' },
      }
    },
    workshopHalfDay: {
      name: 'Half-Day Workshop',
      description: 'Intensive 4-hour virtual workshop. Deep dive into laundromat operations or acquisition.',
      metadata: { tier: 'workshop_half', product_line: 'events' },
      prices: {
        oneTime: { amount: 19900, interval: null, envKey: 'STRIPE_EVENT_WORKSHOP_HALF_PRICE_ID' },
      }
    },
    workshopFullDay: {
      name: 'Full-Day Workshop',
      description: 'Comprehensive 8-hour virtual workshop. Complete business mastery program.',
      metadata: { tier: 'workshop_full', product_line: 'events' },
      prices: {
        oneTime: { amount: 39900, interval: null, envKey: 'STRIPE_EVENT_WORKSHOP_FULL_PRICE_ID' },
      }
    },
    bootcamp: {
      name: 'Laundromat Bootcamp',
      description: '3-day intensive bootcamp. In-person or virtual. Includes all materials and certification.',
      metadata: { tier: 'bootcamp', product_line: 'events' },
      prices: {
        oneTime: { amount: 99900, interval: null, envKey: 'STRIPE_EVENT_BOOTCAMP_PRICE_ID' },
      }
    },
    vipMastermind: {
      name: 'VIP Mastermind Day',
      description: 'Exclusive full-day mastermind with Larry and select industry experts. Limited to 20 attendees.',
      metadata: { tier: 'vip', product_line: 'events' },
      prices: {
        oneTime: { amount: 249900, interval: null, envKey: 'STRIPE_EVENT_VIP_PRICE_ID' },
      }
    },
  },

  // ================================================
  // PHYSICAL PRODUCTS (Supplies, Chemicals, Merchandise)
  // ================================================
  physicalProducts: {
    soapCommercial: {
      name: 'Commercial Laundry Soap - Case',
      description: 'Professional-grade laundry detergent. 4-gallon case for commercial use.',
      metadata: { category: 'chemicals', product_line: 'physical' },
      prices: {
        oneTime: { amount: 8900, interval: null, envKey: 'STRIPE_PRODUCT_SOAP_CASE_PRICE_ID' },
      }
    },
    fabricSoftener: {
      name: 'Fabric Softener - Case',
      description: 'Commercial fabric softener. 4-gallon case for dispensing systems.',
      metadata: { category: 'chemicals', product_line: 'physical' },
      prices: {
        oneTime: { amount: 7900, interval: null, envKey: 'STRIPE_PRODUCT_SOFTENER_CASE_PRICE_ID' },
      }
    },
    bleachCommercial: {
      name: 'Commercial Bleach - Case',
      description: 'Industrial-strength bleach. 4-gallon case for commercial laundry.',
      metadata: { category: 'chemicals', product_line: 'physical' },
      prices: {
        oneTime: { amount: 5900, interval: null, envKey: 'STRIPE_PRODUCT_BLEACH_CASE_PRICE_ID' },
      }
    },
    suppliesStarterKit: {
      name: 'Laundromat Supplies Starter Kit',
      description: 'Complete starter kit: soap, softener, bleach, cleaning supplies, and signage.',
      metadata: { category: 'bundle', product_line: 'physical' },
      prices: {
        oneTime: { amount: 29900, interval: null, envKey: 'STRIPE_PRODUCT_STARTER_KIT_PRICE_ID' },
      }
    },
    suppliesMonthlyBox: {
      name: 'Monthly Supplies Box',
      description: 'Monthly delivery of essential supplies based on your store size. Never run out.',
      metadata: { category: 'subscription', product_line: 'physical' },
      prices: {
        monthly: { amount: 19900, interval: 'month' as const, envKey: 'STRIPE_PRODUCT_MONTHLY_BOX_PRICE_ID' },
      }
    },
    merchandiseTshirt: {
      name: 'WashBizHub T-Shirt',
      description: 'Premium cotton t-shirt with WashBizHub logo. Show your industry pride.',
      metadata: { category: 'merchandise', product_line: 'physical' },
      prices: {
        oneTime: { amount: 2900, interval: null, envKey: 'STRIPE_PRODUCT_TSHIRT_PRICE_ID' },
      }
    },
    merchandiseHat: {
      name: 'WashBizHub Hat',
      description: 'Embroidered cap with WashBizHub logo. Adjustable fit.',
      metadata: { category: 'merchandise', product_line: 'physical' },
      prices: {
        oneTime: { amount: 2400, interval: null, envKey: 'STRIPE_PRODUCT_HAT_PRICE_ID' },
      }
    },
    cleaningKit: {
      name: 'Machine Cleaning Kit',
      description: 'Complete kit for machine maintenance: descaler, drum cleaner, rubber conditioner.',
      metadata: { category: 'maintenance', product_line: 'physical' },
      prices: {
        oneTime: { amount: 4900, interval: null, envKey: 'STRIPE_PRODUCT_CLEANING_KIT_PRICE_ID' },
      }
    },
  },

  // ================================================
  // UNIFIED MEMBERSHIP (NEW SIMPLIFIED MODEL)
  // One tier: WashBizHub Pro at $49/mo ($39/mo annual)
  // Includes EVERYTHING: CLEANBI, Service Guy AI, POS, 
  // All Templates, Courses, Community, AI Tools
  // ================================================
  membership: {
    pro: {
      name: 'WashBizHub Pro Membership',
      description: 'Complete access to all WashBizHub tools: CLEANBI unlimited analyses, Service Guy AI, POS Suite, all premium templates, courses, community access, and 1GB storage.',
      metadata: { tier: 'pro', product_line: 'membership', includes: 'all_features' },
      prices: {
        monthly: { amount: 4900, interval: 'month' as const, envKey: 'STRIPE_MEMBERSHIP_PRO_MONTHLY_PRICE_ID' },
        annual: { amount: 46800, interval: 'year' as const, envKey: 'STRIPE_MEMBERSHIP_PRO_ANNUAL_PRICE_ID' }, // $39/mo = $468/year
      }
    },
  },

  // ================================================
  // CONSULTING ADD-ONS
  // Available to Pro members as additional services
  // ================================================
  consulting: {
    larrySession: {
      name: 'Larry Larsen 1-on-1 Consultation',
      description: 'One-hour private consultation with Larry Larsen. Deal review, strategy session, or industry guidance.',
      metadata: { tier: 'session', product_line: 'consulting', consultant: 'larry_larsen' },
      prices: {
        oneTime: { amount: 19900, interval: null, envKey: 'STRIPE_CONSULTING_LARRY_SESSION_PRICE_ID' },
      }
    },
    larryRetainer: {
      name: 'Larry Larsen Monthly Retainer',
      description: 'Monthly retainer with Larry Larsen. Priority access, unlimited email support, monthly strategy call.',
      metadata: { tier: 'retainer', product_line: 'consulting', consultant: 'larry_larsen' },
      prices: {
        monthly: { amount: 49900, interval: 'month' as const, envKey: 'STRIPE_CONSULTING_LARRY_RETAINER_PRICE_ID' },
      }
    },
  },

  // ================================================
  // STORAGE ADD-ON
  // Extra storage for Pro members
  // ================================================
  storage: {
    extra5gb: {
      name: 'Extra Storage Add-on (5GB)',
      description: 'Add 5GB of storage to your account for saved calculators, analyses, and documents.',
      metadata: { tier: 'addon', product_line: 'storage', storage_gb: '5' },
      prices: {
        monthly: { amount: 900, interval: 'month' as const, envKey: 'STRIPE_STORAGE_5GB_MONTHLY_PRICE_ID' },
      }
    },
  },
};

interface SyncResult {
  productsCreated: number;
  pricesCreated: number;
  productsUpdated: number;
  pricesUpdated: number;
  errors: string[];
  envVars: Record<string, string>;
}

export async function syncStripeCatalog(): Promise<SyncResult> {
  const result: SyncResult = {
    productsCreated: 0,
    pricesCreated: 0,
    productsUpdated: 0,
    pricesUpdated: 0,
    errors: [],
    envVars: {},
  };

  console.log('🔄 Starting Stripe catalog sync...');
  console.log(`📊 Mode: ${process.env.STRIPE_SECRET_KEY?.startsWith('sk_live') ? 'LIVE' : 'TEST'}`);

  // Flatten catalog into processable items
  const productItems: Array<{
    category: string;
    key: string;
    config: {
      name: string;
      description: string;
      metadata: Record<string, string>;
      prices: Record<string, { amount: number; interval: 'month' | 'year' | null; envKey: string }>;
    };
  }> = [];

  for (const [category, products] of Object.entries(PRODUCT_CATALOG)) {
    for (const [key, config] of Object.entries(products)) {
      productItems.push({ category, key, config: config as any });
    }
  }

  // Process each product
  for (const { category, key, config } of productItems) {
    const productIdEnvKey = `STRIPE_PRODUCT_${category.toUpperCase()}_${key.toUpperCase()}`;
    
    try {
      // Check if product already exists by searching
      const existingProducts = await stripe.products.search({
        query: `name:'${config.name}'`,
      });

      let product: Stripe.Product;

      if (existingProducts.data.length > 0) {
        // Update existing product
        product = await stripe.products.update(existingProducts.data[0].id, {
          name: config.name,
          description: config.description,
          metadata: config.metadata,
        });
        result.productsUpdated++;
        console.log(`✅ Updated product: ${config.name} (${product.id})`);
      } else {
        // Create new product
        product = await stripe.products.create({
          name: config.name,
          description: config.description,
          metadata: config.metadata,
        });
        result.productsCreated++;
        console.log(`🆕 Created product: ${config.name} (${product.id})`);
      }

      result.envVars[productIdEnvKey] = product.id;

      // Process prices for this product
      for (const [priceType, priceConfig] of Object.entries(config.prices)) {
        try {
          // Check if price already exists
          const existingPrices = await stripe.prices.list({
            product: product.id,
            active: true,
          });

          const matchingPrice = existingPrices.data.find(p => {
            if (priceConfig.interval === null) {
              return p.type === 'one_time' && p.unit_amount === priceConfig.amount;
            }
            return p.recurring?.interval === priceConfig.interval && p.unit_amount === priceConfig.amount;
          });

          let price: Stripe.Price;

          if (matchingPrice) {
            price = matchingPrice;
            result.pricesUpdated++;
            console.log(`  ✓ Price exists: ${priceType} - ${price.id}`);
          } else {
            // Create new price
            const priceParams: Stripe.PriceCreateParams = {
              product: product.id,
              unit_amount: priceConfig.amount,
              currency: 'usd',
              metadata: {
                ...config.metadata,
                price_type: priceType,
              },
            };

            if (priceConfig.interval) {
              priceParams.recurring = { interval: priceConfig.interval };
            }

            price = await stripe.prices.create(priceParams);
            result.pricesCreated++;
            console.log(`  🆕 Created price: ${priceType} - ${price.id}`);
          }

          result.envVars[priceConfig.envKey] = price.id;
        } catch (priceError: any) {
          result.errors.push(`Price error for ${config.name} (${priceType}): ${priceError.message}`);
          console.error(`  ❌ Price error: ${priceError.message}`);
        }
      }
    } catch (productError: any) {
      result.errors.push(`Product error for ${config.name}: ${productError.message}`);
      console.error(`❌ Product error: ${productError.message}`);
    }
  }

  console.log('\n📊 Sync Summary:');
  console.log(`  Products created: ${result.productsCreated}`);
  console.log(`  Products updated: ${result.productsUpdated}`);
  console.log(`  Prices created: ${result.pricesCreated}`);
  console.log(`  Prices updated: ${result.pricesUpdated}`);
  console.log(`  Errors: ${result.errors.length}`);

  if (Object.keys(result.envVars).length > 0) {
    console.log('\n🔑 Environment Variables to set:');
    for (const [key, value] of Object.entries(result.envVars)) {
      console.log(`  ${key}=${value}`);
    }
  }

  return result;
}

// CLI execution - ES module compatible
const isMainModule = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isMainModule) {
  syncStripeCatalog()
    .then(result => {
      if (result.errors.length > 0) {
        console.error('\n❌ Completed with errors');
        process.exit(1);
      }
      console.log('\n✅ Catalog sync complete!');
      process.exit(0);
    })
    .catch(err => {
      console.error('Fatal error:', err);
      process.exit(1);
    });
}
