import { Helmet } from "react-helmet-async";
import { JsonLd } from "./JsonLd";

function sanitizeObject<T extends object>(obj: T): T {
  return JSON.parse(JSON.stringify(obj, (_, value) => 
    value === undefined || value === null || value === '' || 
    (Array.isArray(value) && value.length === 0) ? undefined : value
  ));
}

interface BreadcrumbItem {
  name: string;
  url: string;
}

interface AuthorInfo {
  name: string;
  expertise: string;
  credentials?: string;
}

interface FAQItem {
  question: string;
  answer: string;
}

interface HowToStep {
  name: string;
  text: string;
  image?: string;
}

interface HowToData {
  name: string;
  description: string;
  steps: HowToStep[];
  totalTime?: string;
}

interface ProductOffer {
  name: string;
  description: string;
  price: string;
  priceCurrency?: string;
  availability?: 'InStock' | 'OutOfStock' | 'PreOrder';
  priceValidUntil?: string;
}

interface ReviewItem {
  author: string;
  authorType?: 'Person' | 'Organization';
  datePublished: string;
  reviewBody: string;
  ratingValue: number;
  bestRating?: number;
  worstRating?: number;
}

interface AggregateRatingData {
  itemName: string;
  itemType: 'Product' | 'SoftwareApplication' | 'Course' | 'LocalBusiness' | 'Organization' | 'Service';
  itemDescription?: string;
  ratingValue: number;
  reviewCount: number;
  bestRating?: number;
  worstRating?: number;
  reviews?: ReviewItem[];
}

interface LocalBusinessData {
  name: string;
  description?: string;
  businessType?: string;
  image?: string | string[];
  address: {
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: string;
  };
  geo?: { latitude: number; longitude: number };
  telephone?: string;
  email?: string;
  url?: string;
  openingHours?: string[];
  priceRange?: string;
}

interface SoftwareApplicationData {
  name: string;
  alternateName?: string[];
  description: string;
  applicationCategory?: string;
  operatingSystem?: string;
  featureList?: string[];
  screenshot?: string | string[];
  offers?: ProductOffer[];
  ratingValue?: number;
  reviewCount?: number;
}

interface VideoObjectData {
  name: string;
  description: string;
  thumbnailUrl: string | string[];
  uploadDate: string;
  duration?: string;
  contentUrl?: string;
  embedUrl?: string;
  interactionStatistic?: {
    watchCount?: number;
    likeCount?: number;
    commentCount?: number;
  };
  hasPart?: Array<{
    name: string;
    startOffset: number;
    endOffset?: number;
    url?: string;
  }>;
}

interface ToolApplicationData {
  name: string;
  description: string;
  applicationCategory?: string;
  applicationSubCategory?: string;
  operatingSystem?: string;
  browserRequirements?: string;
  softwareVersion?: string;
  featureList?: string[];
  screenshot?: string | string[];
  offers?: ProductOffer[];
  ratingValue?: number;
  reviewCount?: number;
  isAccessibleForFree?: boolean;
  creator?: {
    name: string;
    url?: string;
  };
}

interface SEOProps {
  title: string;
  description: string;
  canonicalUrl?: string;
  ogType?: "website" | "article" | "product" | "course";
  ogImage?: string;
  keywords?: string[];
  structuredData?: object | object[];
  breadcrumbs?: BreadcrumbItem[];
  author?: AuthorInfo;
  twitterHandle?: string;
  fbAppId?: string;
  faqs?: FAQItem[];
  howTo?: HowToData;
  productOffers?: ProductOffer[];
  speakableSelectors?: string[];
  speakableContent?: string[];
  datePublished?: string;
  dateModified?: string;
  articleSection?: string;
  noIndex?: boolean;
  aggregateRating?: AggregateRatingData;
  localBusiness?: LocalBusinessData;
  softwareApplication?: SoftwareApplicationData;
  videoObject?: VideoObjectData;
  toolApplication?: ToolApplicationData;
}

export function SEO({
  title,
  description,
  canonicalUrl,
  ogType = "website",
  ogImage = "/washbizhub-og-image.jpg",
  keywords = [],
  structuredData,
  breadcrumbs = [],
  author,
  twitterHandle = "@washbizhub",
  fbAppId = "557248372195",
  faqs = [],
  howTo,
  productOffers = [],
  speakableSelectors = ["h1", "h2", ".speakable"],
  speakableContent = [],
  datePublished,
  dateModified,
  articleSection,
  noIndex = false,
  aggregateRating,
  localBusiness,
  softwareApplication,
  videoObject,
  toolApplication,
}: SEOProps) {
  const siteName = "WashBizHub";
  const fullTitle = title.includes('WashBizHub') ? title : `${title} | ${siteName} - #1 Laundromat Resource`;
  const baseUrl = import.meta.env.VITE_BASE_URL || (typeof window !== 'undefined' ? window.location.origin : 'https://washbizhub.com');
  
  // Defensive: ensure keywords is always an array (handles accidental string input)
  const safeKeywords = Array.isArray(keywords) ? keywords : (typeof keywords === 'string' ? (keywords as string).split(',').map(k => k.trim()) : []);
  const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
  const canonical = canonicalUrl ? `${baseUrl}${canonicalUrl}` : `${baseUrl}${currentPath}`;
  const safeOgImage = ogImage || "/washbizhub-og-image.jpg";
  const ogImageUrl = safeOgImage.startsWith("http") ? safeOgImage : `${baseUrl}${safeOgImage}`;
  const currentDate = new Date().toISOString();

  // Organization structured data for E-E-A-T
  const organizationData = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "WashBizHub",
    "alternateName": "The #1 Laundromat Resource & Educational Hub",
    "url": baseUrl,
    "logo": `${baseUrl}/washbizhub-logo.png`,
    "description": "The #1 laundromat resource for owners, operators, brokers, investors, buyers, sellers, vendors. US & Global listings, CLEANBI analyzer, Chrome extension, valuations, competition analysis, courses, calculators, funding.",
    "sameAs": [
      "https://www.facebook.com/washbizhub1",
      "https://www.facebook.com/groups/thelaundromat",
      "https://twitter.com/washbizhub",
      "https://www.linkedin.com/company/washbizhub"
    ],
    "contactPoint": {
      "@type": "ContactPoint",
      "contactType": "Customer Service",
      "email": "support@washbizhub.com",
      "areaServed": "Worldwide",
      "availableLanguage": "English"
    },
    "founder": author ? {
      "@type": "Person",
      "name": author.name,
      "jobTitle": author.expertise,
      "description": author.credentials
    } : undefined
  };

  // WebSite structured data for site-wide search
  const websiteData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "WashBizHub",
    "alternateName": "The #1 Laundromat Resource & Educational Hub",
    "url": baseUrl,
    "description": "The #1 laundromat resource — listings, equipment, CLEANBI, courses, calculators, funding, and vendors. US & Global.",
    "potentialAction": {
      "@type": "SearchAction",
      "target": {
        "@type": "EntryPoint",
        "urlTemplate": `${baseUrl}/resources?searchQuery={search_term_string}`
      },
      "query-input": "required name=search_term_string"
    }
  };

  // Breadcrumb structured data
  const breadcrumbData = breadcrumbs.length > 0 ? {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": breadcrumbs.map((item, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": item.name,
      "item": item.url.startsWith('http') ? item.url : `${baseUrl}${item.url}`
    }))
  } : null;

  // Helper to strip HTML and validate FAQ items for Google
  const stripHtml = (html: string): string => {
    if (!html) return '';
    return html
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  };

  // Filter FAQs to only valid ones (Google requires proper Q&A format)
  const validFaqs = faqs.filter(faq => {
    const q = faq.question?.trim();
    const a = stripHtml(faq.answer);
    return q && a && q.length >= 10 && a.length >= 25;
  });

  // FAQPage structured data for AEO (Answer Engine Optimization)
  const faqData = validFaqs.length > 0 ? {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": validFaqs.map(faq => ({
      "@type": "Question",
      "name": faq.question.trim(),
      "acceptedAnswer": {
        "@type": "Answer",
        "text": stripHtml(faq.answer)
      }
    }))
  } : null;

  // HowTo structured data for step-by-step guides
  const howToData = howTo ? {
    "@context": "https://schema.org",
    "@type": "HowTo",
    "name": howTo.name,
    "description": howTo.description,
    "step": howTo.steps.map((step, index) => ({
      "@type": "HowToStep",
      "position": index + 1,
      "name": step.name,
      "text": step.text,
      ...(step.image && { "image": step.image })
    })),
    ...(howTo.totalTime && { "totalTime": howTo.totalTime })
  } : null;

  // Product/Offer structured data for pricing tiers
  const productData = productOffers.length > 0 ? {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": "WashBizHub Platform",
    "description": "Complete laundromat management platform with CLEANBI scoring, POS system, AI consulting, and business tools.",
    "brand": {
      "@type": "Brand",
      "name": "WashBizHub"
    },
    "offers": productOffers.map(offer => ({
      "@type": "Offer",
      "name": offer.name,
      "description": offer.description,
      "price": offer.price,
      "priceCurrency": offer.priceCurrency || "USD",
      "availability": `https://schema.org/${offer.availability || 'InStock'}`,
      ...(offer.priceValidUntil && { "priceValidUntil": offer.priceValidUntil }),
      "url": canonical
    }))
  } : null;

  // SpeakableSpecification for voice search optimization (Google Assistant, Alexa, etc.)
  const speakableData = (speakableContent.length > 0 || speakableSelectors.length > 0) ? {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": fullTitle,
    "url": canonical,
    "speakable": {
      "@type": "SpeakableSpecification",
      ...(speakableSelectors.length > 0 && { "cssSelector": speakableSelectors }),
      ...(speakableContent.length > 0 && { "xpath": speakableContent.map((_, i) => `//*[@data-speakable='${i}']`) })
    },
    "description": description
  } : null;

  // LocalBusiness structured data for broker pages
  const localBusinessData = localBusiness ? {
    "@context": "https://schema.org",
    "@type": localBusiness.businessType || "LocalBusiness",
    "name": localBusiness.name,
    ...(localBusiness.description && { "description": localBusiness.description }),
    ...(localBusiness.image && { 
      "image": Array.isArray(localBusiness.image) ? localBusiness.image : [localBusiness.image] 
    }),
    "address": {
      "@type": "PostalAddress",
      "streetAddress": localBusiness.address.streetAddress,
      "addressLocality": localBusiness.address.addressLocality,
      "addressRegion": localBusiness.address.addressRegion,
      "postalCode": localBusiness.address.postalCode,
      "addressCountry": localBusiness.address.addressCountry
    },
    ...(localBusiness.geo && {
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": localBusiness.geo.latitude,
        "longitude": localBusiness.geo.longitude
      }
    }),
    ...(localBusiness.telephone && { "telephone": localBusiness.telephone }),
    ...(localBusiness.email && { "email": localBusiness.email }),
    ...(localBusiness.url && { "url": localBusiness.url }),
    ...(localBusiness.openingHours && { "openingHoursSpecification": localBusiness.openingHours }),
    ...(localBusiness.priceRange && { "priceRange": localBusiness.priceRange })
  } : null;

  // SoftwareApplication structured data for CLEANBI and tools
  const softwareApplicationData = softwareApplication ? {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": softwareApplication.name,
    ...(softwareApplication.alternateName && { "alternateName": softwareApplication.alternateName }),
    "description": softwareApplication.description,
    "applicationCategory": softwareApplication.applicationCategory || "BusinessApplication",
    "operatingSystem": softwareApplication.operatingSystem || "Web Browser",
    "url": canonical,
    ...(softwareApplication.featureList && { "featureList": softwareApplication.featureList }),
    ...(softwareApplication.screenshot && { 
      "screenshot": Array.isArray(softwareApplication.screenshot) ? softwareApplication.screenshot : [softwareApplication.screenshot] 
    }),
    ...(softwareApplication.offers && softwareApplication.offers.length > 0 && {
      "offers": softwareApplication.offers.map(offer => ({
        "@type": "Offer",
        "name": offer.name,
        "description": offer.description,
        "price": offer.price,
        "priceCurrency": offer.priceCurrency || "USD",
        "availability": `https://schema.org/${offer.availability || 'InStock'}`,
        "url": canonical
      }))
    }),
    ...(softwareApplication.ratingValue && softwareApplication.reviewCount && {
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": softwareApplication.ratingValue.toString(),
        "reviewCount": softwareApplication.reviewCount.toString(),
        "bestRating": "5",
        "worstRating": "1"
      }
    }),
    "author": {
      "@type": "Organization",
      "name": "WashBizHub"
    }
  } : null;

  // AggregateRating and Review structured data for rich snippets in search results
  const aggregateRatingData = aggregateRating ? {
    "@context": "https://schema.org",
    "@type": aggregateRating.itemType,
    "name": aggregateRating.itemName,
    ...(aggregateRating.itemDescription && { "description": aggregateRating.itemDescription }),
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": aggregateRating.ratingValue,
      "reviewCount": aggregateRating.reviewCount,
      "bestRating": aggregateRating.bestRating || 5,
      "worstRating": aggregateRating.worstRating || 1
    },
    ...(aggregateRating.reviews && aggregateRating.reviews.length > 0 && {
      "review": aggregateRating.reviews.map(review => ({
        "@type": "Review",
        "author": {
          "@type": review.authorType || "Person",
          "name": review.author
        },
        "datePublished": review.datePublished,
        "reviewBody": review.reviewBody,
        "reviewRating": {
          "@type": "Rating",
          "ratingValue": review.ratingValue,
          "bestRating": review.bestRating || 5,
          "worstRating": review.worstRating || 1
        }
      }))
    })
  } : null;

  // VideoObject structured data for video content and YouTube embeds
  const videoObjectData = videoObject ? {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    "name": videoObject.name,
    "description": videoObject.description,
    "thumbnailUrl": Array.isArray(videoObject.thumbnailUrl) ? videoObject.thumbnailUrl : [videoObject.thumbnailUrl],
    "uploadDate": videoObject.uploadDate,
    ...(videoObject.duration && { "duration": videoObject.duration }),
    ...(videoObject.contentUrl && { "contentUrl": videoObject.contentUrl }),
    ...(videoObject.embedUrl && { "embedUrl": videoObject.embedUrl }),
    ...(videoObject.interactionStatistic && {
      "interactionStatistic": [
        ...(videoObject.interactionStatistic.watchCount ? [{
          "@type": "InteractionCounter",
          "interactionType": { "@type": "WatchAction" },
          "userInteractionCount": videoObject.interactionStatistic.watchCount
        }] : []),
        ...(videoObject.interactionStatistic.likeCount ? [{
          "@type": "InteractionCounter",
          "interactionType": { "@type": "LikeAction" },
          "userInteractionCount": videoObject.interactionStatistic.likeCount
        }] : []),
        ...(videoObject.interactionStatistic.commentCount ? [{
          "@type": "InteractionCounter",
          "interactionType": { "@type": "CommentAction" },
          "userInteractionCount": videoObject.interactionStatistic.commentCount
        }] : [])
      ]
    }),
    ...(videoObject.hasPart && videoObject.hasPart.length > 0 && {
      "hasPart": videoObject.hasPart.map(part => ({
        "@type": "Clip",
        "name": part.name,
        "startOffset": part.startOffset,
        ...(part.endOffset && { "endOffset": part.endOffset }),
        ...(part.url && { "url": part.url })
      }))
    }),
    "publisher": {
      "@type": "Organization",
      "name": "WashBizHub",
      "logo": {
        "@type": "ImageObject",
        "url": `${baseUrl}/washbizhub-logo.png`
      }
    }
  } : null;

  // WebApplication/Tool structured data for calculators and interactive tools
  const toolApplicationData = toolApplication ? {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "name": toolApplication.name,
    "description": toolApplication.description,
    "applicationCategory": toolApplication.applicationCategory || "FinanceApplication",
    ...(toolApplication.applicationSubCategory && { "applicationSubCategory": toolApplication.applicationSubCategory }),
    "operatingSystem": toolApplication.operatingSystem || "All",
    "browserRequirements": toolApplication.browserRequirements || "Requires JavaScript",
    ...(toolApplication.softwareVersion && { "softwareVersion": toolApplication.softwareVersion }),
    "url": canonical,
    ...(toolApplication.featureList && { "featureList": toolApplication.featureList }),
    ...(toolApplication.screenshot && { 
      "screenshot": Array.isArray(toolApplication.screenshot) ? toolApplication.screenshot : [toolApplication.screenshot] 
    }),
    ...(toolApplication.offers && toolApplication.offers.length > 0 && {
      "offers": toolApplication.offers.map(offer => ({
        "@type": "Offer",
        "name": offer.name,
        "description": offer.description,
        "price": offer.price,
        "priceCurrency": offer.priceCurrency || "USD",
        "availability": `https://schema.org/${offer.availability || 'InStock'}`,
        "url": canonical
      }))
    }),
    ...(toolApplication.isAccessibleForFree !== undefined && { "isAccessibleForFree": toolApplication.isAccessibleForFree }),
    ...(toolApplication.ratingValue && toolApplication.reviewCount && {
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": toolApplication.ratingValue.toString(),
        "reviewCount": toolApplication.reviewCount.toString(),
        "bestRating": "5",
        "worstRating": "1"
      }
    }),
    "creator": toolApplication.creator ? {
      "@type": "Organization",
      "name": toolApplication.creator.name,
      ...(toolApplication.creator.url && { "url": toolApplication.creator.url })
    } : {
      "@type": "Organization",
      "name": "WashBizHub",
      "url": baseUrl
    }
  } : null;

  return (
    <>
    <Helmet>
      {/* Primary Meta Tags */}
      <title>{fullTitle}</title>
      <meta name="title" content={fullTitle} />
      <meta name="description" content={description} />
      {safeKeywords.length > 0 && <meta name="keywords" content={safeKeywords.join(", ")} />}
      
      {/* Canonical URL */}
      <link rel="canonical" href={canonical} />

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={ogType} />
      <meta property="og:url" content={canonical} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={ogImageUrl} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:site_name" content={siteName} />
      <meta property="fb:app_id" content={fbAppId} />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={canonical} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImageUrl} />
      <meta name="twitter:site" content={twitterHandle} />
      <meta name="twitter:creator" content={twitterHandle} />

      {/* Mobile & PWA Meta Tags */}
      <meta name="theme-color" content="#1a2332" />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />

      {/* E-E-A-T Author Information */}
      {author && (
        <>
          <meta name="author" content={author.name} />
          <meta property="article:author" content={author.name} />
        </>
      )}

      {/* Robots Meta Tags */}
      <meta name="robots" content={noIndex ? "noindex, nofollow" : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"} />
      <meta name="googlebot" content={noIndex ? "noindex, nofollow" : "index, follow"} />

      {/* Structured Data (JSON-LD) - All sanitized to remove undefined/null/empty values */}
      <script type="application/ld+json">
        {JSON.stringify(sanitizeObject(organizationData))}
      </script>
      <script type="application/ld+json">
        {JSON.stringify(sanitizeObject(websiteData))}
      </script>
      {breadcrumbData && (
        <script type="application/ld+json">
          {JSON.stringify(sanitizeObject(breadcrumbData))}
        </script>
      )}
      {faqData && (
        <script type="application/ld+json">
          {JSON.stringify(sanitizeObject(faqData))}
        </script>
      )}
      {howToData && (
        <script type="application/ld+json">
          {JSON.stringify(sanitizeObject(howToData))}
        </script>
      )}
      {productData && (
        <script type="application/ld+json">
          {JSON.stringify(sanitizeObject(productData))}
        </script>
      )}
      {speakableData && (
        <script type="application/ld+json">
          {JSON.stringify(sanitizeObject(speakableData))}
        </script>
      )}
      {aggregateRatingData && (
        <script type="application/ld+json">
          {JSON.stringify(sanitizeObject(aggregateRatingData))}
        </script>
      )}
      {localBusinessData && (
        <script type="application/ld+json">
          {JSON.stringify(sanitizeObject(localBusinessData))}
        </script>
      )}
      {softwareApplicationData && (
        <script type="application/ld+json">
          {JSON.stringify(sanitizeObject(softwareApplicationData))}
        </script>
      )}
      {videoObjectData && (
        <script type="application/ld+json">
          {JSON.stringify(sanitizeObject(videoObjectData))}
        </script>
      )}
      {toolApplicationData && (
        <script type="application/ld+json">
          {JSON.stringify(sanitizeObject(toolApplicationData))}
        </script>
      )}
    </Helmet>
    {structuredData && <JsonLd schema={structuredData} />}
    </>
  );
}
