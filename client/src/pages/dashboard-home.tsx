import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { 
  MessageSquare, MapPin, Building2, ShoppingBag, Wrench, Truck,
  Calculator, FileText, Heart, Clock, Bell, ArrowRight, Sparkles,
  TrendingUp, Users, BookOpen, DollarSign, Settings, Star, Zap
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { SEO } from "@/components/SEO";

interface QuickAction {
  title: string;
  description: string;
  href: string;
  icon: any;
  color: string;
  badge?: string;
}

const quickActions: QuickAction[] = [
  {
    title: "Talk to Larry AI",
    description: "Get expert advice on any laundromat question",
    href: "/ask-larry",
    icon: MessageSquare,
    color: "bg-purple-500",
    badge: "AI Expert"
  },
  {
    title: "Analyze Location",
    description: "CLEANBI score for any address",
    href: "/cleanbi-explorer",
    icon: MapPin,
    color: "bg-blue-500"
  },
  {
    title: "Check Competition",
    description: "See nearby laundromats and market gaps",
    href: "/competitor-intelligence",
    icon: Building2,
    color: "bg-orange-500"
  },
  {
    title: "Browse Marketplace",
    description: "Laundromats for sale nationwide",
    href: "/marketplace",
    icon: ShoppingBag,
    color: "bg-green-500"
  },
  {
    title: "Equipment Hub",
    description: "Compare machines, find parts, get quotes",
    href: "/equipment-hub",
    icon: Wrench,
    color: "bg-red-500"
  },
  {
    title: "Find Suppliers",
    description: "Distributors, chemicals, and services",
    href: "/products",
    icon: Truck,
    color: "bg-cyan-500",
    badge: "New"
  }
];

const vaultItems = [
  { title: "Saved Calculators", icon: Calculator, href: "/user-dashboard", count: 0 },
  { title: "Saved Analyses", icon: FileText, href: "/cleanbi-reports", count: 0 },
  { title: "Favorite Listings", icon: Heart, href: "/user-dashboard", count: 0 },
  { title: "Larry Conversations", icon: MessageSquare, href: "/ask-larry", count: 0 },
];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function DashboardHome() {
  const { data: user, isLoading: userLoading } = useQuery<any>({
    queryKey: ["/api/auth/user"],
  });

  const { data: dashboardData, isLoading: dashboardLoading } = useQuery<any>({
    queryKey: ["/api/user-dashboard/overview"],
    enabled: !!user,
  });

  const userName = user?.firstName || user?.username?.split("@")[0] || "there";
  const initials = userName.slice(0, 2).toUpperCase();
  const isLoading = userLoading || dashboardLoading;

  if (!user && !userLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <Card className="max-w-md w-full text-center p-8">
          <Sparkles className="w-12 h-12 text-[#C8A661] mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Welcome to WashBizHub</h2>
          <p className="text-muted-foreground mb-6">
            Sign in to access your personalized dashboard, saved analyses, and expert tools.
          </p>
          <Link href="/unified-auth">
            <Button className="w-full bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628]" data-testid="button-signin">
              Sign In to Get Started
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <>
      <SEO
        title="Your Dashboard | WashBizHub"
        description="Your personalized laundromat business dashboard. Access saved analyses, calculators, marketplace favorites, and expert AI assistance."
      />

      <div className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          
          {/* Welcome Header */}
          <div className="mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-4">
                {isLoading ? (
                  <Skeleton className="h-16 w-16 rounded-full" />
                ) : (
                  <Avatar className="h-16 w-16 border-2 border-[#C8A661]">
                    <AvatarImage src={user?.profileImageUrl} alt={userName} />
                    <AvatarFallback className="bg-[#0A1628] text-[#C8A661] text-xl font-bold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                )}
                <div>
                  {isLoading ? (
                    <>
                      <Skeleton className="h-8 w-48 mb-2" />
                      <Skeleton className="h-4 w-64" />
                    </>
                  ) : (
                    <>
                      <h1 className="text-2xl sm:text-3xl font-bold text-foreground" data-testid="text-welcome">
                        {getGreeting()}, {userName}!
                      </h1>
                      <p className="text-muted-foreground" data-testid="text-welcome-subtitle">
                        What would you like to learn or do today?
                      </p>
                    </>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Link href="/settings">
                  <Button variant="outline" size="icon" data-testid="button-settings">
                    <Settings className="h-4 w-4" />
                  </Button>
                </Link>
                <Button variant="outline" size="icon" data-testid="button-notifications">
                  <Bell className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Quick Actions Grid */}
          <div className="mb-10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-foreground">Quick Actions</h2>
              <Badge variant="outline" className="text-[#C8A661] border-[#C8A661]/40">
                <Zap className="w-3 h-3 mr-1" /> Jump right in
              </Badge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {quickActions.map((action) => (
                <Link key={action.href} href={action.href}>
                  <Card 
                    className="h-full hover-elevate cursor-pointer group border"
                    data-testid={`card-action-${action.title.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <CardContent className="p-5">
                      <div className="flex items-start gap-4">
                        <div className={`h-12 w-12 rounded-lg ${action.color} flex items-center justify-center flex-shrink-0`}>
                          <action.icon className="h-6 w-6 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold text-foreground group-hover:text-[#C8A661] transition-colors truncate">
                              {action.title}
                            </h3>
                            {action.badge && (
                              <Badge variant="secondary" className="text-xs px-1.5 py-0">
                                {action.badge}
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {action.description}
                          </p>
                        </div>
                        <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-[#C8A661] group-hover:translate-x-1 transition-all flex-shrink-0" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>

          {/* Your Vault Section */}
          <div className="mb-10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-foreground">Your Vault</h2>
              <Link href="/user-dashboard">
                <Button variant="ghost" size="sm" className="text-[#C8A661]" data-testid="button-view-all-vault">
                  View All <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {vaultItems.map((item) => (
                <Link key={item.title} href={item.href}>
                  <Card className="hover-elevate cursor-pointer group" data-testid={`card-vault-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
                    <CardContent className="p-4 text-center">
                      <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center mx-auto mb-2 group-hover:bg-[#C8A661]/10 transition-colors">
                        <item.icon className="h-5 w-5 text-muted-foreground group-hover:text-[#C8A661]" />
                      </div>
                      <p className="text-sm font-medium text-foreground">{item.title}</p>
                      <p className="text-2xl font-bold text-[#C8A661]">{item.count}</p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>

          {/* Industry Resources */}
          <div className="grid md:grid-cols-2 gap-6 mb-10">
            {/* Learning & Courses */}
            <Card className="border" data-testid="card-learning">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <BookOpen className="h-5 w-5 text-[#C8A661]" />
                  Learn & Grow
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link href="/larrys-academy">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer">
                    <div>
                      <p className="font-medium">Larry's Academy</p>
                      <p className="text-sm text-muted-foreground">Expert courses and guides</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </Link>
                <Link href="/forum">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer">
                    <div>
                      <p className="font-medium">Community Forum</p>
                      <p className="text-sm text-muted-foreground">Expert courses and guides</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </Link>
                <Link href="/resources">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer">
                    <div>
                      <p className="font-medium">Resource Library</p>
                      <p className="text-sm text-muted-foreground">Templates, checklists, guides</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </Link>
              </CardContent>
            </Card>

            {/* Business Tools */}
            <Card className="border" data-testid="card-business-tools">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <TrendingUp className="h-5 w-5 text-[#C8A661]" />
                  Business Tools
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link href="/calculators-suite">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer">
                    <div>
                      <p className="font-medium">Calculator Suite</p>
                      <p className="text-sm text-muted-foreground">ROI, valuation, financing</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </Link>
                <Link href="/funding">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer">
                    <div>
                      <p className="font-medium">Funding Center</p>
                      <p className="text-sm text-muted-foreground">SBA loans, equipment financing</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </Link>
                <Link href="/operator-dashboard">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer">
                    <div>
                      <p className="font-medium">Operator Dashboard</p>
                      <p className="text-sm text-muted-foreground">Manage your locations</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </Link>
              </CardContent>
            </Card>
          </div>

          {/* Community Hub */}
          <div className="mb-10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
                <Users className="h-5 w-5 text-[#C8A661]" />
                Network Activity
              </h2>
              <Link href="/network">
                <Button variant="ghost" size="sm" className="text-[#C8A661]" data-testid="button-view-network">
                  View Network <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              <Link href="/forum">
                <Card className="hover-elevate cursor-pointer group" data-testid="card-forum-link">
                  <CardContent className="p-5">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="h-10 w-10 rounded-lg bg-purple-500 flex items-center justify-center">
                        <MessageSquare className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <p className="font-semibold group-hover:text-[#C8A661] transition-colors">Community Forum</p>
                        <p className="text-xs text-muted-foreground">Join discussions</p>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">Connect with professionals sharing insights and advice</p>
                  </CardContent>
                </Card>
              </Link>
              <Link href="/network">
                <Card className="hover-elevate cursor-pointer group" data-testid="card-network-link">
                  <CardContent className="p-5">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="h-10 w-10 rounded-lg bg-blue-500 flex items-center justify-center">
                        <Users className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <p className="font-semibold group-hover:text-[#C8A661] transition-colors">Member Directory</p>
                        <p className="text-xs text-muted-foreground">Find connections</p>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">Owners, investors, brokers, technicians, and vendors</p>
                  </CardContent>
                </Card>
              </Link>
              <Link href="/messages">
                <Card className="hover-elevate cursor-pointer group" data-testid="card-messages-link">
                  <CardContent className="p-5">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="h-10 w-10 rounded-lg bg-green-500 flex items-center justify-center">
                        <Bell className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <p className="font-semibold group-hover:text-[#C8A661] transition-colors">Messages</p>
                        <p className="text-xs text-muted-foreground">Direct conversations</p>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">Connect directly with industry professionals</p>
                  </CardContent>
                </Card>
              </Link>
            </div>
          </div>

          {/* Pro Upgrade CTA */}
          {!user?.isPro && (
            <Card className="bg-gradient-to-r from-[#0A1628] to-[#1A2638] border-[#C8A661]/30" data-testid="card-pro-upgrade">
              <CardContent className="p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full bg-[#C8A661] flex items-center justify-center">
                    <Users className="h-6 w-6 text-[#0A1628]" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Unlock Full Access with WashBizHub Pro</h3>
                    <p className="text-gray-400">Unlimited tools, all features, and connect with industry professionals</p>
                  </div>
                </div>
                <Link href="/pricing">
                  <Button className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628] font-semibold" data-testid="button-upgrade-pro">
                    <Star className="h-4 w-4 mr-1" />
                    Join Pro - $49/mo
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}

          {/* Help CTA */}
          <div className="mt-10 text-center p-6 bg-muted/30 rounded-xl">
            <p className="text-lg font-medium text-foreground mb-2">Have a big question?</p>
            <p className="text-muted-foreground mb-4">
              Come to WashBizHub to get professional advice and answers from industry experts.
            </p>
            <Link href="/consultation">
              <Button variant="outline" className="border-[#C8A661] text-[#C8A661] hover:bg-[#C8A661]/10" data-testid="button-consultation">
                <MessageSquare className="h-4 w-4 mr-2" />
                Schedule a Consultation
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
