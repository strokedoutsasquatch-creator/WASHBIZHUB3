import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { SEO } from "@/components/SEO";
import { 
  Search, Package, Truck, Wrench, Plus, MapPin, 
  DollarSign, Filter, ArrowRight, Tag, Calendar,
  CheckCircle, Star, Building2
} from "lucide-react";
import industrialMachines from "@assets/dexter_laundromat_corner_shot_1765330859864.jpg";
import type { EquipmentListing } from "@shared/schema";

const EQUIPMENT_CATEGORIES = [
  { value: "all", label: "All Equipment", icon: Package },
  { value: "washers", label: "Commercial Washers", icon: Package },
  { value: "dryers", label: "Commercial Dryers", icon: Package },
  { value: "stacked", label: "Stacked Units", icon: Package },
  { value: "coin-op", label: "Coin Mechanisms", icon: Tag },
  { value: "card-systems", label: "Card Systems", icon: Tag },
  { value: "parts", label: "Parts & Components", icon: Wrench },
  { value: "water-heaters", label: "Water Heaters", icon: Package },
  { value: "carts-baskets", label: "Carts & Baskets", icon: Truck },
  { value: "folding-tables", label: "Folding Tables", icon: Package },
  { value: "vending", label: "Vending Machines", icon: Package },
  { value: "signage", label: "Signage", icon: Tag },
  { value: "other", label: "Other Equipment", icon: Package },
];

const CONDITIONS = [
  { value: "all", label: "Any Condition" },
  { value: "new", label: "New" },
  { value: "like-new", label: "Like New" },
  { value: "excellent", label: "Excellent" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
  { value: "for-parts", label: "For Parts" },
];

const conditionColors: Record<string, { bg: string; text: string }> = {
  new: { bg: "bg-emerald-500/10", text: "text-emerald-600" },
  "like-new": { bg: "bg-green-500/10", text: "text-green-600" },
  excellent: { bg: "bg-blue-500/10", text: "text-blue-600" },
  good: { bg: "bg-amber-500/10", text: "text-amber-600" },
  fair: { bg: "bg-orange-500/10", text: "text-orange-600" },
  "for-parts": { bg: "bg-gray-500/10", text: "text-gray-600" },
};

const categoryLabels: Record<string, string> = {
  washers: "Commercial Washer",
  dryers: "Commercial Dryer",
  stacked: "Stacked Unit",
  "coin-op": "Coin Mechanism",
  "card-systems": "Card System",
  parts: "Parts & Components",
  "water-heaters": "Water Heater",
  "carts-baskets": "Cart/Basket",
  "folding-tables": "Folding Table",
  vending: "Vending Machine",
  signage: "Signage",
  other: "Equipment",
};

function EquipmentCard({ listing }: { listing: EquipmentListing }) {
  const condition = conditionColors[listing.condition] || conditionColors.good;
  
  return (
    <Link href={`/equipment/${listing.id}`}>
      <Card 
        className="group h-full border-border/50 hover:border-accent/30 transition-all duration-300 hover-elevate overflow-hidden cursor-pointer"
        data-testid={`card-equipment-${listing.id}`}
      >
        <div className="relative h-48 bg-gradient-to-br from-muted/50 to-muted overflow-hidden">
          {listing.images && listing.images.length > 0 ? (
            <img 
              src={listing.images[0]} 
              alt={listing.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Package className="w-16 h-16 text-muted-foreground/30" />
            </div>
          )}
          
          <div className="absolute top-3 left-3 flex gap-2">
            <Badge className={`${condition.bg} ${condition.text} border-0 text-xs font-medium`}>
              {listing.condition?.replace("-", " ") || "Good"}
            </Badge>
          </div>
          
          {listing.brand && (
            <Badge variant="secondary" className="absolute top-3 right-3 text-xs font-medium bg-background/80 backdrop-blur-sm">
              {listing.brand}
            </Badge>
          )}
          
          {listing.price && (
            <div className="absolute bottom-3 right-3">
              <Badge className="bg-accent text-accent-foreground border-0 text-base font-bold px-3 py-1">
                ${Number(listing.price).toLocaleString()}
              </Badge>
            </div>
          )}
        </div>
        
        <CardContent className="p-4 space-y-3">
          <div>
            <p className="text-xs text-muted-foreground font-medium mb-1">
              {categoryLabels[listing.category] || "Equipment"}
            </p>
            <h3 className="font-semibold text-foreground line-clamp-2 leading-tight group-hover:text-accent transition-colors">
              {listing.title}
            </h3>
          </div>
          
          {listing.model && (
            <p className="text-sm text-muted-foreground line-clamp-1">
              Model: {listing.model}
            </p>
          )}
          
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
            <span>{listing.city}, {listing.state}</span>
          </div>
          
          <Button size="sm" className="w-full mt-2" data-testid={`button-view-${listing.id}`}>
            View Details
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </CardContent>
      </Card>
    </Link>
  );
}

export default function EquipmentMarketplace() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedCondition, setSelectedCondition] = useState("all");
  const [selectedBrand, setSelectedBrand] = useState("all");

  const { data: listings = [], isLoading } = useQuery<EquipmentListing[]>({
    queryKey: ['/api/equipment-listings'],
  });

  const brands = [...new Set(listings.map(l => l.brand).filter(Boolean))].sort();

  const filteredListings = listings.filter(listing => {
    if (listing.status !== 'active') return false;
    
    const matchesSearch = searchQuery === "" || 
      listing.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      listing.brand?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      listing.model?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      listing.description?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = selectedCategory === "all" || listing.category === selectedCategory;
    const matchesCondition = selectedCondition === "all" || listing.condition === selectedCondition;
    const matchesBrand = selectedBrand === "all" || listing.brand === selectedBrand;
    
    return matchesSearch && matchesCategory && matchesCondition && matchesBrand;
  });

  const activeListingsCount = listings.filter(l => l.status === 'active').length;

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "name": "Used Laundromat Equipment Marketplace",
      "description": "Buy and sell commercial laundry equipment. Find washers, dryers, coin changers, and more from verified sellers.",
      "url": "https://washbizhub.com/equipment-marketplace",
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "name": "Equipment Listings",
      "numberOfItems": filteredListings.length,
      "itemListElement": filteredListings.slice(0, 10).map((listing, index) => ({
        "@type": "ListItem",
        "position": index + 1,
        "item": {
          "@type": "Product",
          "name": listing.title,
          "description": listing.description?.substring(0, 150),
          "brand": listing.brand,
          "offers": {
            "@type": "Offer",
            "price": listing.price,
            "priceCurrency": "USD",
            "availability": "https://schema.org/InStock"
          }
        }
      }))
    }
  ];

  return (
    <>
      <SEO
        title="Used Laundromat Equipment For Sale | Washers, Dryers, Parts"
        description="Buy and sell commercial laundry equipment. Find Speed Queen, Dexter, Maytag washers and dryers from verified sellers. Free listings for equipment owners."
        canonicalUrl="/equipment-marketplace"
        ogType="website"
        keywords={[
          "used laundromat equipment",
          "commercial washers for sale",
          "used commercial dryers",
          "laundromat equipment marketplace",
          "Speed Queen for sale",
          "Dexter equipment",
          "coin laundry equipment"
        ]}
        structuredData={structuredData}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Equipment Marketplace", url: "/equipment-marketplace" }
        ]}
      />

      <div className="min-h-screen bg-background">
        {/* Hero Section */}
        <section className="relative h-[280px] md:h-[340px] w-full overflow-hidden">
          <img 
            src={industrialMachines} 
            alt="Commercial laundromat equipment marketplace" 
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A1628]/90 via-[#0A1628]/75 to-[#0A1628]/50" />
          <div className="relative h-full max-w-7xl mx-auto px-6 flex flex-col justify-center">
            <Badge className="w-fit mb-4 bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]" data-testid="badge-marketplace">
              <Building2 className="w-3 h-3 mr-1.5" />
              Equipment Marketplace
            </Badge>
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-3" data-testid="hero-headline">
              Buy & Sell Laundromat Equipment
            </h1>
            <p className="text-lg md:text-xl text-gray-200 max-w-xl mb-6" data-testid="hero-subheadline">
              Quality used equipment from verified sellers nationwide
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/list-equipment">
                <Button size="lg" className="bg-[#C8A661] hover:bg-[#B89651] text-[#0A1628]" data-testid="button-list-equipment">
                  <Plus className="w-5 h-5 mr-2" />
                  List Equipment Free
                </Button>
              </Link>
              <Link href="/equipment-funding">
                <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10" data-testid="button-get-financing">
                  <DollarSign className="w-5 h-5 mr-2" />
                  Get Financing
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
          {/* Stats Bar */}
          <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-accent" />
              <span><strong className="text-foreground">{activeListingsCount}</strong> Active Listings</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-500" />
              <span>Free to List</span>
            </div>
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-500" />
              <span>Verified Sellers</span>
            </div>
          </div>

          {/* Filters */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name, brand, or model..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                    data-testid="input-equipment-search"
                  />
                </div>
                
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-full md:w-[200px]" data-testid="select-category">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {EQUIPMENT_CATEGORIES.map(cat => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Select value={selectedCondition} onValueChange={setSelectedCondition}>
                  <SelectTrigger className="w-full md:w-[160px]" data-testid="select-condition">
                    <SelectValue placeholder="Condition" />
                  </SelectTrigger>
                  <SelectContent>
                    {CONDITIONS.map(cond => (
                      <SelectItem key={cond.value} value={cond.value}>
                        {cond.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                {brands.length > 0 && (
                  <Select value={selectedBrand} onValueChange={setSelectedBrand}>
                    <SelectTrigger className="w-full md:w-[160px]" data-testid="select-brand">
                      <SelectValue placeholder="Brand" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Brands</SelectItem>
                      {brands.map(brand => (
                        <SelectItem key={brand} value={brand!}>
                          {brand}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              {/* Category Quick Filters */}
              <div className="flex gap-2 flex-wrap">
                {EQUIPMENT_CATEGORIES.slice(0, 7).map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <Badge
                      key={cat.value}
                      variant={selectedCategory === cat.value ? "default" : "outline"}
                      className="cursor-pointer hover-elevate active-elevate-2 gap-1.5 px-3 py-1.5"
                      onClick={() => setSelectedCategory(cat.value)}
                      data-testid={`filter-${cat.value}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {cat.label}
                    </Badge>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Results Count */}
          {!isLoading && (
            <p className="text-sm text-muted-foreground">
              Showing {filteredListings.length} {filteredListings.length === 1 ? 'listing' : 'listings'}
              {selectedCategory !== "all" && ` in ${categoryLabels[selectedCategory] || selectedCategory}`}
            </p>
          )}

          {/* Equipment Grid */}
          <section aria-label="Equipment listings">
            {isLoading ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {[...Array(8)].map((_, i) => (
                  <Card key={i}>
                    <Skeleton className="h-48 w-full" />
                    <CardContent className="p-4 space-y-3">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                      <Skeleton className="h-10 w-full" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : filteredListings.length === 0 ? (
              <Card className="p-12 text-center">
                <Package className="w-16 h-16 mx-auto text-muted-foreground/50 mb-4" />
                <h3 className="text-xl font-semibold mb-2">No Equipment Found</h3>
                <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                  {searchQuery || selectedCategory !== "all" || selectedCondition !== "all"
                    ? "Try adjusting your filters or search terms"
                    : "Be the first to list your equipment for sale!"}
                </p>
                <Link href="/list-equipment">
                  <Button data-testid="button-list-first">
                    <Plus className="w-4 h-4 mr-2" />
                    List Your Equipment
                  </Button>
                </Link>
              </Card>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredListings.map((listing) => (
                  <EquipmentCard key={listing.id} listing={listing} />
                ))}
              </div>
            )}
          </section>

          {/* CTA Section */}
          <Card className="bg-gradient-to-r from-accent/10 to-accent/5 border-accent/20">
            <CardContent className="py-8 px-6">
              <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                <div>
                  <h2 className="text-2xl font-bold text-foreground mb-2">
                    Have Equipment to Sell?
                  </h2>
                  <p className="text-muted-foreground max-w-md">
                    List your commercial laundry equipment for free. Reach thousands of laundromat owners and buyers nationwide.
                  </p>
                </div>
                <Link href="/list-equipment">
                  <Button size="lg" className="bg-accent hover:bg-accent/90 text-accent-foreground" data-testid="button-list-cta">
                    <Plus className="w-5 h-5 mr-2" />
                    List Equipment Free
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* SEO Content */}
          <Card>
            <CardHeader>
              <CardTitle>About the Equipment Marketplace</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-sm dark:prose-invert max-w-none">
              <h2 className="text-lg font-semibold mb-3">Buy & Sell Commercial Laundry Equipment</h2>
              <p className="text-muted-foreground mb-4">
                WashBizHub's Equipment Marketplace connects laundromat owners with quality used commercial laundry equipment from verified sellers across the United States. Whether you're looking to upgrade your facility or sell equipment you no longer need, our marketplace makes it simple.
              </p>
              
              <h3 className="text-base font-semibold mb-2 mt-6">Featured Equipment Categories</h3>
              <ul className="text-muted-foreground space-y-1 list-disc list-inside mb-4">
                <li>Commercial Washers (Speed Queen, Dexter, Maytag, Continental Girbau)</li>
                <li>Commercial Dryers (Huebsch, Alliance Laundry, Wascomat)</li>
                <li>Stacked Washer-Dryer Units</li>
                <li>Coin Mechanisms & Card Payment Systems</li>
                <li>Folding Tables, Carts & Accessories</li>
                <li>Water Heaters & Plumbing Equipment</li>
              </ul>

              <h3 className="text-base font-semibold mb-2 mt-6">Why List With WashBizHub?</h3>
              <p className="text-muted-foreground">
                Free listings, targeted audience of laundromat owners and investors, and integration with our equipment financing partners to help buyers complete their purchase.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
