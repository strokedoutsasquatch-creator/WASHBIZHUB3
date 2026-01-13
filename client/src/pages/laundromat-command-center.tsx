import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { 
  LaundryProvider, 
  useLaundryContext, 
  useLaundryOperations, 
  useLaundryMaintenance, 
  useLaundryAnalytics, 
  useLaundryMarketing,
  useCrossModuleInsights,
  useLaundryWebSocket,
} from "@/contexts/LaundryContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { 
  LayoutDashboard, Wrench, DollarSign, TrendingUp, TrendingDown, 
  Users, Activity, AlertTriangle, CheckCircle2, Clock, MapPin,
  Zap, BarChart3, Target, ShoppingCart, Truck, Calendar,
  Bell, Settings, RefreshCw, ChevronRight, Eye, Building2,
  Droplets, Flame, Lightbulb, Shield, Gauge, PieChart,
  FileText, Sparkles, Globe, Brain, Cpu, Wifi, WifiOff,
  Calculator, Receipt, Package, Star, Crown, ArrowUp, ArrowDown,
  Layers, Bot, Palette, Send, Megaphone, TrendingUp as TrendingUpIcon
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart as RechartsPie,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
  LineChart,
  Line,
} from "recharts";
import { AuthGuard } from "@/components/AuthGuard";

const COLORS = {
  navy: "#0A1628",
  gold: "#C8A661",
  green: "#22C55E",
  blue: "#3B82F6",
  orange: "#F59E0B",
  red: "#EF4444",
  purple: "#8B5CF6",
};

function CommandCenterContent() {
  const [activeTab, setActiveTab] = useState("overview");
  const { 
    selectedLocation, 
    setSelectedLocation, 
    locations,
    isLoadingLocations,
    machines,
    machineStats,
    isLoadingMachines,
    kpis,
    isLoadingKPIs,
    alerts,
    selectedMachine, 
    setSelectedMachine,
    triggerRefresh,
  } = useLaundryContext();

  const { data: operationsData, isLoading: isLoadingOperations } = useLaundryOperations();
  const { data: maintenanceData, isLoading: isLoadingMaintenance } = useLaundryMaintenance();
  const { data: analyticsData, isLoading: isLoadingAnalytics } = useLaundryAnalytics();
  const { data: marketingData, isLoading: isLoadingMarketing } = useLaundryMarketing();
  const { data: crossModuleData, isLoading: isLoadingCrossModule } = useCrossModuleInsights();
  
  const { isConnected: wsConnected, lastUpdate: wsLastUpdate } = useLaundryWebSocket((update) => {
    console.log('[Command Center] WebSocket update:', update);
  });

  const selectedLocationId = selectedLocation?.id || "";
  const setSelectedLocationId = (id: string) => {
    const loc = locations.find(l => l.id === id);
    if (loc) setSelectedLocation(loc);
  };

  const kpiData = kpis || {
    revenue: { today: 0, week: 0, month: 0, trend: 0, vsLastMonth: 0 },
    transactions: { today: 0, week: 0, month: 0, avgTicket: 0 },
    customers: { active: 0, new: 0, returning: 0, retentionRate: 0 },
    utilitySpend: { electric: 0, water: 0, gas: 0, total: 0, trend: 0 },
    efficiency: { machineUtilization: 0, avgCycleTime: 0, peakHours: "", downtime: 0 },
  };

  const revenueData = [
    { day: "Mon", revenue: 1120, lastWeek: 980 },
    { day: "Tue", revenue: 1340, lastWeek: 1150 },
    { day: "Wed", revenue: 1280, lastWeek: 1220 },
    { day: "Thu", revenue: 1450, lastWeek: 1180 },
    { day: "Fri", revenue: 1680, lastWeek: 1420 },
    { day: "Sat", revenue: 2100, lastWeek: 1890 },
    { day: "Sun", revenue: 1720, lastWeek: 1580 },
  ];

  const serviceBreakdown = [
    { name: "Self-Service", value: 45, color: COLORS.navy },
    { name: "Wash & Fold", value: 32, color: COLORS.gold },
    { name: "Pickup/Delivery", value: 15, color: COLORS.blue },
    { name: "Dry Cleaning", value: 8, color: COLORS.purple },
  ];

  const machineStatus = [
    { status: "Running", count: machineStats.running, color: COLORS.green },
    { status: "Available", count: machineStats.available, color: COLORS.blue },
    { status: "Maintenance", count: machineStats.maintenance, color: COLORS.orange },
    { status: "Offline", count: machineStats.offline, color: COLORS.red },
  ];

  const displayAlerts = alerts.length > 0 ? alerts : [
    { id: "1", type: "maintenance", message: "System operational", severity: "success", time: "Now" },
    { id: "2", type: "maintenance", message: "Belt wear detected - Washer #7", severity: "warning", time: "2h ago" },
    { id: "3", type: "competitor", message: "New laundromat opened 0.8mi away", severity: "info", time: "5h ago" },
    { id: 3, type: "utility", message: "Water usage 15% above baseline", severity: "warning", time: "1d ago" },
    { id: 4, type: "revenue", message: "Weekend revenue up 18% vs last month", severity: "success", time: "2d ago" },
  ];

  const upcomingMaintenance = [
    { id: 1, machine: "Dryer #3", task: "Lint trap deep clean", dueIn: "3 days", priority: "medium" },
    { id: 2, machine: "Washer #12", task: "Bearing inspection", dueIn: "5 days", priority: "high" },
    { id: 3, machine: "Payment Kiosk", task: "Card reader calibration", dueIn: "7 days", priority: "low" },
  ];

  const pricingOpportunities = [
    { service: "Wash & Fold", currentPrice: 1.75, suggestedPrice: 1.95, reason: "Competitor avg: $2.10", impact: "+$340/mo" },
    { service: "Rush Service", currentPrice: 2.50, suggestedPrice: 3.00, reason: "High demand, low capacity", impact: "+$180/mo" },
    { service: "Pickup Fee", currentPrice: 5.00, suggestedPrice: 4.50, reason: "Reduce to increase volume", impact: "+$220/mo" },
  ];

  const blogSuggestions = [
    { title: "5 Tips for Removing Tough Stains", seoScore: 92, targetKeyword: "stain removal tips" },
    { title: "Why Professional Laundry Saves Time", seoScore: 88, targetKeyword: "laundry service benefits" },
    { title: "Spring Cleaning Your Winter Wardrobe", seoScore: 85, targetKeyword: "seasonal laundry care" },
  ];

  const quickActions = [
    { id: "pos", label: "New Transaction", icon: ShoppingCart, href: "/pos-suite", color: "bg-[#0A1628]" },
    { id: "dispatch", label: "Dispatch Driver", icon: Truck, href: "/route-optimization", color: "bg-blue-600" },
    { id: "diagnose", label: "Diagnose Issue", icon: Wrench, href: "/service-guy-ai", color: "bg-orange-600" },
    { id: "promo", label: "Send Promo", icon: Send, href: "/marketing-loyalty", color: "bg-purple-600" },
    { id: "blog", label: "Create Content", icon: FileText, href: "/blog-factory", color: "bg-green-600" },
    { id: "design", label: "Design Assets", icon: Palette, href: "/design-studio", color: "bg-pink-600" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <Helmet>
        <title>Laundromat Command Center | WashBizHub</title>
      </Helmet>

      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="container mx-auto px-4 py-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-2 rounded-lg bg-gradient-to-br from-[#0A1628] to-[#1a2d4a]">
                <Building2 className="w-6 h-6 text-[#C8A661]" />
              </div>
              <div>
                <h1 className="text-xl font-bold">Laundromat Command Center</h1>
                <p className="text-sm text-muted-foreground">Unified operations dashboard</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <Select value={selectedLocationId} onValueChange={setSelectedLocationId}>
                <SelectTrigger className="w-[240px]" data-testid="select-location">
                  <MapPin className="w-4 h-4 mr-2 text-muted-foreground" />
                  <SelectValue placeholder="Select location" />
                </SelectTrigger>
                <SelectContent>
                  {locations.map(loc => (
                    <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <div className="flex items-center gap-1">
                {wsConnected ? (
                  <Badge variant="outline" className="text-xs gap-1 text-green-600 border-green-600/30 bg-green-600/10" data-testid="badge-ws-connected">
                    <Wifi className="w-3 h-3" />
                    Live
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-xs gap-1 text-muted-foreground" data-testid="badge-ws-disconnected">
                    <WifiOff className="w-3 h-3" />
                    Offline
                  </Badge>
                )}
              </div>
              
              <Button variant="outline" size="icon" onClick={triggerRefresh} data-testid="button-refresh">
                <RefreshCw className={`w-4 h-4 ${isLoadingKPIs ? 'animate-spin' : ''}`} />
              </Button>
              
              <Button variant="outline" size="icon" className="relative" data-testid="button-alerts">
                <Bell className="w-4 h-4" />
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[10px] text-white flex items-center justify-center">3</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid grid-cols-5 w-full max-w-2xl bg-muted/50">
            <TabsTrigger value="overview" className="gap-2" data-testid="tab-overview">
              <LayoutDashboard className="w-4 h-4" />
              <span className="hidden sm:inline">Overview</span>
            </TabsTrigger>
            <TabsTrigger value="operations" className="gap-2" data-testid="tab-operations">
              <Cpu className="w-4 h-4" />
              <span className="hidden sm:inline">Operations</span>
            </TabsTrigger>
            <TabsTrigger value="maintenance" className="gap-2" data-testid="tab-maintenance">
              <Wrench className="w-4 h-4" />
              <span className="hidden sm:inline">Maintenance</span>
            </TabsTrigger>
            <TabsTrigger value="marketing" className="gap-2" data-testid="tab-marketing">
              <Megaphone className="w-4 h-4" />
              <span className="hidden sm:inline">Marketing</span>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="gap-2" data-testid="tab-analytics">
              <BarChart3 className="w-4 h-4" />
              <span className="hidden sm:inline">Analytics</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {quickActions.map(action => (
                <Link key={action.id} href={action.href}>
                  <Card className="hover-elevate cursor-pointer h-full" data-testid={`quick-action-${action.id}`}>
                    <CardContent className="p-4 flex flex-col items-center gap-2">
                      <div className={`p-3 rounded-lg ${action.color}`}>
                        <action.icon className="w-5 h-5 text-white" />
                      </div>
                      <span className="text-xs font-medium text-center">{action.label}</span>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="bg-gradient-to-br from-green-500/10 to-green-600/5 border-green-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Today's Revenue</p>
                      <p className="text-2xl font-bold">${kpiData.revenue.today.toFixed(2)}</p>
                      <div className="flex items-center gap-1 mt-1">
                        <ArrowUp className="w-3 h-3 text-green-500" />
                        <span className="text-xs text-green-500">+{kpiData.revenue.trend}%</span>
                      </div>
                    </div>
                    <div className="p-3 bg-green-500/20 rounded-lg">
                      <DollarSign className="w-6 h-6 text-green-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Machines Running</p>
                      <p className="text-2xl font-bold">{kpiData.machines.running}/{kpiData.machines.total}</p>
                      <Progress value={(kpiData.machines.running / kpiData.machines.total) * 100} className="h-1 mt-2" />
                    </div>
                    <div className="p-3 bg-blue-500/20 rounded-lg">
                      <Activity className="w-6 h-6 text-blue-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border-purple-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Active Customers</p>
                      <p className="text-2xl font-bold">{kpiData.customers.active}</p>
                      <div className="flex items-center gap-1 mt-1">
                        <span className="text-xs text-muted-foreground">+{kpiData.customers.new} new this week</span>
                      </div>
                    </div>
                    <div className="p-3 bg-purple-500/20 rounded-lg">
                      <Users className="w-6 h-6 text-purple-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-amber-500/10 to-amber-600/5 border-amber-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Utility Costs</p>
                      <p className="text-2xl font-bold">${kpiData.utilitySpend.total}</p>
                      <div className="flex items-center gap-1 mt-1">
                        <ArrowDown className="w-3 h-3 text-green-500" />
                        <span className="text-xs text-green-500">{kpiData.utilitySpend.trend}%</span>
                      </div>
                    </div>
                    <div className="p-3 bg-amber-500/20 rounded-lg">
                      <Zap className="w-6 h-6 text-amber-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-2">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">Revenue Trend</CardTitle>
                    <Badge variant="outline">This Week vs Last</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="h-[250px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={revenueData}>
                        <defs>
                          <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={COLORS.gold} stopOpacity={0.3} />
                            <stop offset="95%" stopColor={COLORS.gold} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                        <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickFormatter={(v) => `$${v}`} />
                        <Tooltip 
                          contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}
                          formatter={(value: number) => [`$${value}`, ""]}
                        />
                        <Area type="monotone" dataKey="lastWeek" stroke="hsl(var(--muted-foreground))" strokeDasharray="3 3" fill="transparent" strokeWidth={1} name="Last Week" />
                        <Area type="monotone" dataKey="revenue" stroke={COLORS.gold} fill="url(#revenueGradient)" strokeWidth={2} name="This Week" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Alerts & Notifications</CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[250px] pr-4">
                    <div className="space-y-3">
                      {displayAlerts.map((alert: any) => (
                        <div 
                          key={alert.id} 
                          className="flex items-start gap-3 p-2 rounded-lg bg-muted/50 hover-elevate"
                          data-testid={`alert-${alert.id}`}
                        >
                          <div className={`p-1.5 rounded-full ${
                            alert.severity === "warning" ? "bg-amber-500/20 text-amber-500" :
                            alert.severity === "success" ? "bg-green-500/20 text-green-500" :
                            "bg-blue-500/20 text-blue-500"
                          }`}>
                            {alert.type === "maintenance" && <Wrench className="w-3 h-3" />}
                            {alert.type === "competitor" && <Target className="w-3 h-3" />}
                            {alert.type === "utility" && <Zap className="w-3 h-3" />}
                            {alert.type === "revenue" && <TrendingUp className="w-3 h-3" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            {alert.machine && <p className="text-xs font-medium">{alert.machine}</p>}
                            <p className="text-xs text-muted-foreground truncate">{alert.message}</p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">{alert.time}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Gauge className="w-4 h-4 text-[#C8A661]" />
                    Machine Status
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[180px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsPie>
                        <Pie
                          data={machineStatus}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={70}
                          paddingAngle={2}
                          dataKey="count"
                        >
                          {machineStatus.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </RechartsPie>
                    </ResponsiveContainer>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    {machineStatus.map(s => (
                      <div key={s.status} className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                        <span className="text-xs">{s.status}: {s.count}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <PieChart className="w-4 h-4 text-[#C8A661]" />
                    Revenue by Service
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[180px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsPie>
                        <Pie
                          data={serviceBreakdown}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={70}
                          paddingAngle={2}
                          dataKey="value"
                        >
                          {serviceBreakdown.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </RechartsPie>
                    </ResponsiveContainer>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    {serviceBreakdown.map(s => (
                      <div key={s.name} className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                        <span className="text-xs">{s.name}: {s.value}%</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Target className="w-4 h-4 text-[#C8A661]" />
                    Competition Snapshot
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Nearby Competitors</span>
                    <Badge variant="secondary">{kpiData.competition?.nearby || 5}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Your Rating</span>
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      <span className="font-medium">{kpiData.competition?.yourRating || 4.7}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Market Avg</span>
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 text-muted-foreground" />
                      <span className="text-muted-foreground">{kpiData.competition?.avgRating || 4.2}</span>
                    </div>
                  </div>
                  <Separator />
                  <Link href="/competitor-dashboard">
                    <Button variant="outline" size="sm" className="w-full" data-testid="button-view-competition">
                      View Full Analysis
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>

            <Card className="bg-gradient-to-br from-[#0A1628]/5 to-[#C8A661]/5 border-[#C8A661]/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Layers className="w-5 h-5 text-[#C8A661]" />
                  Cross-Module Intelligence
                </CardTitle>
                <CardDescription>AI-powered insights connecting maintenance, operations, and marketing data</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingCrossModule ? (
                  <div className="grid md:grid-cols-3 gap-4">
                    {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 w-full" />)}
                  </div>
                ) : (
                  <div className="grid md:grid-cols-3 gap-4">
                    <div className="p-4 bg-red-500/10 rounded-lg border border-red-500/20">
                      <div className="flex items-center gap-2 mb-2">
                        <Wrench className="w-4 h-4 text-red-500" />
                        <span className="font-medium text-sm">Maintenance Impact</span>
                      </div>
                      <p className="text-2xl font-bold text-red-600">-${crossModuleData?.maintenanceImpact?.estimatedRevenueLoss || 250}</p>
                      <p className="text-xs text-muted-foreground">Est. revenue loss from {crossModuleData?.maintenanceImpact?.machinesAffectingRevenue || 2} machines</p>
                      <div className="mt-2 text-xs">
                        <span className="text-red-500">{(crossModuleData?.maintenanceImpact?.impactOnMargins || -9.5).toFixed(1)}%</span> margin impact
                      </div>
                    </div>

                    <div className="p-4 bg-green-500/10 rounded-lg border border-green-500/20">
                      <div className="flex items-center gap-2 mb-2">
                        <Zap className="w-4 h-4 text-green-500" />
                        <span className="font-medium text-sm">Utility Savings</span>
                      </div>
                      <p className="text-2xl font-bold text-green-600">+${crossModuleData?.utilityOptimization?.projectedSavings || 312}</p>
                      <p className="text-xs text-muted-foreground">Potential monthly savings available</p>
                      <div className="mt-2 text-xs">
                        <span className="text-green-500">+${crossModuleData?.utilityOptimization?.pricingImpact?.projectedRevenueGain || 1840}</span> with pricing adj.
                      </div>
                    </div>

                    <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
                      <div className="flex items-center gap-2 mb-2">
                        <Target className="w-4 h-4 text-blue-500" />
                        <span className="font-medium text-sm">Market Position</span>
                      </div>
                      <p className="text-2xl font-bold text-blue-600">{crossModuleData?.competitorInsights?.pricePosition || "Premium"}</p>
                      <p className="text-xs text-muted-foreground">${crossModuleData?.competitorInsights?.yourPrice || 4.00} vs ${crossModuleData?.competitorInsights?.avgCompetitorPrice || 3.75} avg</p>
                      <div className="mt-2 text-xs">
                        <span className="text-blue-500">{crossModuleData?.competitorInsights?.marketShareTrend || "+2.4%"}</span> market share trend
                      </div>
                    </div>
                  </div>
                )}

                {crossModuleData?.predictiveInsights && crossModuleData.predictiveInsights.length > 0 && (
                  <div className="mt-4 p-4 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-2 mb-3">
                      <Brain className="w-4 h-4 text-[#C8A661]" />
                      <span className="font-medium text-sm">AI Predictions</span>
                    </div>
                    <div className="space-y-2">
                      {(crossModuleData?.predictiveInsights || []).slice(0, 3).map((insight, i) => (
                        <div key={i} className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">{insight.message}</span>
                          <Badge variant="outline" className="text-xs">
                            {insight.confidence}% confidence
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="operations" className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShoppingCart className="w-5 h-5 text-[#C8A661]" />
                    POS Quick Access
                  </CardTitle>
                  <CardDescription>Recent orders and transactions</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center p-3 bg-muted/50 rounded-lg">
                      <p className="text-2xl font-bold">{kpiData.transactions.today}</p>
                      <p className="text-xs text-muted-foreground">Today</p>
                    </div>
                    <div className="text-center p-3 bg-muted/50 rounded-lg">
                      <p className="text-2xl font-bold">{kpiData.transactions.week}</p>
                      <p className="text-xs text-muted-foreground">This Week</p>
                    </div>
                    <div className="text-center p-3 bg-muted/50 rounded-lg">
                      <p className="text-2xl font-bold">${(kpiData.revenue.today / kpiData.transactions.today).toFixed(2)}</p>
                      <p className="text-xs text-muted-foreground">Avg Order</p>
                    </div>
                  </div>
                  <Link href="/pos-command-center">
                    <Button className="w-full bg-[#0A1628] hover:bg-[#0A1628]/90" data-testid="button-open-pos">
                      Open POS Command Center
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Truck className="w-5 h-5 text-[#C8A661]" />
                    Pickup & Delivery
                  </CardTitle>
                  <CardDescription>Route optimization and dispatch</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {isLoadingOperations ? (
                    <div className="grid grid-cols-3 gap-4">
                      {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-4">
                      <div className="text-center p-3 bg-muted/50 rounded-lg">
                        <p className="text-2xl font-bold">{operationsData?.pickupDelivery?.pending || 8}</p>
                        <p className="text-xs text-muted-foreground">Pending</p>
                      </div>
                      <div className="text-center p-3 bg-muted/50 rounded-lg">
                        <p className="text-2xl font-bold">{operationsData?.pickupDelivery?.inTransit || 3}</p>
                        <p className="text-xs text-muted-foreground">In Transit</p>
                      </div>
                      <div className="text-center p-3 bg-muted/50 rounded-lg">
                        <p className="text-2xl font-bold">{operationsData?.pickupDelivery?.completed || 24}</p>
                        <p className="text-xs text-muted-foreground">Completed</p>
                      </div>
                    </div>
                  )}
                  <Link href="/route-optimization">
                    <Button className="w-full" variant="outline" data-testid="button-open-routes">
                      Manage Routes
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-[#C8A661]" />
                  Machine Fleet Status
                </CardTitle>
                <CardDescription>Real-time IoT monitoring and control ({machines.length} machines)</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingMachines ? (
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                    {Array.from({ length: 12 }).map((_, i) => (
                      <Skeleton key={i} className="h-20 w-full rounded-lg" />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                    {(machines.length > 0 ? machines : Array.from({ length: 12 }).map((_, i) => ({
                      id: `demo-${i}`,
                      name: `${i < 7 ? 'W' : 'D'}-${(i % 7) + 1}`,
                      type: i < 7 ? 'washer' : 'dryer',
                      status: i < 8 ? 'running' : i < 10 ? 'available' : i < 11 ? 'maintenance' : 'offline',
                      cycleProgress: Math.floor(Math.random() * 100),
                    }))).slice(0, 12).map((machine: any) => {
                      const status = machine.status?.toLowerCase() || 'available';
                      const type = machine.type === 'washer' ? 'W' : 'D';
                      return (
                        <div 
                          key={machine.id}
                          className={`p-3 rounded-lg border-2 text-center cursor-pointer hover-elevate ${
                            status === "running" ? "border-green-500 bg-green-500/10" :
                            status === "available" ? "border-blue-500 bg-blue-500/10" :
                            status === "maintenance" ? "border-amber-500 bg-amber-500/10" :
                            "border-red-500 bg-red-500/10"
                          }`}
                          onClick={() => setSelectedMachine(machine)}
                          data-testid={`machine-${machine.id}`}
                        >
                          <p className="font-mono font-bold">{machine.name || `${type}-${machine.id.slice(-1)}`}</p>
                          <p className="text-[10px] capitalize">{status}</p>
                          {status === "running" && (
                            <Progress value={machine.cycleProgress || 50} className="h-1 mt-1" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
                <div className="mt-4">
                  <Link href="/iot-dashboard">
                    <Button variant="outline" className="w-full" data-testid="button-open-iot">
                      Open IoT Dashboard
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="maintenance" className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Wrench className="w-5 h-5 text-[#C8A661]" />
                    Service Guy AI - Quick Diagnose
                  </CardTitle>
                  <CardDescription>AI-powered equipment troubleshooting</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-4 bg-gradient-to-br from-orange-500/10 to-amber-500/5 rounded-lg border border-orange-500/20">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 bg-orange-500/20 rounded-lg">
                        <Brain className="w-5 h-5 text-orange-500" />
                      </div>
                      <div>
                        <p className="font-medium">Instant Error Code Lookup</p>
                        <p className="text-xs text-muted-foreground">Enter any error code for AI diagnosis</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="e.g., E05, F21, LO" 
                        className="flex-1 px-3 py-2 text-sm bg-background border rounded-md"
                        data-testid="input-error-code"
                      />
                      <Button className="bg-orange-500 hover:bg-orange-600" data-testid="button-diagnose">
                        Diagnose
                      </Button>
                    </div>
                  </div>
                  <Link href="/service-guy-ai">
                    <Button variant="outline" className="w-full" data-testid="button-open-service-ai">
                      Open Full Diagnostic Suite
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-[#C8A661]" />
                    Preventive Maintenance
                  </CardTitle>
                  <CardDescription>Upcoming scheduled tasks</CardDescription>
                </CardHeader>
                <CardContent>
                  {isLoadingMaintenance ? (
                    <div className="space-y-3">
                      {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
                    </div>
                  ) : (
                    <ScrollArea className="h-[200px]">
                      <div className="space-y-3">
                        {(maintenanceData?.preventiveTasks || upcomingMaintenance).map((task: any) => (
                          <div 
                            key={task.id}
                            className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                            data-testid={`maintenance-${task.id}`}
                          >
                            <div className="flex items-center gap-3">
                              <Badge variant={
                                task.priority === "high" ? "destructive" :
                                task.priority === "medium" ? "default" : "secondary"
                              }>
                                {task.priority}
                              </Badge>
                              <div>
                                <p className="text-sm font-medium">{task.machine}</p>
                                <p className="text-xs text-muted-foreground">{task.task}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-medium">{task.dueIn}</p>
                              <Button size="sm" variant="ghost" className="h-6 text-xs">Schedule</Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="w-5 h-5 text-[#C8A661]" />
                  Parts Inventory
                </CardTitle>
                <CardDescription>Stock levels and reorder alerts</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingMaintenance ? (
                  <div className="grid md:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-20 w-full" />)}
                  </div>
                ) : (
                  <div className="grid md:grid-cols-4 gap-4">
                    <div className="p-4 bg-green-500/10 rounded-lg border border-green-500/20">
                      <p className="text-sm text-muted-foreground">In Stock</p>
                      <p className="text-2xl font-bold text-green-600">{maintenanceData?.partsInventory?.inStock || 147}</p>
                    </div>
                    <div className="p-4 bg-amber-500/10 rounded-lg border border-amber-500/20">
                      <p className="text-sm text-muted-foreground">Low Stock</p>
                      <p className="text-2xl font-bold text-amber-600">{maintenanceData?.partsInventory?.lowStock || 12}</p>
                    </div>
                    <div className="p-4 bg-red-500/10 rounded-lg border border-red-500/20">
                      <p className="text-sm text-muted-foreground">Out of Stock</p>
                      <p className="text-2xl font-bold text-red-600">{maintenanceData?.partsInventory?.outOfStock || 3}</p>
                    </div>
                    <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
                      <p className="text-sm text-muted-foreground">On Order</p>
                      <p className="text-2xl font-bold text-blue-600">{maintenanceData?.partsInventory?.onOrder || 8}</p>
                    </div>
                  </div>
                )}
                <div className="mt-4">
                  <Link href="/parts-inventory">
                    <Button variant="outline" className="w-full" data-testid="button-open-parts">
                      Manage Parts Inventory
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="marketing" className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-[#C8A661]" />
                    Blog Factory - SEO Content
                  </CardTitle>
                  <CardDescription>AI-generated content suggestions</CardDescription>
                </CardHeader>
                <CardContent>
                  {isLoadingMarketing ? (
                    <div className="space-y-3">
                      {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
                    </div>
                  ) : (
                    <ScrollArea className="h-[200px]">
                      <div className="space-y-3">
                        {(marketingData?.blogSuggestions || blogSuggestions).map((blog: any, i: number) => (
                          <div 
                            key={i}
                            className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover-elevate cursor-pointer"
                            data-testid={`blog-suggestion-${i}`}
                          >
                            <div className="flex-1">
                              <p className="text-sm font-medium">{blog.title}</p>
                              <p className="text-xs text-muted-foreground">Target: "{blog.targetKeyword}"</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="bg-green-500/10 text-green-600">
                                SEO: {blog.seoScore}
                              </Badge>
                              <Button size="sm" variant="ghost">
                                <Sparkles className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  )}
                  <div className="mt-4">
                    <Link href="/blog-factory">
                      <Button className="w-full bg-[#0A1628]" data-testid="button-open-blog-factory">
                        Open Blog Factory
                        <ChevronRight className="w-4 h-4 ml-2" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Palette className="w-5 h-5 text-[#C8A661]" />
                    Design Studio
                  </CardTitle>
                  <CardDescription>Create promotional materials</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 bg-muted/50 rounded-lg text-center hover-elevate cursor-pointer">
                      <div className="w-12 h-12 mx-auto mb-2 bg-gradient-to-br from-pink-500 to-purple-500 rounded-lg" />
                      <p className="text-xs">Flyer</p>
                    </div>
                    <div className="p-3 bg-muted/50 rounded-lg text-center hover-elevate cursor-pointer">
                      <div className="w-12 h-12 mx-auto mb-2 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg" />
                      <p className="text-xs">Social Post</p>
                    </div>
                    <div className="p-3 bg-muted/50 rounded-lg text-center hover-elevate cursor-pointer">
                      <div className="w-12 h-12 mx-auto mb-2 bg-gradient-to-br from-amber-500 to-orange-500 rounded-lg" />
                      <p className="text-xs">Pricing Sign</p>
                    </div>
                  </div>
                  <Link href="/design-studio">
                    <Button variant="outline" className="w-full" data-testid="button-open-design">
                      Open Design Studio
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-[#C8A661]" />
                  Dynamic Pricing Opportunities
                </CardTitle>
                <CardDescription>AI-recommended price adjustments based on competition, costs, and demand</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingMarketing ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 w-full" />)}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(marketingData?.pricingOpportunities || pricingOpportunities).map((opp: any, i: number) => (
                      <div 
                        key={i}
                        className="flex items-center justify-between p-4 rounded-lg bg-muted/50 border border-border"
                        data-testid={`pricing-opp-${i}`}
                      >
                        <div className="flex items-center gap-4">
                          <div>
                            <p className="font-medium">{opp.service}</p>
                            <p className="text-xs text-muted-foreground">{opp.reason}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="text-sm">
                              <span className="text-muted-foreground">${opp.currentPrice}</span>
                              <span className="mx-2">→</span>
                              <span className="font-bold text-green-600">${opp.suggestedPrice}</span>
                            </p>
                            <p className="text-xs text-green-600">{opp.impact}</p>
                          </div>
                          <Button size="sm" variant="outline" className="border-green-500 text-green-600">
                            Apply
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="mt-4">
                  <Link href="/pricing-elasticity">
                    <Button variant="outline" className="w-full" data-testid="button-open-pricing">
                      Open Pricing Optimizer
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            {isLoadingAnalytics ? (
              <div className="grid md:grid-cols-3 gap-4">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-28 w-full" />)}
              </div>
            ) : (
              <div className="grid md:grid-cols-3 gap-4">
                <Card className="bg-gradient-to-br from-[#0A1628] to-[#1a2d4a] text-white">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <p className="text-sm opacity-80">Monthly Revenue</p>
                      <DollarSign className="w-5 h-5 text-[#C8A661]" />
                    </div>
                    <p className="text-3xl font-bold">${(analyticsData?.revenue?.monthly || kpiData.revenue.month).toLocaleString()}</p>
                    <div className="flex items-center gap-1 mt-2">
                      <ArrowUp className="w-4 h-4 text-green-400" />
                      <span className="text-sm text-green-400">+{analyticsData?.revenue?.trend || kpiData.revenue.trend}% vs last month</span>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <p className="text-sm text-muted-foreground">Transactions</p>
                      <Receipt className="w-5 h-5 text-[#C8A661]" />
                    </div>
                    <p className="text-3xl font-bold">{(analyticsData?.transactions?.monthly || kpiData.transactions.month).toLocaleString()}</p>
                    <p className="text-sm text-muted-foreground mt-2">This month</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <p className="text-sm text-muted-foreground">Avg Ticket</p>
                      <Calculator className="w-5 h-5 text-[#C8A661]" />
                    </div>
                    <p className="text-3xl font-bold">${(analyticsData?.avgTicket || (kpiData.revenue.month / (kpiData.transactions.month || 1))).toFixed(2)}</p>
                    <p className="text-sm text-muted-foreground mt-2">Per transaction</p>
                  </CardContent>
                </Card>
              </div>
            )}

            <div className="grid lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Utility Cost Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-amber-500" />
                        <span>Electric</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">${kpiData.utilitySpend.electric}</span>
                        <Progress value={53} className="w-20 h-2" />
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Droplets className="w-4 h-4 text-blue-500" />
                        <span>Water</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">${kpiData.utilitySpend.water}</span>
                        <Progress value={29} className="w-20 h-2" />
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Flame className="w-4 h-4 text-orange-500" />
                        <span>Gas</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">${kpiData.utilitySpend.gas}</span>
                        <Progress value={18} className="w-20 h-2" />
                      </div>
                    </div>
                  </div>
                  <Separator className="my-4" />
                  <Link href="/utility-bill-auditor">
                    <Button variant="outline" className="w-full" data-testid="button-open-utility">
                      Analyze Utility Bills
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>CLEANBI Location Score</CardTitle>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const cleanbiScore = analyticsData?.cleanbi?.overallScore || 82;
                    const cleanbiGrade = cleanbiScore >= 85 ? 'A' : cleanbiScore >= 70 ? 'B' : cleanbiScore >= 55 ? 'C' : 'Needs Work';
                    return (
                      <div className="flex items-center gap-6">
                        <div className="relative w-24 h-24">
                          <svg className="w-24 h-24 transform -rotate-90">
                            <circle cx="48" cy="48" r="40" stroke="hsl(var(--muted))" strokeWidth="8" fill="none" />
                            <circle 
                              cx="48" cy="48" r="40" 
                              stroke={cleanbiScore >= 85 ? '#22C55E' : cleanbiScore >= 70 ? '#A3E635' : cleanbiScore >= 55 ? '#FBBF24' : '#C8A661'} 
                              strokeWidth="8" 
                              fill="none"
                              strokeDasharray={`${cleanbiScore * 2.51} ${100 * 2.51}`}
                              strokeLinecap="round"
                            />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-2xl font-bold">{cleanbiScore}</span>
                            <span className="text-xs text-muted-foreground">{cleanbiGrade} Grade</span>
                          </div>
                        </div>
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span>Location</span>
                            <span className="font-medium">{analyticsData?.cleanbi?.location || 88}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span>Demographics</span>
                            <span className="font-medium">{analyticsData?.cleanbi?.demographics || 76}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span>Competition</span>
                            <span className="font-medium">{analyticsData?.cleanbi?.competition || 85}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                  <Separator className="my-4" />
                  <Link href="/cleanbi-explorer">
                    <Button variant="outline" className="w-full" data-testid="button-open-cleanbi">
                      Open CLEANBI Explorer
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default function LaundromatCommandCenter() {
  return (
    <AuthGuard>
      <LaundryProvider>
        <CommandCenterContent />
      </LaundryProvider>
    </AuthGuard>
  );
}
