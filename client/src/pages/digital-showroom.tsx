import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  Search, Package, Wrench, Plus, MapPin, 
  DollarSign, Filter, Tag, Calendar,
  CheckCircle, Star, Building2, Users, Briefcase,
  Phone, Mail, Globe, MessageSquare, Heart,
  ArrowRight, TrendingUp, Store, Settings, Award,
  Truck, Shield, Clock, Hammer, FileText
} from "lucide-react";
import type { EquipmentListing, SupplyListing, ProfessionalDirectory, ServiceListing } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";

const US_STATES = [
  { value: "all", label: "All States" },
  { value: "AL", label: "Alabama" }, { value: "AK", label: "Alaska" }, { value: "AZ", label: "Arizona" },
  { value: "AR", label: "Arkansas" }, { value: "CA", label: "California" }, { value: "CO", label: "Colorado" },
  { value: "CT", label: "Connecticut" }, { value: "DE", label: "Delaware" }, { value: "FL", label: "Florida" },
  { value: "GA", label: "Georgia" }, { value: "HI", label: "Hawaii" }, { value: "ID", label: "Idaho" },
  { value: "IL", label: "Illinois" }, { value: "IN", label: "Indiana" }, { value: "IA", label: "Iowa" },
  { value: "KS", label: "Kansas" }, { value: "KY", label: "Kentucky" }, { value: "LA", label: "Louisiana" },
  { value: "ME", label: "Maine" }, { value: "MD", label: "Maryland" }, { value: "MA", label: "Massachusetts" },
  { value: "MI", label: "Michigan" }, { value: "MN", label: "Minnesota" }, { value: "MS", label: "Mississippi" },
  { value: "MO", label: "Missouri" }, { value: "MT", label: "Montana" }, { value: "NE", label: "Nebraska" },
  { value: "NV", label: "Nevada" }, { value: "NH", label: "New Hampshire" }, { value: "NJ", label: "New Jersey" },
  { value: "NM", label: "New Mexico" }, { value: "NY", label: "New York" }, { value: "NC", label: "North Carolina" },
  { value: "ND", label: "North Dakota" }, { value: "OH", label: "Ohio" }, { value: "OK", label: "Oklahoma" },
  { value: "OR", label: "Oregon" }, { value: "PA", label: "Pennsylvania" }, { value: "RI", label: "Rhode Island" },
  { value: "SC", label: "South Carolina" }, { value: "SD", label: "South Dakota" }, { value: "TN", label: "Tennessee" },
  { value: "TX", label: "Texas" }, { value: "UT", label: "Utah" }, { value: "VT", label: "Vermont" },
  { value: "VA", label: "Virginia" }, { value: "WA", label: "Washington" }, { value: "WV", label: "West Virginia" },
  { value: "WI", label: "Wisconsin" }, { value: "WY", label: "Wyoming" }
];

const EQUIPMENT_CATEGORIES = [
  { value: "all", label: "All Equipment" },
  { value: "washer", label: "Commercial Washers" },
  { value: "dryer", label: "Commercial Dryers" },
  { value: "changer", label: "Changers" },
  { value: "folding_table", label: "Folding Tables" },
  { value: "cart", label: "Carts & Baskets" },
  { value: "vending", label: "Vending" },
  { value: "parts", label: "Parts" },
  { value: "other", label: "Other" },
];

const CONDITIONS = [
  { value: "all", label: "Any Condition" },
  { value: "new", label: "New" },
  { value: "like_new", label: "Like New" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
  { value: "parts", label: "For Parts" },
];

const PROFESSIONAL_CATEGORIES = [
  { value: "all", label: "All Professionals" },
  { value: "broker", label: "Business Brokers" },
  { value: "service_tech", label: "Service Technicians" },
  { value: "consultant", label: "Consultants" },
  { value: "distributor", label: "Distributors" },
  { value: "accountant", label: "Accountants" },
  { value: "attorney", label: "Attorneys" },
];

const SERVICE_CATEGORIES = [
  { value: "all", label: "All Services" },
  { value: "installation", label: "Installation" },
  { value: "maintenance", label: "Maintenance" },
  { value: "repair", label: "Repair" },
  { value: "consulting", label: "Consulting" },
  { value: "appraisal", label: "Appraisal" },
  { value: "training", label: "Training" },
];

const conditionColors: Record<string, { bg: string; text: string }> = {
  new: { bg: "bg-emerald-500/10", text: "text-emerald-600" },
  like_new: { bg: "bg-green-500/10", text: "text-green-600" },
  good: { bg: "bg-amber-500/10", text: "text-amber-600" },
  fair: { bg: "bg-orange-500/10", text: "text-orange-600" },
  parts: { bg: "bg-gray-500/10", text: "text-gray-600" },
};

function EquipmentCard({ listing, onContact, onSave, isSaved = false }: { listing: EquipmentListing; onContact?: (listing: EquipmentListing) => void; onSave?: (listing: EquipmentListing) => void; isSaved?: boolean }) {
  const condition = conditionColors[listing.condition] || conditionColors.good;
  
  const handleContact = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onContact?.(listing);
  };

  const handleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onSave?.(listing);
  };
  
  return (
    <Link href={`/equipment/${listing.id}`}>
      <Card 
        className="group h-full border-border/50 hover:border-accent/30 transition-all duration-300 hover-elevate overflow-hidden cursor-pointer"
        data-testid={`card-equipment-${listing.id}`}
      >
        <div className="relative h-48 bg-gradient-to-br from-muted/50 to-muted overflow-hidden">
          {listing.images && listing.images.length > 0 ? (
            <img 
              src={listing.images[0].startsWith('/objects') ? `/api${listing.images[0]}` : listing.images[0]} 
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
              {listing.condition?.replace("_", " ") || "Good"}
            </Badge>
            {listing.quantity && listing.quantity > 1 && (
              <Badge variant="secondary" className="text-xs">
                Qty: {listing.quantity}
              </Badge>
            )}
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
            <p className="text-xs text-muted-foreground font-medium mb-1 capitalize">
              {listing.category?.replace("_", " ") || "Equipment"}
            </p>
            <h3 className="font-semibold text-foreground line-clamp-2 leading-tight group-hover:text-accent transition-colors">
              {listing.title}
            </h3>
          </div>
          
          {listing.city && listing.state && (
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin className="w-3 h-3" />
              <span>{listing.city}, {listing.state}</span>
            </div>
          )}
          
          <div className="flex items-center justify-between pt-2 border-t border-border/50">
            <Button 
              size="sm" 
              variant="ghost" 
              className="text-xs gap-1 p-0 h-auto"
              onClick={handleContact}
              data-testid={`button-contact-${listing.id}`}
            >
              <MessageSquare className="w-3 h-3" />
              Contact
            </Button>
            <Button 
              size="sm" 
              variant="ghost" 
              className={`text-xs gap-1 p-0 h-auto ${isSaved ? 'text-red-500' : ''}`}
              onClick={handleSave}
              data-testid={`button-save-${listing.id}`}
            >
              <Heart className={`w-3 h-3 ${isSaved ? 'fill-red-500' : ''}`} />
              {isSaved ? 'Saved' : 'Save'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function SupplyCard({ listing }: { listing: SupplyListing }) {
  return (
    <Card 
      className="group h-full border-border/50 hover:border-accent/30 transition-all duration-300 hover-elevate"
      data-testid={`card-supply-${listing.id}`}
    >
      <div className="relative h-40 bg-gradient-to-br from-muted/50 to-muted overflow-hidden">
        {listing.images && listing.images.length > 0 ? (
          <img 
            src={listing.images[0]} 
            alt={listing.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Wrench className="w-12 h-12 text-muted-foreground/30" />
          </div>
        )}
        
        {listing.price && (
          <Badge className="absolute bottom-2 right-2 bg-accent text-accent-foreground border-0">
            ${Number(listing.price).toLocaleString()}
          </Badge>
        )}
      </div>
      
      <CardContent className="p-4 space-y-2">
        <p className="text-xs text-muted-foreground font-medium capitalize">
          {listing.category?.replace("_", " ") || "Supply"}
        </p>
        <h3 className="font-semibold text-foreground line-clamp-2 leading-tight">
          {listing.title}
        </h3>
        {listing.brand && (
          <p className="text-xs text-muted-foreground">{listing.brand}</p>
        )}
        <div className="flex items-center gap-2 pt-2">
          <Button size="sm" variant="outline" className="flex-1 text-xs">
            <MessageSquare className="w-3 h-3 mr-1" />
            Inquire
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function ProfessionalCard({ professional }: { professional: ProfessionalDirectory }) {
  return (
    <Card 
      className="group h-full border-border/50 hover:border-accent/30 transition-all duration-300 hover-elevate"
      data-testid={`card-professional-${professional.id}`}
    >
      <CardContent className="p-5 space-y-4">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-accent/20 to-accent/5 flex items-center justify-center flex-shrink-0">
            {professional.profileImage ? (
              <img 
                src={professional.profileImage} 
                alt={professional.name}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <Users className="w-8 h-8 text-accent" />
            )}
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-foreground truncate">
                {professional.name}
              </h3>
              {professional.verified && (
                <CheckCircle className="w-4 h-4 text-accent flex-shrink-0" />
              )}
            </div>
            {professional.companyName && (
              <p className="text-sm text-muted-foreground truncate">{professional.companyName}</p>
            )}
            <Badge variant="secondary" className="mt-2 text-xs capitalize">
              {professional.category?.replace("_", " ")}
            </Badge>
          </div>
        </div>
        
        {professional.specialties && professional.specialties.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {professional.specialties.slice(0, 3).map((specialty, i) => (
              <Badge key={i} variant="outline" className="text-xs">
                {specialty}
              </Badge>
            ))}
            {professional.specialties.length > 3 && (
              <Badge variant="outline" className="text-xs">
                +{professional.specialties.length - 3} more
              </Badge>
            )}
          </div>
        )}
        
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            <span>{professional.city}, {professional.primaryState}</span>
          </div>
          {professional.yearsExperience && (
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>{professional.yearsExperience}+ yrs</span>
            </div>
          )}
        </div>
        
        {professional.rating && Number(professional.rating) > 0 && (
          <div className="flex items-center gap-2">
            <div className="flex items-center">
              {[...Array(5)].map((_, i) => (
                <Star 
                  key={i} 
                  className={`w-3 h-3 ${i < Math.round(Number(professional.rating)) ? 'text-amber-400 fill-amber-400' : 'text-muted-foreground/30'}`} 
                />
              ))}
            </div>
            <span className="text-xs text-muted-foreground">
              ({professional.reviewCount} reviews)
            </span>
          </div>
        )}
        
        <div className="flex items-center gap-2 pt-2 border-t border-border/50">
          <Button size="sm" variant="default" className="flex-1 text-xs gap-1">
            <MessageSquare className="w-3 h-3" />
            Contact
          </Button>
          {professional.website && (
            <Button size="sm" variant="outline" className="text-xs gap-1" asChild>
              <a href={professional.website} target="_blank" rel="noopener noreferrer">
                <Globe className="w-3 h-3" />
              </a>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function ServiceCard({ service }: { service: ServiceListing }) {
  return (
    <Card 
      className="group h-full border-border/50 hover:border-accent/30 transition-all duration-300 hover-elevate"
      data-testid={`card-service-${service.id}`}
    >
      <div className="relative h-32 bg-gradient-to-br from-accent/10 to-accent/5 overflow-hidden">
        {service.images && service.images.length > 0 ? (
          <img 
            src={service.images[0]} 
            alt={service.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Settings className="w-12 h-12 text-accent/40" />
          </div>
        )}
        
        <Badge className="absolute top-2 left-2 capitalize">
          {service.category?.replace("_", " ")}
        </Badge>
      </div>
      
      <CardContent className="p-4 space-y-3">
        <h3 className="font-semibold text-foreground line-clamp-2">
          {service.title}
        </h3>
        
        <p className="text-sm text-muted-foreground line-clamp-2">
          {service.description}
        </p>
        
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-1 text-accent font-medium">
            <DollarSign className="w-4 h-4" />
            {service.priceType === "quote" ? "Get Quote" : 
             service.priceFrom ? `From $${Number(service.priceFrom).toLocaleString()}` : "Contact for pricing"}
          </div>
          {service.remoteAvailable && (
            <Badge variant="outline" className="text-xs">Remote</Badge>
          )}
        </div>
        
        <Button size="sm" variant="default" className="w-full text-xs gap-1">
          <MessageSquare className="w-3 h-3" />
          Request Service
        </Button>
      </CardContent>
    </Card>
  );
}

function ListingsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {[...Array(count)].map((_, i) => (
        <Card key={i} className="h-[320px]">
          <Skeleton className="h-48 w-full" />
          <CardContent className="p-4 space-y-3">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function DigitalShowroom() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("equipment");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEquipmentCategory, setSelectedEquipmentCategory] = useState("all");
  const [selectedPartsCategory, setSelectedPartsCategory] = useState("all");
  const [selectedCondition, setSelectedCondition] = useState("all");
  const [selectedState, setSelectedState] = useState("all");
  const [selectedProfCategory, setSelectedProfCategory] = useState("all");
  const [selectedServiceCategory, setSelectedServiceCategory] = useState("all");
  const [savedItems, setSavedItems] = useState<Set<string>>(new Set());

  const handleContactSeller = (listing: EquipmentListing) => {
    setLocation(`/messages?listing=${listing.id}&type=equipment&title=${encodeURIComponent(listing.title)}`);
  };

  const handleSaveItem = (listing: EquipmentListing) => {
    setSavedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(listing.id)) {
        newSet.delete(listing.id);
      } else {
        newSet.add(listing.id);
      }
      return newSet;
    });
  };

  const { data: equipmentListings, isLoading: loadingEquipment } = useQuery<EquipmentListing[]>({
    queryKey: ['/api/equipment-listings'],
  });

  const { data: supplyListings, isLoading: loadingSupplies } = useQuery<SupplyListing[]>({
    queryKey: ['/api/supply-listings'],
  });

  const { data: professionals, isLoading: loadingProfessionals } = useQuery<ProfessionalDirectory[]>({
    queryKey: ['/api/professional-directory'],
  });

  const { data: services, isLoading: loadingServices } = useQuery<ServiceListing[]>({
    queryKey: ['/api/service-listings'],
  });

  const filteredEquipment = equipmentListings?.filter(item => {
    if (searchQuery && !item.title.toLowerCase().includes(searchQuery.toLowerCase()) && 
        !item.description?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (selectedEquipmentCategory !== "all" && item.category !== selectedEquipmentCategory) return false;
    if (selectedCondition !== "all" && item.condition !== selectedCondition) return false;
    if (selectedState !== "all" && item.state !== selectedState) return false;
    return item.status === "active";
  }) || [];

  const filteredSupplies = supplyListings?.filter(item => {
    if (searchQuery && !item.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (selectedPartsCategory !== "all" && item.category !== selectedPartsCategory) return false;
    return item.status === "active";
  }) || [];

  const filteredProfessionals = professionals?.filter(item => {
    if (searchQuery && !item.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !item.companyName?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (selectedProfCategory !== "all" && item.category !== selectedProfCategory) return false;
    if (selectedState !== "all" && item.primaryState !== selectedState) return false;
    return item.status === "active";
  }) || [];

  const filteredServices = services?.filter(item => {
    if (searchQuery && !item.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (selectedServiceCategory !== "all" && item.category !== selectedServiceCategory) return false;
    return item.status === "active";
  }) || [];

  const stats = {
    equipment: filteredEquipment.length,
    parts: filteredSupplies.length,
    services: filteredServices.length,
    professionals: filteredProfessionals.length,
  };

  return (
    <>
      <SEO 
        title="Digital Showroom | WashBizHub Marketplace"
        description="Shop equipment, parts, and services for your laundromat. Connect with verified brokers, technicians, and industry professionals."
      />
      
      <div className="min-h-screen bg-background">
        <div className="bg-gradient-to-br from-accent/10 via-background to-background border-b border-border">
          <div className="max-w-7xl mx-auto px-4 py-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
              <div>
                <h1 className="text-3xl font-bold text-foreground mb-2">
                  Digital Showroom
                </h1>
                <p className="text-muted-foreground">
                  Your one-stop marketplace for laundromat equipment, services, and industry professionals
                </p>
              </div>
              
              <div className="flex items-center gap-2">
                <Button 
                  variant="default"
                  className="gap-2"
                  onClick={() => setLocation('/list-equipment')}
                  data-testid="button-list-item"
                >
                  <Plus className="w-4 h-4" />
                  List Item
                </Button>
                <Button 
                  variant="outline"
                  className="gap-2"
                  onClick={() => setLocation('/join-directory')}
                  data-testid="button-join-directory"
                >
                  <Users className="w-4 h-4" />
                  Join Directory
                </Button>
              </div>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="bg-background/50 backdrop-blur-sm border-border/50">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-accent/10">
                    <Package className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{stats.equipment}</p>
                    <p className="text-xs text-muted-foreground">Equipment</p>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-background/50 backdrop-blur-sm border-border/50">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-accent/10">
                    <Wrench className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{stats.parts}</p>
                    <p className="text-xs text-muted-foreground">Parts</p>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-background/50 backdrop-blur-sm border-border/50">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-accent/10">
                    <Settings className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{stats.services}</p>
                    <p className="text-xs text-muted-foreground">Services</p>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-background/50 backdrop-blur-sm border-border/50">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-accent/10">
                    <Users className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{stats.professionals}</p>
                    <p className="text-xs text-muted-foreground">Professionals</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
        
        <div className="max-w-7xl mx-auto px-4 py-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <TabsList className="grid grid-cols-4 w-full lg:w-auto lg:flex gap-1">
                <TabsTrigger value="equipment" className="gap-2" data-testid="tab-equipment">
                  <Package className="w-4 h-4" />
                  <span className="hidden sm:inline">Equipment</span>
                </TabsTrigger>
                <TabsTrigger value="parts" className="gap-2" data-testid="tab-parts">
                  <Wrench className="w-4 h-4" />
                  <span className="hidden sm:inline">Parts</span>
                </TabsTrigger>
                <TabsTrigger value="services" className="gap-2" data-testid="tab-services">
                  <Settings className="w-4 h-4" />
                  <span className="hidden sm:inline">Services</span>
                </TabsTrigger>
                <TabsTrigger value="directory" className="gap-2" data-testid="tab-directory">
                  <Users className="w-4 h-4" />
                  <span className="hidden sm:inline">Directory</span>
                </TabsTrigger>
              </TabsList>
              
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search listings..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search"
                />
              </div>
            </div>
            
            <TabsContent value="equipment" className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <Select value={selectedEquipmentCategory} onValueChange={setSelectedEquipmentCategory}>
                  <SelectTrigger className="w-[180px]" data-testid="select-category">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {EQUIPMENT_CATEGORIES.map(cat => (
                      <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Select value={selectedCondition} onValueChange={setSelectedCondition}>
                  <SelectTrigger className="w-[160px]" data-testid="select-condition">
                    <SelectValue placeholder="Condition" />
                  </SelectTrigger>
                  <SelectContent>
                    {CONDITIONS.map(cond => (
                      <SelectItem key={cond.value} value={cond.value}>{cond.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Select value={selectedState} onValueChange={setSelectedState}>
                  <SelectTrigger className="w-[160px]" data-testid="select-state">
                    <SelectValue placeholder="State" />
                  </SelectTrigger>
                  <SelectContent>
                    {US_STATES.map(state => (
                      <SelectItem key={state.value} value={state.value}>{state.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {loadingEquipment ? (
                <ListingsSkeleton />
              ) : filteredEquipment.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredEquipment.map(listing => (
                    <EquipmentCard 
                      key={listing.id} 
                      listing={listing} 
                      onContact={handleContactSeller}
                      onSave={handleSaveItem}
                      isSaved={savedItems.has(listing.id)}
                    />
                  ))}
                </div>
              ) : (
                <Card className="p-12 text-center">
                  <Package className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">No Equipment Listed</h3>
                  <p className="text-muted-foreground mb-4">
                    Be the first to list equipment in the marketplace
                  </p>
                  <Button onClick={() => setLocation('/list-equipment')} data-testid="button-list-first-equipment">
                    <Plus className="w-4 h-4 mr-2" />
                    List Equipment
                  </Button>
                </Card>
              )}
            </TabsContent>
            
            <TabsContent value="parts" className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <Select value={selectedPartsCategory} onValueChange={setSelectedPartsCategory}>
                  <SelectTrigger className="w-[180px]" data-testid="select-parts-category">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Parts</SelectItem>
                    <SelectItem value="bearings">Bearings</SelectItem>
                    <SelectItem value="motors">Motors</SelectItem>
                    <SelectItem value="controls">Controls</SelectItem>
                    <SelectItem value="valves">Valves</SelectItem>
                    <SelectItem value="belts">Belts</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {loadingSupplies ? (
                <ListingsSkeleton />
              ) : filteredSupplies.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {filteredSupplies.map(listing => (
                    <SupplyCard key={listing.id} listing={listing} />
                  ))}
                </div>
              ) : (
                <Card className="p-12 text-center">
                  <Wrench className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">No Parts Listed</h3>
                  <p className="text-muted-foreground mb-4">
                    List parts and supplies for other operators
                  </p>
                  <Button onClick={() => setLocation('/list-equipment?type=parts')} data-testid="button-list-parts">
                    <Plus className="w-4 h-4 mr-2" />
                    List Parts
                  </Button>
                </Card>
              )}
            </TabsContent>
            
            <TabsContent value="services" className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <Select value={selectedServiceCategory} onValueChange={setSelectedServiceCategory}>
                  <SelectTrigger className="w-[180px]" data-testid="select-service-category">
                    <SelectValue placeholder="Service Type" />
                  </SelectTrigger>
                  <SelectContent>
                    {SERVICE_CATEGORIES.map(cat => (
                      <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Select value={selectedState} onValueChange={setSelectedState}>
                  <SelectTrigger className="w-[160px]" data-testid="select-service-state">
                    <SelectValue placeholder="State" />
                  </SelectTrigger>
                  <SelectContent>
                    {US_STATES.map(state => (
                      <SelectItem key={state.value} value={state.value}>{state.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {loadingServices ? (
                <ListingsSkeleton />
              ) : filteredServices.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredServices.map(service => (
                    <ServiceCard key={service.id} service={service} />
                  ))}
                </div>
              ) : (
                <Card className="p-12 text-center">
                  <Settings className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">No Services Listed</h3>
                  <p className="text-muted-foreground mb-4">
                    Offer your services to the laundromat community
                  </p>
                  <Button onClick={() => setLocation('/list-service')} data-testid="button-list-service">
                    <Plus className="w-4 h-4 mr-2" />
                    List Service
                  </Button>
                </Card>
              )}
            </TabsContent>
            
            <TabsContent value="directory" className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <Select value={selectedProfCategory} onValueChange={setSelectedProfCategory}>
                  <SelectTrigger className="w-[180px]" data-testid="select-prof-category">
                    <SelectValue placeholder="Professional Type" />
                  </SelectTrigger>
                  <SelectContent>
                    {PROFESSIONAL_CATEGORIES.map(cat => (
                      <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Select value={selectedState} onValueChange={setSelectedState}>
                  <SelectTrigger className="w-[160px]" data-testid="select-prof-state">
                    <SelectValue placeholder="State" />
                  </SelectTrigger>
                  <SelectContent>
                    {US_STATES.map(state => (
                      <SelectItem key={state.value} value={state.value}>{state.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {loadingProfessionals ? (
                <ListingsSkeleton />
              ) : filteredProfessionals.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredProfessionals.map(professional => (
                    <ProfessionalCard key={professional.id} professional={professional} />
                  ))}
                </div>
              ) : (
                <Card className="p-12 text-center">
                  <Users className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">No Professionals Listed</h3>
                  <p className="text-muted-foreground mb-4">
                    Join the directory to connect with laundromat owners
                  </p>
                  <Button onClick={() => setLocation('/join-directory')} data-testid="button-join-directory-empty">
                    <Plus className="w-4 h-4 mr-2" />
                    Join Directory
                  </Button>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </>
  );
}
