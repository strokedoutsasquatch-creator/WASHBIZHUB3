import { Link } from "wouter";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  ShoppingBag, Package, Sparkles, Truck, 
  CheckCircle, ArrowRight, Star, Shield, Award, AlertCircle
} from "lucide-react";

const SUPPLIES = [
  {
    id: "soap-commercial",
    name: "Commercial Laundry Soap",
    description: "Professional-grade laundry detergent. 4-gallon case for commercial use.",
    price: 89,
    category: "Chemicals",
    image: null,
    badge: null,
    sku: "WBH-SOAP-001",
    quantity: 24
  },
  {
    id: "fabric-softener",
    name: "Fabric Softener",
    description: "Commercial fabric softener. 4-gallon case for dispensing systems.",
    price: 79,
    category: "Chemicals",
    image: null,
    badge: null,
    sku: "WBH-SOFT-001",
    quantity: 18
  },
  {
    id: "bleach-commercial",
    name: "Commercial Bleach",
    description: "Industrial-strength bleach. 4-gallon case for commercial laundry.",
    price: 59,
    category: "Chemicals",
    image: null,
    badge: null,
    sku: "WBH-BLCH-001",
    quantity: 32
  },
  {
    id: "starter-kit",
    name: "Laundromat Supplies Starter Kit",
    description: "Complete starter kit: soap, softener, bleach, cleaning supplies, and signage.",
    price: 299,
    category: "Bundles",
    image: null,
    badge: "Best Value",
    sku: "WBH-STRK-001",
    quantity: 5
  },
  {
    id: "cleaning-kit",
    name: "Machine Cleaning Kit",
    description: "Complete kit for machine maintenance: descaler, drum cleaner, rubber conditioner.",
    price: 49,
    category: "Maintenance",
    image: null,
    badge: null,
    sku: "WBH-CLNK-001",
    quantity: 15
  }
];

const SUBSCRIPTIONS = [
  {
    id: "monthly-box",
    name: "Monthly Supplies Box",
    description: "Monthly delivery of essential supplies based on your store size. Never run out.",
    price: 199,
    period: "month",
    features: ["Auto-replenishment", "10% savings", "Free shipping", "Customizable contents"],
    quantity: null // Subscriptions don't have inventory limits
  }
];

const MERCHANDISE = [
  {
    id: "tshirt",
    name: "WashBizHub T-Shirt",
    description: "Premium cotton t-shirt with WashBizHub logo. Show your industry pride.",
    price: 29,
    category: "Apparel",
    sku: "WBH-TSH-001",
    quantity: 50
  },
  {
    id: "hat",
    name: "WashBizHub Hat",
    description: "Embroidered cap with WashBizHub logo. Adjustable fit.",
    price: 24,
    category: "Apparel",
    sku: "WBH-HAT-001",
    quantity: 35
  }
];

function StockBadge({ quantity }: { quantity: number | null }) {
  if (quantity === null) return null;
  
  if (quantity === 0) {
    return (
      <Badge variant="outline" className="text-red-600 border-red-300 bg-red-50 dark:bg-red-900/20">
        <AlertCircle className="w-3 h-3 mr-1" />
        Out of Stock
      </Badge>
    );
  }
  
  if (quantity <= 5) {
    return (
      <Badge variant="outline" className="text-amber-600 border-amber-300 bg-amber-50 dark:bg-amber-900/20">
        Only {quantity} left
      </Badge>
    );
  }
  
  return (
    <Badge variant="outline" className="text-green-600 border-green-300 bg-green-50 dark:bg-green-900/20">
      {quantity} in stock
    </Badge>
  );
}

const structuredData = {
  "@context": "https://schema.org",
  "@type": "Store",
  "name": "WashBizHub Supplies Shop",
  "description": "Commercial laundry supplies, chemicals, maintenance kits, and merchandise for laundromat operators.",
  "url": "https://washbizhub.com/shop",
  "image": "https://washbizhub.com/logo.png",
  "priceRange": "$24 - $299",
  "currenciesAccepted": "USD",
  "paymentAccepted": "Credit Card, Debit Card",
  "areaServed": {
    "@type": "Country",
    "name": "United States"
  },
  "brand": {
    "@type": "Brand",
    "name": "WashBizHub"
  },
  "hasOfferCatalog": {
    "@type": "OfferCatalog",
    "name": "Commercial Laundry Supplies",
    "itemListElement": SUPPLIES.map(p => ({
      "@type": "Offer",
      "itemOffered": {
        "@type": "Product",
        "name": p.name,
        "description": p.description,
        "sku": p.sku
      },
      "price": p.price,
      "priceCurrency": "USD",
      "availability": "https://schema.org/InStock"
    }))
  }
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://washbizhub.com" },
    { "@type": "ListItem", "position": 2, "name": "Shop", "item": "https://washbizhub.com/shop" }
  ]
};

function ProductCard({ product }: { product: typeof SUPPLIES[0] }) {
  const isOutOfStock = product.quantity === 0;
  
  return (
    <Card className={`overflow-hidden hover-elevate ${isOutOfStock ? 'opacity-75' : ''}`} data-testid={`card-product-${product.id}`}>
      <div className="h-48 bg-muted/50 flex items-center justify-center relative">
        <Package className="w-16 h-16 text-muted-foreground/30" />
        {isOutOfStock && (
          <div className="absolute inset-0 bg-background/60 flex items-center justify-center">
            <Badge variant="destructive" className="text-sm">Out of Stock</Badge>
          </div>
        )}
      </div>
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-2 mb-2">
          <Badge variant="outline" className="text-xs">{product.category}</Badge>
          {product.badge && (
            <Badge className="bg-[#C8A661] text-[#0A1628] text-xs">{product.badge}</Badge>
          )}
        </div>
        <h3 className="font-semibold text-foreground mb-2">{product.name}</h3>
        <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{product.description}</p>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-2xl font-bold text-[#C8A661]">${product.price}</span>
          <StockBadge quantity={product.quantity} />
        </div>
        <Button 
          size="sm" 
          className="w-full"
          disabled={isOutOfStock}
          data-testid={`button-add-${product.id}`}
        >
          {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
        </Button>
      </CardContent>
    </Card>
  );
}

export default function Shop() {
  return (
    <>
      <Helmet>
        <title>Commercial Laundry Supplies Shop | WashBizHub</title>
        <meta name="description" content="Shop commercial laundry supplies, professional chemicals, maintenance kits, and WashBizHub merchandise. Trusted by 10,000+ laundromat operators. Free shipping over $200." />
        <meta name="keywords" content="commercial laundry supplies, laundromat chemicals, laundry detergent bulk, fabric softener commercial, laundromat maintenance" />
        <link rel="canonical" href="https://washbizhub.com/shop" />
        <meta property="og:title" content="Commercial Laundry Supplies Shop | WashBizHub" />
        <meta property="og:description" content="Shop commercial laundry supplies, professional chemicals, and maintenance kits. Trusted by 10,000+ laundromat operators." />
        <meta property="og:url" content="https://washbizhub.com/shop" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Commercial Laundry Supplies Shop | WashBizHub" />
        <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
      </Helmet>

      <main className="min-h-screen bg-background pt-20">
        {/* Hero Section */}
        <section className="py-16 bg-[#0A1628]">
          <div className="max-w-6xl mx-auto px-6 text-center">
            <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]">
              <ShoppingBag className="w-3 h-3 mr-1.5" />
              Supplies Shop
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Everything Your Laundromat Needs
            </h1>
            <p className="text-gray-300 max-w-2xl mx-auto mb-8">
              Commercial-grade chemicals, maintenance supplies, and exclusive WashBizHub merchandise. Trusted by industry professionals.
            </p>
            <div className="flex flex-wrap justify-center gap-6 text-sm text-gray-400">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#C8A661]" />
                Free shipping over $200
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#C8A661]" />
                Commercial grade quality
              </div>
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#C8A661]" />
                Industry-trusted brands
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
                <span>10,000+ Operators Trust Us</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-[#C8A661]" />
                <span>Since 2024</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#C8A661]" />
                <span>Secure Checkout</span>
              </div>
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#C8A661]" />
                <span>30-Day Returns</span>
              </div>
            </div>
          </div>
        </section>

        {/* Monthly Subscription */}
        <section className="py-16 bg-muted/30">
          <div className="max-w-4xl mx-auto px-6">
            <Card className="overflow-hidden border-[#C8A661]">
              <div className="h-1 bg-[#C8A661]" />
              <CardContent className="p-8">
                <div className="grid md:grid-cols-2 gap-8 items-center">
                  <div>
                    <Badge className="bg-[#C8A661] text-[#0A1628] mb-4">
                      <Sparkles className="w-3 h-3 mr-1" />
                      Subscribe & Save
                    </Badge>
                    <h2 className="text-2xl font-bold text-foreground mb-3">
                      {SUBSCRIPTIONS[0].name}
                    </h2>
                    <p className="text-muted-foreground mb-4">
                      {SUBSCRIPTIONS[0].description}
                    </p>
                    <ul className="space-y-2 mb-6">
                      {SUBSCRIPTIONS[0].features.map((f, i) => (
                        <li key={i} className="flex items-center gap-2 text-sm">
                          <CheckCircle className="w-4 h-4 text-[#C8A661]" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="text-center">
                    <div className="text-4xl font-bold text-[#C8A661] mb-2">
                      ${SUBSCRIPTIONS[0].price}
                      <span className="text-lg text-muted-foreground">/month</span>
                    </div>
                    <Button size="lg" className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] w-full md:w-auto" data-testid="button-subscribe-monthly">
                      Subscribe Now
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Supplies */}
        <section className="py-16">
          <div className="max-w-6xl mx-auto px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground mb-3">Commercial Supplies</h2>
              <p className="text-muted-foreground">Professional-grade chemicals and maintenance products</p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {SUPPLIES.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>

        {/* Merchandise */}
        <section className="py-16 bg-muted/30">
          <div className="max-w-6xl mx-auto px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground mb-3">WashBizHub Merchandise</h2>
              <p className="text-muted-foreground">Show your industry pride</p>
            </div>
            <div className="grid md:grid-cols-2 gap-8 max-w-2xl mx-auto">
              {MERCHANDISE.map((product) => {
                const isOutOfStock = product.quantity === 0;
                return (
                  <Card key={product.id} className={`overflow-hidden hover-elevate ${isOutOfStock ? 'opacity-75' : ''}`} data-testid={`card-merch-${product.id}`}>
                    <div className="h-40 bg-muted/50 flex items-center justify-center relative">
                      <Package className="w-12 h-12 text-muted-foreground/30" />
                      {isOutOfStock && (
                        <div className="absolute inset-0 bg-background/60 flex items-center justify-center">
                          <Badge variant="destructive" className="text-sm">Out of Stock</Badge>
                        </div>
                      )}
                    </div>
                    <CardContent className="p-6 text-center">
                      <h3 className="font-semibold text-foreground mb-2">{product.name}</h3>
                      <p className="text-sm text-muted-foreground mb-3">{product.description}</p>
                      <div className="flex items-center justify-center gap-2 mb-3">
                        <span className="text-xl font-bold text-[#C8A661]">${product.price}</span>
                        <StockBadge quantity={product.quantity} />
                      </div>
                      <Button 
                        size="sm" 
                        disabled={isOutOfStock}
                        data-testid={`button-buy-${product.id}`}
                      >
                        {isOutOfStock ? 'Out of Stock' : 'Buy Now'}
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-16 bg-[#0A1628]">
          <div className="max-w-4xl mx-auto px-6 text-center">
            <h2 className="text-3xl font-bold text-white mb-4">Need Custom Orders?</h2>
            <p className="text-gray-300 mb-8">
              Contact us for bulk pricing, custom branding, or specialized products.
            </p>
            <Link href="/contact">
              <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10">
                Contact Sales <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
