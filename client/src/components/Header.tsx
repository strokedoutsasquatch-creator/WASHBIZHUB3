import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { 
  LogIn, LogOut, User, ChevronDown, ChevronRight, Settings as SettingsIcon, 
  Search, Calculator, LayoutDashboard, DollarSign, Building2, 
  Users, Bell, Bookmark, FileText, BookOpen, Wrench, Phone, MessageSquare,
  GraduationCap, MapPin, BarChart3, Info, TrendingUp, Sparkles, Landmark, CreditCard
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useSignOut } from "@/components/SignOutConfirmation";
import { MobileMenu } from "@/components/MobileMenu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import logoUrl from "@assets/WBH_LOGO_TRANSPARENT_1766327248095.png";

function UserDropdown() {
  const { user } = useAuth();
  const { signOut, isSigningOut } = useSignOut();
  
  const userInitials = user?.firstName 
    ? user.firstName.charAt(0).toUpperCase() 
    : user?.email?.charAt(0).toUpperCase() || 'U';
  
  const displayName = user?.firstName 
    ? `${user.firstName}${user.lastName ? ' ' + user.lastName : ''}`
    : user?.email?.split('@')[0] || 'User';
  const displayEmail = user?.email || '';
  const membershipTier = user?.subscriptionTier || 'free';
  const tierBadge = membershipTier === 'free' ? null : membershipTier.charAt(0).toUpperCase() + membershipTier.slice(1);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="ghost" 
          className="relative h-9 gap-2 px-2 rounded-full hover-elevate"
          data-testid="button-user-menu"
        >
          <Avatar className="h-8 w-8 ring-2 ring-[#C8A661]/30">
            <AvatarImage src={user?.profileImageUrl || undefined} alt={displayName} />
            <AvatarFallback className="bg-[#0A1628] text-[#C8A661] text-sm font-medium">
              {userInitials}
            </AvatarFallback>
          </Avatar>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end" sideOffset={8}>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium">{displayName}</p>
            <p className="text-xs text-muted-foreground">{displayEmail}</p>
            {tierBadge && (
              <Badge className="w-fit text-[10px] bg-[#C8A661] text-white">{tierBadge} Member</Badge>
            )}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <Link href="/dashboard">
          <DropdownMenuItem className="cursor-pointer" data-testid="link-dropdown-dashboard">
            <LayoutDashboard className="mr-2 h-4 w-4" />
            Dashboard
          </DropdownMenuItem>
        </Link>
        <Link href="/profile">
          <DropdownMenuItem className="cursor-pointer" data-testid="link-dropdown-profile">
            <User className="mr-2 h-4 w-4" />
            Profile
          </DropdownMenuItem>
        </Link>
        <Link href="/settings">
          <DropdownMenuItem className="cursor-pointer" data-testid="link-dropdown-settings">
            <SettingsIcon className="mr-2 h-4 w-4" />
            Settings
          </DropdownMenuItem>
        </Link>
        <DropdownMenuSeparator />
        <DropdownMenuItem 
          className="cursor-pointer text-destructive focus:text-destructive"
          onClick={signOut}
          disabled={isSigningOut}
          data-testid="button-dropdown-signout"
        >
          <LogOut className="mr-2 h-4 w-4" />
          {isSigningOut ? 'Signing out...' : 'Sign Out'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AuthLoadingSkeleton() {
  return (
    <div className="flex items-center gap-2">
      <Skeleton className="h-8 w-8 rounded-full" />
    </div>
  );
}

export function Header() {
  const [location] = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);
  const { user, isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isActive = (path: string) => location === path || location.startsWith(path + '/');

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[100] focus:p-4 focus:bg-accent focus:text-accent-foreground focus:rounded-md"
        data-testid="link-skip-to-content"
      >
        Skip to main content
      </a>
      
      <header 
        className={`sticky top-0 z-50 transition-all duration-200 border-b ${
          isScrolled 
            ? 'bg-background/95 backdrop-blur-md shadow-sm border-border' 
            : 'bg-background border-border/50'
        }`}
        data-testid="header-main"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link href="/">
              <div className="flex items-center gap-2.5 cursor-pointer" data-testid="link-logo">
                <img 
                  src={logoUrl} 
                  alt="WashBizHub" 
                  className="h-10 w-auto" 
                  loading="eager"
                />
                <span className="hidden sm:block text-lg font-bold text-foreground">
                  WashBizHub
                </span>
              </div>
            </Link>

            {/* Main Navigation */}
            <nav className="hidden lg:flex items-center gap-1" role="navigation">
              {/* CLEANBI Dropdown */}
              <NavigationMenu>
                <NavigationMenuList>
                  <NavigationMenuItem>
                    <NavigationMenuTrigger 
                      className={`px-3 py-2 text-sm font-semibold ${
                        isActive('/cleanbi-explorer') || isActive('/cleanbi-reports') || isActive('/cleanbi-methodology') || isActive('/cleanbi-market-report')
                          ? 'text-[#C8A661]'
                          : 'text-[#C8A661]'
                      }`}
                      data-testid="button-nav-cleanbi"
                    >
                      CLEANBI
                    </NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <div className="w-[340px] p-4">
                        <div className="mb-3">
                          <h4 className="text-sm font-semibold text-foreground">CLEANBI Location Intelligence</h4>
                          <p className="text-xs text-muted-foreground">AI-powered location analysis</p>
                        </div>
                        <div className="space-y-1">
                          <Link href="/cleanbi-explorer">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-cleanbi-explorer">
                              <MapPin className="w-4 h-4 text-[#C8A661]" />
                              <div>
                                <p className="text-sm font-medium">CLEANBI Explorer</p>
                                <p className="text-xs text-muted-foreground">Analyze any address instantly</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/cleanbi-reports">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-cleanbi-reports">
                              <FileText className="w-4 h-4 text-muted-foreground" />
                              <div>
                                <p className="text-sm font-medium">Premium Reports</p>
                                <p className="text-xs text-muted-foreground">Detailed analysis ($99-$499)</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/cleanbi-market-report">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-cleanbi-market">
                              <TrendingUp className="w-4 h-4 text-muted-foreground" />
                              <div>
                                <p className="text-sm font-medium">Market Pulse</p>
                                <p className="text-xs text-muted-foreground">Top cities for investment</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/cleanbi-methodology">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer border-t border-border/50 mt-2 pt-2" data-testid="link-cleanbi-methodology">
                              <Info className="w-4 h-4 text-muted-foreground" />
                              <div>
                                <p className="text-sm font-medium">How CLEANBI Works</p>
                                <p className="text-xs text-muted-foreground">Our 7-category scoring system</p>
                              </div>
                            </div>
                          </Link>
                        </div>
                      </div>
                    </NavigationMenuContent>
                  </NavigationMenuItem>
                </NavigationMenuList>
              </NavigationMenu>

              {/* Listings Dropdown */}
              <NavigationMenu>
                <NavigationMenuList>
                  <NavigationMenuItem>
                    <NavigationMenuTrigger 
                      className={`px-3 py-2 text-sm font-medium ${
                        isActive('/laundromat-listings') || isActive('/listings') || isActive('/list-on-washbizhub')
                          ? 'text-foreground'
                          : 'text-muted-foreground'
                      }`}
                      data-testid="button-nav-listings"
                    >
                      Listings
                    </NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <div className="w-[340px] p-4">
                        <div className="mb-3">
                          <h4 className="text-sm font-semibold text-foreground">Laundromat Marketplace</h4>
                          <p className="text-xs text-muted-foreground">Buy & sell laundromats</p>
                        </div>
                        <div className="space-y-1">
                          <Link href="/laundromat-listings">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-listings-browse">
                              <Search className="w-4 h-4 text-[#C8A661]" />
                              <div>
                                <p className="text-sm font-medium">Browse Laundromats</p>
                                <p className="text-xs text-muted-foreground">Find businesses for sale</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/list-on-washbizhub">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-listings-sell">
                              <Building2 className="w-4 h-4 text-muted-foreground" />
                              <div>
                                <p className="text-sm font-medium">Sell Your Laundromat</p>
                                <p className="text-xs text-muted-foreground">List your business</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/brokers">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-listings-brokers">
                              <Users className="w-4 h-4 text-muted-foreground" />
                              <div>
                                <p className="text-sm font-medium">Find a Broker</p>
                                <p className="text-xs text-muted-foreground">Browse verified brokers</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/broker-partners">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer border-t border-border/50 mt-2 pt-2" data-testid="link-broker-partners">
                              <User className="w-4 h-4 text-[#C8A661]" />
                              <div>
                                <p className="text-sm font-medium">Become a Partner Broker</p>
                                <p className="text-xs text-muted-foreground">Join 150+ verified brokers</p>
                              </div>
                            </div>
                          </Link>
                        </div>
                      </div>
                    </NavigationMenuContent>
                  </NavigationMenuItem>
                </NavigationMenuList>
              </NavigationMenu>

              {/* Marketplace Dropdown */}
              <NavigationMenu>
                <NavigationMenuList>
                  <NavigationMenuItem>
                    <NavigationMenuTrigger 
                      className={`px-3 py-2 text-sm font-semibold ${
                        isActive('/digital-showroom') || isActive('/equipment-marketplace') || isActive('/list-equipment') || isActive('/join-directory')
                          ? 'text-[#C8A661]'
                          : 'text-[#C8A661]'
                      }`}
                      data-testid="button-nav-marketplace"
                    >
                      Marketplace
                    </NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <div className="w-[380px] p-4">
                        <div className="mb-3">
                          <h4 className="text-sm font-semibold text-foreground">Digital Showroom</h4>
                          <p className="text-xs text-muted-foreground">Equipment, parts, services & professionals</p>
                        </div>
                        <div className="space-y-1">
                          <Link href="/digital-showroom">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer bg-accent/5 border border-accent/20" data-testid="link-digital-showroom">
                              <Wrench className="w-4 h-4 text-[#C8A661]" />
                              <div>
                                <p className="text-sm font-medium text-[#C8A661]">Digital Showroom</p>
                                <p className="text-xs text-muted-foreground">Browse all equipment, parts & services</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/list-equipment">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-equipment-list">
                              <Building2 className="w-4 h-4 text-muted-foreground" />
                              <div>
                                <p className="text-sm font-medium">Sell Equipment</p>
                                <p className="text-xs text-muted-foreground">List your equipment</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/join-directory">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-join-directory">
                              <Users className="w-4 h-4 text-muted-foreground" />
                              <div>
                                <p className="text-sm font-medium">Join Directory</p>
                                <p className="text-xs text-muted-foreground">List as broker, tech, or vendor</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/equipment-funding">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-equipment-funding">
                              <DollarSign className="w-4 h-4 text-muted-foreground" />
                              <div>
                                <p className="text-sm font-medium">Equipment Financing</p>
                                <p className="text-xs text-muted-foreground">Fund your equipment purchase</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/aadvantage-equipment">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer border-t border-border/50 mt-2 pt-2" data-testid="link-equipment-aadvantage">
                              <Wrench className="w-4 h-4 text-[#C8A661]" />
                              <div>
                                <p className="text-sm font-medium">AAdvantage Laundry</p>
                                <p className="text-xs text-muted-foreground">New equipment nationwide</p>
                              </div>
                            </div>
                          </Link>
                        </div>
                      </div>
                    </NavigationMenuContent>
                  </NavigationMenuItem>
                </NavigationMenuList>
              </NavigationMenu>

              {/* Funding Dropdown */}
              <NavigationMenu>
                <NavigationMenuList>
                  <NavigationMenuItem>
                    <NavigationMenuTrigger 
                      className={`px-3 py-2 text-sm font-medium ${
                        isActive('/funding') || isActive('/equipment-funding') || isActive('/funding-wizard')
                          ? 'text-foreground'
                          : 'text-muted-foreground'
                      }`}
                      data-testid="button-nav-funding"
                    >
                      Funding
                    </NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <div className="w-[400px] p-4">
                        <div className="mb-3">
                          <h4 className="text-sm font-semibold text-foreground">Funding Solutions</h4>
                          <p className="text-xs text-muted-foreground">Finance your laundromat investment</p>
                        </div>
                        
                        {/* Featured */}
                        <div className="mb-3 p-3 bg-[#C8A661]/10 rounded-lg border border-[#C8A661]/20">
                          <Link href="/funding-wizard">
                            <div className="flex items-center gap-3 cursor-pointer" data-testid="link-funding-wizard-featured">
                              <Sparkles className="w-5 h-5 text-[#C8A661]" />
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="text-sm font-semibold text-foreground">Funding Wizard</p>
                                  <Badge className="bg-[#C8A661] text-[#0A1628] text-[10px] px-1.5 py-0">Recommended</Badge>
                                </div>
                                <p className="text-xs text-muted-foreground">Find your best lender match in 5 steps</p>
                              </div>
                            </div>
                          </Link>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-1">
                          <Link href="/funding/startup-loans">
                            <div className="flex items-center gap-2 p-2 rounded-md hover:bg-muted cursor-pointer" data-testid="link-funding-startup">
                              <Sparkles className="w-3.5 h-3.5 text-muted-foreground" />
                              <div>
                                <p className="text-xs font-medium">Startup Capital</p>
                                <p className="text-[10px] text-muted-foreground">First-time buyers</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/funding/commercial-real-estate-financing">
                            <div className="flex items-center gap-2 p-2 rounded-md hover:bg-muted cursor-pointer" data-testid="link-funding-real-estate">
                              <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                              <div>
                                <p className="text-xs font-medium">Commercial Real Estate</p>
                                <p className="text-[10px] text-muted-foreground">Property acquisition</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/funding/sba-laundromat-loans">
                            <div className="flex items-center gap-2 p-2 rounded-md hover:bg-muted cursor-pointer" data-testid="link-funding-sba">
                              <Landmark className="w-3.5 h-3.5 text-muted-foreground" />
                              <div>
                                <p className="text-xs font-medium">SBA Programs</p>
                                <p className="text-[10px] text-muted-foreground">Government-backed 7(a) loans</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/funding/working-capital-loans">
                            <div className="flex items-center gap-2 p-2 rounded-md hover:bg-muted cursor-pointer" data-testid="link-funding-working-capital">
                              <DollarSign className="w-3.5 h-3.5 text-muted-foreground" />
                              <div>
                                <p className="text-xs font-medium">Working Capital</p>
                                <p className="text-[10px] text-muted-foreground">Fast funding & equipment</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/funding/equipment-financing">
                            <div className="flex items-center gap-2 p-2 rounded-md hover:bg-muted cursor-pointer" data-testid="link-funding-equipment">
                              <Wrench className="w-3.5 h-3.5 text-muted-foreground" />
                              <div>
                                <p className="text-xs font-medium">Equipment Financing</p>
                                <p className="text-[10px] text-muted-foreground">Washers & dryers</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/funding/business-line-of-credit">
                            <div className="flex items-center gap-2 p-2 rounded-md hover:bg-muted cursor-pointer" data-testid="link-funding-loc">
                              <CreditCard className="w-3.5 h-3.5 text-muted-foreground" />
                              <div>
                                <p className="text-xs font-medium">Lines of Credit</p>
                                <p className="text-[10px] text-muted-foreground">Revolving credit</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/funding/bridge-loans">
                            <div className="flex items-center gap-2 p-2 rounded-md hover:bg-muted cursor-pointer" data-testid="link-funding-bridge">
                              <TrendingUp className="w-3.5 h-3.5 text-muted-foreground" />
                              <div>
                                <p className="text-xs font-medium">Bridge Loans</p>
                                <p className="text-[10px] text-muted-foreground">Quick acquisitions</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/funding/term-loans">
                            <div className="flex items-center gap-2 p-2 rounded-md hover:bg-muted cursor-pointer" data-testid="link-funding-term">
                              <FileText className="w-3.5 h-3.5 text-muted-foreground" />
                              <div>
                                <p className="text-xs font-medium">Term Loans</p>
                                <p className="text-[10px] text-muted-foreground">Fixed payments</p>
                              </div>
                            </div>
                          </Link>
                        </div>
                        
                        <div className="mt-3 pt-3 border-t border-border/50">
                          <Link href="/funding-hub">
                            <div className="flex items-center justify-between p-2 rounded-md hover:bg-muted cursor-pointer" data-testid="link-funding-all">
                              <span className="text-xs font-medium text-[#C8A661]">View All Funding Options</span>
                              <ChevronRight className="w-3.5 h-3.5 text-[#C8A661]" />
                            </div>
                          </Link>
                        </div>
                      </div>
                    </NavigationMenuContent>
                  </NavigationMenuItem>
                </NavigationMenuList>
              </NavigationMenu>

              {/* Calculators Dropdown */}
              <NavigationMenu>
                <NavigationMenuList>
                  <NavigationMenuItem>
                    <NavigationMenuTrigger 
                      className={`px-3 py-2 text-sm font-medium ${
                        isActive('/calculators') || isActive('/valuation-calculator')
                          ? 'text-foreground'
                          : 'text-muted-foreground'
                      }`}
                      data-testid="button-nav-calculators"
                    >
                      Calculators
                    </NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <div className="w-[320px] p-4">
                        <div className="mb-3">
                          <h4 className="text-sm font-semibold text-foreground">Business Calculators</h4>
                          <p className="text-xs text-muted-foreground">50+ professional financial tools</p>
                        </div>
                        <div className="space-y-1">
                          <Link href="/calculators">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-calc-all">
                              <Calculator className="w-4 h-4 text-[#C8A661]" />
                              <div>
                                <p className="text-sm font-medium">All Calculators</p>
                                <p className="text-xs text-muted-foreground">Browse complete suite</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/valuation-calculator">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-calc-valuation">
                              <DollarSign className="w-4 h-4 text-muted-foreground" />
                              <div>
                                <p className="text-sm font-medium">Valuation Calculator</p>
                                <p className="text-xs text-muted-foreground">4-method business valuation</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/roi-calculator">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-calc-roi">
                              <Calculator className="w-4 h-4 text-muted-foreground" />
                              <div>
                                <p className="text-sm font-medium">ROI Calculator</p>
                                <p className="text-xs text-muted-foreground">Investment returns analysis</p>
                              </div>
                            </div>
                          </Link>
                        </div>
                      </div>
                    </NavigationMenuContent>
                  </NavigationMenuItem>
                </NavigationMenuList>
              </NavigationMenu>

              {/* Start a Business Dropdown */}
              <NavigationMenu>
                <NavigationMenuList>
                  <NavigationMenuItem>
                    <NavigationMenuTrigger 
                      className={`px-3 py-2 text-sm font-semibold ${
                        isActive('/get-started') || isActive('/aadvantage-equipment')
                          ? 'text-[#C8A661]'
                          : 'text-[#C8A661]'
                      }`}
                      data-testid="button-nav-start-business"
                    >
                      Start a Business
                    </NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <div className="w-[320px] p-4">
                        <div className="mb-3">
                          <h4 className="text-sm font-semibold text-foreground">Get Into The Business</h4>
                          <p className="text-xs text-muted-foreground">Everything to start your laundromat journey</p>
                        </div>
                        <div className="space-y-1">
                          <Link href="/get-started">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-start-consultation">
                              <div>
                                <p className="text-sm font-medium">Free Consultation</p>
                                <p className="text-xs text-muted-foreground">Talk to our experts today</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/aadvantage-equipment">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-start-aadvantage">
                              <div>
                                <p className="text-sm font-medium">AAdvantage Equipment</p>
                                <p className="text-xs text-muted-foreground">Nationwide commercial laundry</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/for-buyers">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-start-buyers">
                              <div>
                                <p className="text-sm font-medium">Buyer's Guide</p>
                                <p className="text-xs text-muted-foreground">Complete toolkit for buyers</p>
                              </div>
                            </div>
                          </Link>
                        </div>
                      </div>
                    </NavigationMenuContent>
                  </NavigationMenuItem>
                </NavigationMenuList>
              </NavigationMenu>

              {/* Directory */}
              <Link href="/directory">
                <span 
                  className={`px-3 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                    isActive('/directory')
                      ? 'bg-muted text-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  }`}
                  data-testid="link-nav-directory"
                >
                  Directory
                </span>
              </Link>

              {/* Forum */}
              <Link href="/forum">
                <span 
                  className={`px-3 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                    isActive('/forum')
                      ? 'bg-muted text-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  }`}
                  data-testid="link-nav-forum"
                >
                  Forum
                </span>
              </Link>

              {/* Consultation - Larry Larsen */}
              <Link href="/consultation">
                <span 
                  className={`px-3 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                    isActive('/consultation') || isActive('/larry-larsen')
                      ? 'bg-[#C8A661]/10 text-[#C8A661]'
                      : 'text-[#C8A661] hover:bg-[#C8A661]/10'
                  }`}
                  data-testid="link-nav-consultation"
                >
                  Talk to Larry
                </span>
              </Link>

              {/* Resources Dropdown */}
              <NavigationMenu>
                <NavigationMenuList>
                  <NavigationMenuItem>
                    <NavigationMenuTrigger 
                      className={`px-3 py-2 text-sm font-medium ${
                        isActive('/blog') || isActive('/courses') || isActive('/resources')
                          ? 'text-foreground'
                          : 'text-muted-foreground'
                      }`}
                      data-testid="button-nav-resources"
                    >
                      Resources
                    </NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <div className="w-[320px] p-4">
                        <div className="space-y-1">
                          <Link href="/blog">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-resource-blog">
                              <FileText className="w-4 h-4 text-[#C8A661]" />
                              <div>
                                <p className="text-sm font-medium">Industry Blog</p>
                                <p className="text-xs text-muted-foreground">Expert articles & insights</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/courses">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-resource-courses">
                              <BookOpen className="w-4 h-4 text-muted-foreground" />
                              <div>
                                <p className="text-sm font-medium">Courses</p>
                                <p className="text-xs text-muted-foreground">Learn from experts</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/template-vault">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-resource-templates">
                              <FileText className="w-4 h-4 text-muted-foreground" />
                              <div>
                                <p className="text-sm font-medium">Template Vault</p>
                                <p className="text-xs text-muted-foreground">Business documents</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/service-guy-ai">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-resource-serviceguy">
                              <Wrench className="w-4 h-4 text-muted-foreground" />
                              <div>
                                <p className="text-sm font-medium">Service Guy AI</p>
                                <p className="text-xs text-muted-foreground">Equipment diagnostics</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/aadvantage-equipment">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-resource-aadvantage">
                              <Wrench className="w-4 h-4 text-[#C8A661]" />
                              <div>
                                <p className="text-sm font-medium">AAdvantage Equipment</p>
                                <p className="text-xs text-muted-foreground">Commercial laundry sales</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/larry-larsen">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-resource-consultation">
                              <Phone className="w-4 h-4 text-muted-foreground" />
                              <div>
                                <p className="text-sm font-medium">Expert Consultation</p>
                                <p className="text-xs text-muted-foreground">Talk to Larry Larsen</p>
                              </div>
                            </div>
                          </Link>
                          <Link href="/get-started">
                            <div className="flex items-center gap-3 p-2.5 rounded-md hover:bg-muted cursor-pointer" data-testid="link-resource-get-started">
                              <GraduationCap className="w-4 h-4 text-[#C8A661]" />
                              <div>
                                <p className="text-sm font-medium">New to Laundromats?</p>
                                <p className="text-xs text-muted-foreground">Free consultation</p>
                              </div>
                            </div>
                          </Link>
                        </div>
                      </div>
                    </NavigationMenuContent>
                  </NavigationMenuItem>
                </NavigationMenuList>
              </NavigationMenu>

              {/* Pricing */}
              <Link href="/pricing">
                <span 
                  className={`px-3 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                    isActive('/pricing')
                      ? 'bg-muted text-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  }`}
                  data-testid="link-nav-pricing"
                >
                  Pricing
                </span>
              </Link>
            </nav>

            {/* Right Side Actions */}
            <div className="flex items-center gap-2">
              <ThemeToggle />
              
              {isLoading ? (
                <AuthLoadingSkeleton />
              ) : isAuthenticated ? (
                <div className="hidden sm:flex items-center gap-1">
                  <Link href="/dashboard">
                    <Button variant="ghost" size="sm" data-testid="button-dashboard">
                      <LayoutDashboard className="w-4 h-4 mr-1.5" />
                      Dashboard
                    </Button>
                  </Link>
                  <UserDropdown />
                </div>
              ) : (
                <div className="hidden sm:flex items-center gap-2">
                  <Link href="/signin">
                    <Button 
                      variant="ghost"
                      size="sm"
                      data-testid="button-signin"
                    >
                      <LogIn className="h-4 w-4 mr-1.5" />
                      Sign In
                    </Button>
                  </Link>
                  <Link href="/signup">
                    <Button 
                      size="sm"
                      className="bg-[#C8A661] hover:bg-[#B8964F] text-white font-medium"
                      data-testid="button-get-started"
                    >
                      Get Started
                    </Button>
                  </Link>
                </div>
              )}
              
              <MobileMenu />
            </div>
          </div>
        </div>
      </header>
    </>
  );
}

export default Header;
