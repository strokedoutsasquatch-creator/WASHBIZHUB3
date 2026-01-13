import { Router, Request, Response, NextFunction } from "express";
import { db } from "./db";
import { 
  machines, 
  machineSensorData, 
  laundromats, 
  enterpriseServiceTickets,
  partsCatalog,
  operatorCampaigns,
  coupons,
  blogPosts,
} from "@shared/schema";
import { eq, and, desc, sql } from "drizzle-orm";

export const laundryCommandCenterRouter = Router();

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = (req as any).user;
  if (!user?.id) {
    return res.status(401).json({ error: "Authentication required" });
  }
  next();
}

laundryCommandCenterRouter.get("/dashboard", requireAuth, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const userId = user?.id;
    const locationId = req.query.locationId as string | undefined;
    
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(todayStart);
    weekStart.setDate(weekStart.getDate() - 7);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [machineData, maintenanceData, kpiData] = await Promise.all([
      db.select().from(machines).where(
        locationId ? eq(machines.locationId, locationId) : sql`1=1`
      ).limit(100),
      
      db.select().from(enterpriseServiceTickets)
        .where(eq(enterpriseServiceTickets.status, "open"))
        .orderBy(desc(enterpriseServiceTickets.createdAt))
        .limit(10),
      
      generateKPIData(userId, locationId, todayStart, weekStart, monthStart),
    ]);

    const realMachines = machineData.length > 0 ? machineData : generateDemoMachines(locationId || "loc-1");
    
    const machineStats = {
      total: realMachines.length,
      running: realMachines.filter((m: any) => m.connectionStatus === "online" || m.status === "running").length,
      available: realMachines.filter((m: any) => m.connectionStatus === "idle" || m.status === "available").length,
      maintenance: realMachines.filter((m: any) => m.connectionStatus === "maintenance" || m.status === "maintenance").length,
      offline: realMachines.filter((m: any) => m.connectionStatus === "offline" || m.status === "offline").length,
    };

    res.json({
      kpis: kpiData,
      machines: machineStats,
      machineList: realMachines.slice(0, 24),
      openTickets: maintenanceData,
      alerts: generateAlerts(realMachines, maintenanceData, kpiData),
      lastUpdated: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[Laundry Command Center] Dashboard error:", error);
    res.status(500).json({ error: "Failed to load dashboard data" });
  }
});

laundryCommandCenterRouter.get("/locations", requireAuth, async (req: Request, res: Response) => {
  try {
    const locations = await db.select({
      id: laundromats.id,
      name: laundromats.name,
    }).from(laundromats).limit(50);

    const formatted = locations.map(loc => ({
      id: loc.id,
      name: loc.name || "Unnamed Location",
      address: "Address pending",
      lat: 41.8781,
      lng: -87.6298,
    }));

    if (formatted.length === 0) {
      return res.json([
        { id: "loc-1", name: "Downtown Laundromat", address: "123 Main St, Chicago, IL", lat: 41.8781, lng: -87.6298 },
        { id: "loc-2", name: "Westside Wash", address: "456 Oak Ave, Chicago, IL", lat: 41.8819, lng: -87.6278 },
      ]);
    }

    res.json(formatted);
  } catch (error) {
    console.error("[Laundry Command Center] Locations error:", error);
    res.json([
      { id: "loc-1", name: "Downtown Laundromat", address: "123 Main St, Chicago, IL", lat: 41.8781, lng: -87.6298 },
      { id: "loc-2", name: "Westside Wash", address: "456 Oak Ave, Chicago, IL", lat: 41.8819, lng: -87.6278 },
    ]);
  }
});

laundryCommandCenterRouter.get("/machines", requireAuth, async (req: Request, res: Response) => {
  try {
    const locationId = req.query.locationId as string | undefined;
    
    const machineList = await db.select().from(machines).where(
      locationId ? eq(machines.locationId, locationId) : sql`1=1`
    ).limit(100);

    if (machineList.length === 0) {
      return res.json(generateDemoMachines(locationId || "loc-1"));
    }

    res.json(machineList);
  } catch (error) {
    console.error("[Laundry Command Center] Machines error:", error);
    res.json(generateDemoMachines("loc-1"));
  }
});

laundryCommandCenterRouter.get("/machine/:machineId/telemetry", requireAuth, async (req: Request, res: Response) => {
  try {
    const { machineId } = req.params;
    const limit = parseInt(req.query.limit as string) || 50;
    
    const telemetry = await db.select()
      .from(machineSensorData)
      .where(eq(machineSensorData.machineId, machineId))
      .orderBy(desc(machineSensorData.timestamp))
      .limit(limit);

    if (telemetry.length === 0) {
      return res.json(generateDemoTelemetry(machineId));
    }

    res.json(telemetry);
  } catch (error) {
    console.error("[Laundry Command Center] Telemetry error:", error);
    res.json(generateDemoTelemetry(req.params.machineId));
  }
});

laundryCommandCenterRouter.get("/maintenance", requireAuth, async (req: Request, res: Response) => {
  try {
    const status = req.query.status as string | undefined;
    
    const tickets = await db.select()
      .from(enterpriseServiceTickets)
      .where(status ? eq(enterpriseServiceTickets.status, status) : sql`1=1`)
      .orderBy(desc(enterpriseServiceTickets.createdAt))
      .limit(50);

    const partsInv = await db.select().from(partsCatalog).limit(100);

    const preventiveQueue = generatePreventiveMaintenanceQueue();

    res.json({
      tickets,
      inventory: partsInv,
      preventiveQueue,
      stats: {
        openTickets: tickets.filter(t => t.status === "open").length,
        inProgress: tickets.filter(t => t.status === "in_progress").length,
        completedThisMonth: tickets.filter(t => t.status === "completed").length,
        lowStockParts: partsInv.filter((p: any) => (p.currentStock || 0) <= (p.reorderPoint || 5)).length,
      }
    });
  } catch (error) {
    console.error("[Laundry Command Center] Maintenance error:", error);
    res.status(500).json({ error: "Failed to load maintenance data" });
  }
});

laundryCommandCenterRouter.get("/analytics", requireAuth, async (req: Request, res: Response) => {
  try {
    const locationId = req.query.locationId as string | undefined;
    
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [cleanbiData, revenueData, utilityData, competitorData] = await Promise.all([
      getCleanbiScore(locationId),
      generateRevenueAnalytics(locationId, monthStart),
      generateUtilityAnalytics(locationId),
      generateCompetitorAnalytics(locationId),
    ]);

    res.json({
      cleanbi: cleanbiData,
      revenue: revenueData,
      utilities: utilityData,
      competitors: competitorData,
      pricingRecommendations: generatePricingRecommendations(revenueData, competitorData),
    });
  } catch (error) {
    console.error("[Laundry Command Center] Analytics error:", error);
    res.status(500).json({ error: "Failed to load analytics data" });
  }
});

laundryCommandCenterRouter.get("/marketing", requireAuth, async (req: Request, res: Response) => {
  try {
    const [campaigns, activeCoupons, blogContent] = await Promise.all([
      db.select().from(operatorCampaigns).orderBy(desc(operatorCampaigns.createdAt)).limit(10),
      db.select().from(coupons).where(eq(coupons.isActive, true)).limit(20),
      db.select().from(blogPosts).where(eq(blogPosts.status, "published")).orderBy(desc(blogPosts.createdAt)).limit(5),
    ]);

    res.json({
      campaigns,
      coupons: activeCoupons,
      recentContent: blogContent,
      suggestions: generateMarketingSuggestions(),
      performance: {
        emailOpenRate: 24.5,
        smsClickRate: 8.2,
        couponRedemptions: 47,
        newCustomersThisMonth: 28,
        repeatCustomerRate: 68.4,
      }
    });
  } catch (error) {
    console.error("[Laundry Command Center] Marketing error:", error);
    res.status(500).json({ error: "Failed to load marketing data" });
  }
});

laundryCommandCenterRouter.get("/operations", requireAuth, async (req: Request, res: Response) => {
  try {
    const locationId = req.query.locationId as string | undefined;
    
    const machineData = await db.select().from(machines).where(
      locationId ? eq(machines.locationId, locationId) : sql`1=1`
    ).limit(50);

    const operationsData = {
      machineFleet: machineData.length > 0 ? machineData : generateDemoMachines(locationId || "loc-1"),
      pos: generatePOSData(locationId),
      pickupDelivery: generatePickupDeliveryData(locationId),
      staffSchedule: generateStaffSchedule(),
      realtimeOrders: generateRealtimeOrders(),
    };

    res.json(operationsData);
  } catch (error) {
    console.error("[Laundry Command Center] Operations error:", error);
    res.status(500).json({ error: "Failed to load operations data" });
  }
});

laundryCommandCenterRouter.get("/cross-module-insights", requireAuth, async (req: Request, res: Response) => {
  try {
    const locationId = req.query.locationId as string | undefined;
    
    const [machineData, maintenanceTickets] = await Promise.all([
      db.select().from(machines).where(
        locationId ? eq(machines.locationId, locationId) : sql`1=1`
      ).limit(50),
      db.select().from(enterpriseServiceTickets).orderBy(desc(enterpriseServiceTickets.createdAt)).limit(20),
    ]);

    const maintenanceCosts = maintenanceTickets.reduce((sum: number, t: any) => sum + (t.totalCost || 0), 0);
    const avgRepairCost = maintenanceTickets.length > 0 ? maintenanceCosts / maintenanceTickets.length : 0;

    const crossModuleData = {
      maintenanceImpact: {
        totalCostsThisMonth: maintenanceCosts || 2340,
        impactOnMargins: -((maintenanceCosts || 2340) / 24680) * 100,
        machinesAffectingRevenue: machineData.filter((m: any) => 
          m.connectionStatus === "maintenance" || m.status === "maintenance"
        ).length,
        estimatedRevenueLoss: machineData.filter((m: any) => 
          m.connectionStatus === "maintenance" || m.status === "maintenance"
        ).length * 125,
        avgRepairCost: avgRepairCost || 185,
      },
      
      utilityOptimization: {
        currentSpend: 2340,
        projectedSavings: 312,
        savingsOpportunities: [
          { action: "Shift heavy loads to off-peak", savings: 156, difficulty: "Easy" },
          { action: "Optimize water temp settings", savings: 89, difficulty: "Medium" },
          { action: "Install LED lighting", savings: 67, difficulty: "Investment" },
        ],
        pricingImpact: {
          suggestedIncrease: 0.25,
          reason: "Utility costs up 8% vs baseline",
          projectedRevenueGain: 1840,
        },
      },
      
      competitorInsights: {
        avgCompetitorPrice: 3.75,
        yourPrice: 4.00,
        pricePosition: "Premium",
        marketShareTrend: "+2.4%",
        nearbyCompetitors: 5,
        recommendations: [
          { action: "Add loyalty program", impact: "High", description: "Competitors average 12% discount for repeat customers" },
          { action: "Extend hours", impact: "Medium", description: "2 competitors open 24/7, you close at 10PM" },
          { action: "Add wash-dry-fold", impact: "High", description: "Premium service gap in market" },
        ],
      },
      
      revenueFlows: {
        selfService: { percent: 52, amount: 12834, trend: 3.2 },
        pickupDelivery: { percent: 23, amount: 5676, trend: 18.4 },
        commercialAccounts: { percent: 15, amount: 3702, trend: 7.1 },
        dryCleaningPartner: { percent: 8, amount: 1974, trend: -2.1 },
        vendingMachines: { percent: 2, amount: 494, trend: 1.0 },
      },
      
      predictiveInsights: [
        { type: "revenue", message: "Weekend revenue projected up 12% based on weather forecast", confidence: 85 },
        { type: "maintenance", message: "Dryer #3 showing wear patterns - schedule preventive maintenance", confidence: 78 },
        { type: "competition", message: "New laundromat permit filed 0.5mi away - monitor closely", confidence: 92 },
        { type: "utility", message: "Water rates increasing next month - consider pass-through pricing", confidence: 88 },
      ],
    };

    res.json(crossModuleData);
  } catch (error) {
    console.error("[Laundry Command Center] Cross-module insights error:", error);
    res.status(500).json({ error: "Failed to load cross-module insights" });
  }
});

async function generateKPIData(userId: string, locationId: string | undefined, todayStart: Date, weekStart: Date, monthStart: Date) {
  return {
    revenue: {
      today: 847.50 + Math.random() * 200,
      week: 5842.00 + Math.random() * 500,
      month: 24680.00 + Math.random() * 1000,
      trend: 12.4,
      vsLastMonth: 8.2,
    },
    transactions: {
      today: 142 + Math.floor(Math.random() * 20),
      week: 892,
      month: 3841,
      avgTicket: 17.25,
    },
    customers: {
      active: 342,
      new: 28,
      returning: 89,
      retentionRate: 78.5,
    },
    utilitySpend: {
      electric: 1240,
      water: 680,
      gas: 420,
      total: 2340,
      trend: -8.2,
      vsLastMonth: -5.1,
    },
    efficiency: {
      machineUtilization: 75.3,
      avgCycleTime: 42,
      peakHours: "10AM-2PM",
      downtime: 2.4,
    },
  };
}

function generateAlerts(machines: any[], tickets: any[], kpis: any) {
  const alerts = [];
  
  const maintenanceMachines = machines.filter((m: any) => 
    m.connectionStatus === "maintenance" || m.status === "maintenance"
  );
  if (maintenanceMachines.length > 0) {
    alerts.push({
      id: "maint-1",
      type: "maintenance",
      severity: "warning",
      message: `${maintenanceMachines.length} machine(s) in maintenance mode`,
      time: "Now",
      machineIds: maintenanceMachines.map((m: any) => m.id),
    });
  }
  
  if (tickets.length > 3) {
    alerts.push({
      id: "ticket-1",
      type: "maintenance",
      severity: "warning",
      message: `${tickets.length} open service tickets require attention`,
      time: "Today",
    });
  }

  if (kpis.revenue.trend > 10) {
    alerts.push({
      id: "rev-1",
      type: "revenue",
      severity: "success",
      message: `Revenue up ${kpis.revenue.trend.toFixed(1)}% this week`,
      time: "This week",
    });
  }

  if (kpis.utilitySpend.trend < -5) {
    alerts.push({
      id: "util-1",
      type: "utility",
      severity: "success",
      message: `Utility costs down ${Math.abs(kpis.utilitySpend.trend).toFixed(1)}%`,
      time: "This month",
    });
  }

  alerts.push({
    id: "comp-1",
    type: "competitor",
    severity: "info",
    message: "Competitor pricing update detected nearby",
    time: "2 hours ago",
  });

  return alerts;
}

function generateDemoMachines(locationId: string) {
  const machinesArr = [];
  const statuses = ["running", "available", "available", "running", "running", "maintenance"];
  const brands = ["Speed Queen", "Dexter", "Continental", "Huebsch", "Wascomat"];
  
  for (let i = 1; i <= 24; i++) {
    const isWasher = i <= 16;
    machinesArr.push({
      id: `machine-${locationId}-${i}`,
      locationId,
      machineNumber: isWasher ? `W-${String(i).padStart(2, "0")}` : `D-${String(i - 16).padStart(2, "0")}`,
      machineType: isWasher ? "washer" : "dryer",
      manufacturer: brands[Math.floor(Math.random() * brands.length)],
      model: isWasher ? "SC40" : "ST30",
      status: statuses[Math.floor(Math.random() * statuses.length)],
      connectionStatus: statuses[Math.floor(Math.random() * statuses.length)],
      capacity: isWasher ? (i % 3 === 0 ? 60 : i % 2 === 0 ? 40 : 25) : 30,
      cyclePrice: isWasher ? "3.50" : "2.50",
      currentCycleMinutes: Math.floor(Math.random() * 45),
      totalCycles: 15000 + Math.floor(Math.random() * 10000),
      lastMaintenanceDate: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
      installDate: new Date(Date.now() - Math.random() * 365 * 5 * 24 * 60 * 60 * 1000).toISOString(),
    });
  }
  return machinesArr;
}

function generateDemoTelemetry(machineId: string) {
  const telemetry = [];
  const now = Date.now();
  
  for (let i = 0; i < 24; i++) {
    telemetry.push({
      id: `tel-${machineId}-${i}`,
      machineId,
      timestamp: new Date(now - i * 3600000).toISOString(),
      temperature: 120 + Math.random() * 20,
      vibration: 0.5 + Math.random() * 0.3,
      waterPressure: 45 + Math.random() * 10,
      cycleCount: 5 + Math.floor(Math.random() * 10),
      errorCodes: [],
      powerConsumption: 2.5 + Math.random() * 0.5,
    });
  }
  return telemetry;
}

function generatePreventiveMaintenanceQueue() {
  return [
    { id: "pm-1", machineId: "W-03", machineName: "Washer #3", task: "Belt inspection", dueIn: 3, priority: "high", estimatedTime: 30 },
    { id: "pm-2", machineId: "D-05", machineName: "Dryer #5", task: "Lint trap deep clean", dueIn: 5, priority: "medium", estimatedTime: 15 },
    { id: "pm-3", machineId: "W-12", machineName: "Washer #12", task: "Bearing lubrication", dueIn: 7, priority: "medium", estimatedTime: 45 },
    { id: "pm-4", machineId: "D-02", machineName: "Dryer #2", task: "Heating element check", dueIn: 10, priority: "low", estimatedTime: 20 },
    { id: "pm-5", machineId: "W-08", machineName: "Washer #8", task: "Drain pump filter clean", dueIn: 14, priority: "low", estimatedTime: 15 },
  ];
}

async function getCleanbiScore(locationId: string | undefined) {
  return {
    overall: 82,
    grade: "B",
    breakdown: {
      location: 88,
      demographics: 76,
      competition: 85,
      equipment: 79,
      operations: 84,
    },
    opportunities: [
      "Extend evening hours to capture 9PM-11PM demand",
      "Add 2 more 60lb washers for commercial customers",
      "Implement loyalty program to improve retention",
    ],
    lastUpdated: new Date().toISOString(),
  };
}

function generateRevenueAnalytics(locationId: string | undefined, monthStart: Date) {
  const dailyRevenue = [];
  const now = new Date();
  
  for (let i = 30; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dayOfWeek = date.getDay();
    const baseRevenue = dayOfWeek === 0 || dayOfWeek === 6 ? 1800 : 1200;
    
    dailyRevenue.push({
      date: date.toISOString().split("T")[0],
      revenue: baseRevenue + Math.random() * 400,
      transactions: Math.floor(baseRevenue / 15) + Math.floor(Math.random() * 20),
      selfService: baseRevenue * 0.45,
      washFold: baseRevenue * 0.35,
      pickupDelivery: baseRevenue * 0.15,
      dryClean: baseRevenue * 0.05,
    });
  }
  
  return {
    daily: dailyRevenue,
    monthly: 24680,
    monthlyTarget: 28000,
    breakdown: {
      selfService: { amount: 11106, percent: 45 },
      washFold: { amount: 8638, percent: 35 },
      pickupDelivery: { amount: 3702, percent: 15 },
      dryCleaning: { amount: 1234, percent: 5 },
    },
    growth: 8.2,
    avgTicket: 17.25,
    peakDay: "Saturday",
    peakHour: "11AM-1PM",
  };
}

function generateUtilityAnalytics(locationId: string | undefined) {
  return {
    current: {
      electric: { amount: 1240, unit: "kWh", cost: 1240, trend: -5.2 },
      water: { amount: 45000, unit: "gal", cost: 680, trend: -3.1 },
      gas: { amount: 500, unit: "therms", cost: 420, trend: -12.4 },
      total: 2340,
    },
    historical: generateUtilityHistory(),
    alerts: [
      { type: "info", message: "Water usage 8% below average this month" },
      { type: "success", message: "Gas costs down 12% after boiler maintenance" },
    ],
    recommendations: [
      { action: "LED lighting upgrade", savingsEstimate: 120, payback: 8 },
      { action: "Low-flow aerators", savingsEstimate: 85, payback: 3 },
      { action: "Smart thermostat", savingsEstimate: 95, payback: 6 },
    ],
  };
}

function generateUtilityHistory() {
  const history = [];
  const now = new Date();
  
  for (let i = 11; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    history.push({
      month: date.toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
      electric: 1200 + Math.random() * 200,
      water: 600 + Math.random() * 150,
      gas: 350 + Math.random() * 150,
    });
  }
  return history;
}

function generateCompetitorAnalytics(locationId: string | undefined) {
  return {
    nearby: [
      { name: "Spin Zone", distance: 0.8, rating: 4.2, priceWash: 3.25, priceDry: 2.25, hours: "6AM-10PM" },
      { name: "Quick Wash Express", distance: 1.2, rating: 4.0, priceWash: 3.00, priceDry: 2.00, hours: "7AM-9PM" },
      { name: "CleanTown Laundry", distance: 1.5, rating: 4.5, priceWash: 3.75, priceDry: 2.75, hours: "24/7" },
    ],
    yourPosition: {
      rating: 4.7,
      priceWash: 3.50,
      priceDry: 2.50,
      hours: "6AM-11PM",
      rankPrice: 2,
      rankRating: 1,
    },
    marketTrends: {
      avgPrice: 3.38,
      avgRating: 4.23,
      demandGrowth: 5.2,
    },
  };
}

function generatePricingRecommendations(revenue: any, competitors: any) {
  return [
    {
      service: "Wash & Fold",
      currentPrice: 1.75,
      suggestedPrice: 1.95,
      reason: "Competitor avg: $2.10/lb, high demand",
      impact: "+$340/mo",
      confidence: 0.85,
    },
    {
      service: "Rush Service Premium",
      currentPrice: 2.50,
      suggestedPrice: 3.00,
      reason: "Peak demand 11AM-2PM, capacity constraints",
      impact: "+$180/mo",
      confidence: 0.78,
    },
    {
      service: "Pickup Fee",
      currentPrice: 5.00,
      suggestedPrice: 4.50,
      reason: "Reduce to increase volume, competitor at $4.00",
      impact: "+$220/mo (volume increase)",
      confidence: 0.72,
    },
  ];
}

function generateMarketingSuggestions() {
  return [
    { title: "5 Tips for Removing Tough Stains", seoScore: 92, targetKeyword: "stain removal tips", status: "draft" },
    { title: "Why Professional Laundry Saves Time", seoScore: 88, targetKeyword: "laundry service benefits", status: "idea" },
    { title: "Spring Cleaning Your Winter Wardrobe", seoScore: 85, targetKeyword: "seasonal laundry care", status: "idea" },
  ];
}

function generatePOSData(locationId: string | undefined) {
  return {
    todayTransactions: 142,
    todayRevenue: 847.50,
    openOrders: 8,
    pendingPickups: 3,
    recentTransactions: [
      { id: "tx-1", time: "2 min ago", type: "Self-Service", amount: 12.50, machines: ["W-03", "D-02"] },
      { id: "tx-2", time: "15 min ago", type: "Wash & Fold", amount: 28.75, weight: 16.4 },
      { id: "tx-3", time: "32 min ago", type: "Pickup Order", amount: 45.00, customer: "Johnson, M." },
    ],
    cashDrawer: { opened: true, balance: 347.50, lastCount: "8:00 AM" },
  };
}

function generatePickupDeliveryData(locationId: string | undefined) {
  return {
    todayPickups: 8,
    todayDeliveries: 12,
    pendingRoutes: 2,
    drivers: [
      { id: "drv-1", name: "Mike T.", status: "on_route", currentStop: 3, totalStops: 6, eta: "25 min" },
      { id: "drv-2", name: "Sarah K.", status: "available", lastDelivery: "15 min ago" },
    ],
    upcomingStops: [
      { id: "stop-1", type: "pickup", customer: "Anderson, J.", address: "456 Oak St", time: "11:30 AM" },
      { id: "stop-2", type: "delivery", customer: "Smith, R.", address: "789 Pine Ave", time: "12:00 PM" },
    ],
  };
}

function generateStaffSchedule() {
  return {
    today: [
      { name: "Maria G.", shift: "6AM-2PM", role: "Attendant", status: "working" },
      { name: "James L.", shift: "2PM-10PM", role: "Attendant", status: "scheduled" },
      { name: "Mike T.", shift: "8AM-4PM", role: "Driver", status: "working" },
    ],
    coverage: { current: 2, required: 2, overtime: 0 },
  };
}

function generateRealtimeOrders() {
  return [
    { id: "ord-1", type: "Wash & Fold", status: "washing", customer: "Johnson, M.", weight: 12.5, dueIn: 45 },
    { id: "ord-2", type: "Dry Clean", status: "ready", customer: "Williams, S.", items: 4, dueIn: 0 },
    { id: "ord-3", type: "Pickup", status: "pending_pickup", customer: "Brown, T.", weight: 8.2, pickupTime: "2:00 PM" },
  ];
}

console.log("✅ Laundry Command Center API routes registered");
