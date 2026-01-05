import { useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { SEO } from "@/components/SEO";
import { 
  Search, MapPin, Globe, Phone, Star, Building2, Plus, CheckCircle2, 
  ExternalLink, Package, Wrench, ShoppingBag, DollarSign, Mail, Users, Loader2
} from "lucide-react";

interface Vendor {
  id: string;
  name: string;
  slug?: string;
  description?: string;
  primaryCategory?: string;
  subcategory?: string;
  city?: string;
  state?: string;
  serviceArea?: string;
  email?: string;
  phone?: string;
  website?: string;
  logoUrl?: string;
  featured?: boolean;
  verified?: boolean;
  viewCount?: number;
  rating?: number;
  reviewCount?: number;
  yearsInBusiness?: number;
  specialties?: string[];
}

const CATEGORIES = [
  {
    id: "equipment",
    name: "Equipment Distributors",
    description: "Washers, dryers, changers & more",
    icon: Package,
    color: "from-emerald-600 to-teal-600",
    bgColor: "bg-emerald-500/10",
    textColor: "text-emerald-600",
    apiValue: "equipment"
  },
  {
    id: "service",
    name: "Service & Repair",
    description: "Repair techs, installation, maintenance",
    icon: Wrench,
    color: "from-blue-600 to-indigo-600",
    bgColor: "bg-blue-500/10",
    textColor: "text-blue-600",
    apiValue: "service"
  },
  {
    id: "supplies",
    name: "Products & Supplies",
    description: "Detergent, vending items, supplies",
    icon: ShoppingBag,
    color: "from-orange-600 to-amber-600",
    bgColor: "bg-orange-500/10",
    textColor: "text-orange-600",
    apiValue: "supplies"
  },
  {
    id: "broker",
    name: "Brokers & Consultants",
    description: "Business brokers, advisors, consultants",
    icon: Users,
    color: "from-purple-600 to-violet-600",
    bgColor: "bg-purple-500/10",
    textColor: "text-purple-600",
    apiValue: "broker"
  },
];

const US_STATES = [
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA", "HI", "ID", "IL", "IN", "IA", 
  "KS", "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ", 
  "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC", "SD", "TN", "TX", "UT", "VT", 
  "VA", "WA", "WV", "WI", "WY"
];

function VendorCard({ vendor }: { vendor: Vendor }) {
  const category = CATEGORIES.find(c => c.apiValue === vendor.primaryCategory);
  const Icon = category?.icon || Building2;
  
  return (
    <Card className="group hover-elevate transition-all duration-200 border-border/50 hover:border-[#C8A661]/30">
      <CardContent className="p-6">
        <div className="flex items-start gap-4">
          <div className={`w-14 h-14 rounded-xl ${category?.bgColor || 'bg-muted'} flex items-center justify-center flex-shrink-0`}>
            {vendor.logoUrl ? (
              <img src={vendor.logoUrl} alt={vendor.name} className="w-10 h-10 rounded object-cover" />
            ) : (
              <Icon className={`w-7 h-7 ${category?.textColor || 'text-muted-foreground'}`} />
            )}
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold text-foreground line-clamp-1">{vendor.name}</h3>
                  {vendor.verified && (
                    <CheckCircle2 className="w-4 h-4 text-blue-500 flex-shrink-0" />
                  )}
                  {vendor.featured && (
                    <Badge className="bg-[#C8A661]/10 text-[#C8A661] border-[#C8A661]/30 text-[10px]">
                      <Star className="w-3 h-3 mr-0.5" />
                      Featured
                    </Badge>
                  )}
                </div>
                {vendor.subcategory && (
                  <p className="text-xs text-muted-foreground mt-0.5">{vendor.subcategory}</p>
                )}
              </div>
              
              {vendor.rating && vendor.reviewCount && vendor.reviewCount > 0 && (
                <div className="flex items-center gap-1 text-sm">
                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  <span className="font-medium">{vendor.rating.toFixed(1)}</span>
                  <span className="text-muted-foreground">({vendor.reviewCount})</span>
                </div>
              )}
            </div>
            
            {vendor.description && (
              <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                {vendor.description}
              </p>
            )}
            
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              {(vendor.city || vendor.state) && (
                <div className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{vendor.city}{vendor.city && vendor.state ? ', ' : ''}{vendor.state}</span>
                </div>
              )}
              {vendor.serviceArea && !vendor.city && (
                <div className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{vendor.serviceArea}</span>
                </div>
              )}
              {vendor.yearsInBusiness && (
                <div className="flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>{vendor.yearsInBusiness}+ years</span>
                </div>
              )}
            </div>
            
            {vendor.specialties && vendor.specialties.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {vendor.specialties.slice(0, 3).map((spec, i) => (
                  <Badge key={i} variant="secondary" className="text-[10px] px-2 py-0.5">
                    {spec}
                  </Badge>
                ))}
                {vendor.specialties.length > 3 && (
                  <Badge variant="secondary" className="text-[10px] px-2 py-0.5">
                    +{vendor.specialties.length - 3} more
                  </Badge>
                )}
              </div>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-border/50">
          {vendor.phone && (
            <a href={`tel:${vendor.phone}`}>
              <Button variant="outline" size="sm" className="text-xs" data-testid={`button-call-${vendor.id}`}>
                <Phone className="w-3.5 h-3.5 mr-1" />
                Call
              </Button>
            </a>
          )}
          {vendor.email && (
            <a href={`mailto:${vendor.email}`}>
              <Button variant="outline" size="sm" className="text-xs" data-testid={`button-email-${vendor.id}`}>
                <Mail className="w-3.5 h-3.5 mr-1" />
                Email
              </Button>
            </a>
          )}
          {vendor.website && (
            <a href={vendor.website} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="sm" className="text-xs" data-testid={`button-website-${vendor.id}`}>
                <Globe className="w-3.5 h-3.5 mr-1" />
                Website
              </Button>
            </a>
          )}
          <Link href={`/vendors/${vendor.slug || vendor.id}`}>
            <Button size="sm" className="ml-auto text-xs bg-[#C8A661] hover:bg-[#B8964F] text-white" data-testid={`button-view-${vendor.id}`}>
              View Details
              <ExternalLink className="w-3.5 h-3.5 ml-1" />
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

function VendorSkeleton() {
  return (
    <Card className="border-border/50">
      <CardContent className="p-6">
        <div className="flex items-start gap-4">
          <Skeleton className="w-14 h-14 rounded-xl" />
          <div className="flex-1">
            <Skeleton className="h-5 w-48 mb-2" />
            <Skeleton className="h-4 w-full mb-1" />
            <Skeleton className="h-4 w-3/4" />
            <div className="flex gap-2 mt-3">
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
          </div>
        </div>
        <div className="flex gap-2 mt-4 pt-4 border-t border-border/50">
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-8 w-24 ml-auto" />
        </div>
      </CardContent>
    </Card>
  );
}

export default function DirectoryPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [selectedState, setSelectedState] = useState<string>("all");

  const { data: vendors = [], isLoading } = useQuery<Vendor[]>({
    queryKey: ['/api/vendors'],
    staleTime: 60000,
  });

  const filteredVendors = vendors.filter(vendor => {
    const matchesCategory = activeCategory === "all" || vendor.primaryCategory === activeCategory;
    const matchesState = selectedState === "all" || vendor.state === selectedState;
    const matchesSearch = !searchQuery.trim() || 
      vendor.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      vendor.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      vendor.specialties?.some(s => s.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesState && matchesSearch;
  });

  const featuredVendors = filteredVendors.filter(v => v.featured);
  const regularVendors = filteredVendors.filter(v => !v.featured);

  return (
    <>
      <SEO
        title="Laundromat Equipment & Service Directory | Find Vendors"
        description="Find verified laundromat equipment distributors, repair technicians, parts suppliers, and business brokers. 200+ trusted vendors nationwide."
        canonicalUrl="/directory"
        ogType="website"
        keywords={[
          "laundromat equipment dealers",
          "commercial washer repair near me",
          "laundry equipment suppliers",
          "laundromat service technician",
          "coin laundry parts supplier",
          "coin laundry equipment"
        ]}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Directory", url: "/directory" }
        ]}
      />

      <div className="min-h-screen bg-background">
        <div className="border-b bg-muted/30">
          <div className="max-w-6xl mx-auto px-4 py-12 sm:py-16">
            <div className="text-center max-w-3xl mx-auto">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#C8A661]/10 border border-[#C8A661]/20 mb-6">
                <Building2 className="w-4 h-4 text-[#C8A661]" />
                <span className="text-sm font-medium text-[#C8A661]">Verified Professionals</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
                Industry <span className="text-[#C8A661]">Directory</span>
              </h1>
              <p className="text-muted-foreground text-lg mb-8">
                Find trusted equipment distributors, service providers, and consultants for your laundromat business.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    placeholder="Search vendors..."
                    className="pl-10 h-11"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    data-testid="input-directory-search"
                  />
                </div>
                <Link href="/vendor-form">
                  <Button variant="outline" className="h-11 border-[#C8A661]/30 text-[#C8A661] hover:bg-[#C8A661]/10" data-testid="link-add-vendor">
                    <Plus className="w-4 h-4 mr-2" />
                    List Your Business
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 -mt-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {CATEGORIES.map((category) => {
              const Icon = category.icon;
              const isActive = activeCategory === category.apiValue;
              return (
                <button
                  key={category.id}
                  onClick={() => setActiveCategory(isActive ? "all" : category.apiValue)}
                  className={`p-4 rounded-xl border text-left transition-all ${
                    isActive 
                      ? "border-[#C8A661] bg-card ring-2 ring-[#C8A661]/20" 
                      : "border-border bg-card hover:border-[#C8A661]/30"
                  }`}
                  data-testid={`category-${category.id}`}
                >
                  <div className={`w-10 h-10 rounded-lg ${category.bgColor} flex items-center justify-center mb-2`}>
                    <Icon className={`w-5 h-5 ${category.textColor}`} />
                  </div>
                  <h3 className="font-semibold text-sm text-foreground">{category.name}</h3>
                  <p className="text-xs text-muted-foreground hidden sm:block mt-0.5">{category.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl font-semibold text-foreground">
                {activeCategory === "all" 
                  ? "All Vendors" 
                  : CATEGORIES.find(c => c.apiValue === activeCategory)?.name}
              </h2>
              <p className="text-sm text-muted-foreground">
                {isLoading ? "Loading..." : `${filteredVendors.length} vendor${filteredVendors.length !== 1 ? 's' : ''} found`}
              </p>
            </div>
            <Select value={selectedState} onValueChange={setSelectedState}>
              <SelectTrigger className="w-[140px]" data-testid="filter-state">
                <SelectValue placeholder="All States" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All States</SelectItem>
                {US_STATES.map(state => (
                  <SelectItem key={state} value={state}>{state}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <div className="grid gap-4">
              {[1, 2, 3, 4].map(i => <VendorSkeleton key={i} />)}
            </div>
          ) : filteredVendors.length === 0 ? (
            <Card className="p-12 text-center">
              <Building2 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No vendors found</h3>
              <p className="text-muted-foreground mb-4">
                {searchQuery || activeCategory !== "all" || selectedState !== "all"
                  ? "Try adjusting your search filters"
                  : "Be the first to list your business in our directory"}
              </p>
              <Link href="/vendor-form">
                <Button className="bg-[#C8A661] hover:bg-[#B8964F] text-white" data-testid="button-list-business">
                  <Plus className="w-4 h-4 mr-2" />
                  List Your Business
                </Button>
              </Link>
            </Card>
          ) : (
            <div className="space-y-8">
              {featuredVendors.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <Star className="w-5 h-5 text-[#C8A661]" />
                    <h3 className="font-semibold text-foreground">Featured Vendors</h3>
                  </div>
                  <div className="grid gap-4">
                    {featuredVendors.map(vendor => (
                      <VendorCard key={vendor.id} vendor={vendor} />
                    ))}
                  </div>
                </div>
              )}
              
              {regularVendors.length > 0 && (
                <div>
                  {featuredVendors.length > 0 && (
                    <h3 className="font-semibold text-foreground mb-4">All Vendors</h3>
                  )}
                  <div className="grid gap-4">
                    {regularVendors.map(vendor => (
                      <VendorCard key={vendor.id} vendor={vendor} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
