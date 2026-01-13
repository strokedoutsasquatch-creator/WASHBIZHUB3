import { createContext, useContext, useState, ReactNode, useCallback, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export interface SelectedLocation {
  id: string;
  name: string;
  address: string;
  lat?: number;
  lng?: number;
}

export interface SelectedMachine {
  id: string;
  machineNumber: string;
  machineType: "washer" | "dryer";
  status: string;
  manufacturer?: string;
  model?: string;
  capacity?: number;
  cyclePrice?: string;
  currentCycleMinutes?: number;
}

export interface DashboardKPIs {
  revenue: {
    today: number;
    week: number;
    month: number;
    trend: number;
    vsLastMonth: number;
  };
  transactions: {
    today: number;
    week: number;
    month: number;
    avgTicket: number;
  };
  customers: {
    active: number;
    new: number;
    returning: number;
    retentionRate: number;
  };
  utilitySpend: {
    electric: number;
    water: number;
    gas: number;
    total: number;
    trend: number;
  };
  efficiency: {
    machineUtilization: number;
    avgCycleTime: number;
    peakHours: string;
    downtime: number;
  };
}

export interface MachineStats {
  total: number;
  running: number;
  available: number;
  maintenance: number;
  offline: number;
}

export interface Alert {
  id: string;
  type: "maintenance" | "revenue" | "utility" | "competitor" | "system";
  severity: "success" | "warning" | "info" | "error";
  message: string;
  time: string;
  machineIds?: string[];
}

export interface LaundryContextType {
  locations: SelectedLocation[];
  isLoadingLocations: boolean;
  selectedLocation: SelectedLocation | null;
  setSelectedLocation: (location: SelectedLocation | null) => void;
  
  machines: SelectedMachine[];
  isLoadingMachines: boolean;
  machineStats: MachineStats;
  selectedMachine: SelectedMachine | null;
  setSelectedMachine: (machine: SelectedMachine | null) => void;
  
  kpis: DashboardKPIs | null;
  isLoadingKPIs: boolean;
  alerts: Alert[];
  
  dateRange: { start: Date; end: Date };
  setDateRange: (range: { start: Date; end: Date }) => void;
  viewMode: "overview" | "operations" | "maintenance" | "marketing" | "analytics";
  setViewMode: (mode: "overview" | "operations" | "maintenance" | "marketing" | "analytics") => void;
  
  refreshTrigger: number;
  triggerRefresh: () => void;
  
  refetchDashboard: () => void;
  refetchMachines: () => void;
}

const defaultLocations: SelectedLocation[] = [
  { id: "loc-1", name: "Downtown Laundromat", address: "123 Main St, Chicago, IL", lat: 41.8781, lng: -87.6298 },
  { id: "loc-2", name: "Westside Wash", address: "456 Oak Ave, Chicago, IL", lat: 41.8819, lng: -87.6278 },
];

const defaultMachineStats: MachineStats = {
  total: 0,
  running: 0,
  available: 0,
  maintenance: 0,
  offline: 0,
};

const LaundryContext = createContext<LaundryContextType | null>(null);

export function LaundryProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [selectedLocation, setSelectedLocation] = useState<SelectedLocation | null>(null);
  const [selectedMachine, setSelectedMachine] = useState<SelectedMachine | null>(null);
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().setDate(new Date().getDate() - 30)),
    end: new Date()
  });
  const [viewMode, setViewMode] = useState<LaundryContextType["viewMode"]>("overview");
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const { data: locationsData, isLoading: isLoadingLocations } = useQuery<SelectedLocation[]>({
    queryKey: ["/api/laundry/locations"],
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const locations = locationsData && locationsData.length > 0 ? locationsData : defaultLocations;

  useEffect(() => {
    if (locations.length > 0 && !selectedLocation) {
      setSelectedLocation(locations[0]);
    }
  }, [locations, selectedLocation]);

  const { data: dashboardData, isLoading: isLoadingKPIs, refetch: refetchDashboard } = useQuery<{
    kpis: DashboardKPIs;
    machines: MachineStats;
    machineList: SelectedMachine[];
    alerts: Alert[];
  }>({
    queryKey: ["/api/laundry/dashboard", selectedLocation?.id],
    enabled: !!selectedLocation,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });

  const { data: machinesData, isLoading: isLoadingMachines, refetch: refetchMachines } = useQuery<SelectedMachine[]>({
    queryKey: ["/api/laundry/machines", selectedLocation?.id],
    enabled: !!selectedLocation,
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000,
  });

  const machines = machinesData || dashboardData?.machineList || [];
  const machineStats = dashboardData?.machines || defaultMachineStats;
  const kpis = dashboardData?.kpis || null;
  const alerts = dashboardData?.alerts || [];

  const triggerRefresh = useCallback(() => {
    setRefreshTrigger(prev => prev + 1);
    queryClient.invalidateQueries({ queryKey: ["/api/laundry"] });
  }, [queryClient]);

  const handleRefetchDashboard = useCallback(() => {
    refetchDashboard();
  }, [refetchDashboard]);

  const handleRefetchMachines = useCallback(() => {
    refetchMachines();
  }, [refetchMachines]);

  return (
    <LaundryContext.Provider
      value={{
        locations,
        isLoadingLocations,
        selectedLocation,
        setSelectedLocation,
        
        machines,
        isLoadingMachines,
        machineStats,
        selectedMachine,
        setSelectedMachine,
        
        kpis,
        isLoadingKPIs,
        alerts,
        
        dateRange,
        setDateRange,
        viewMode,
        setViewMode,
        
        refreshTrigger,
        triggerRefresh,
        
        refetchDashboard: handleRefetchDashboard,
        refetchMachines: handleRefetchMachines,
      }}
    >
      {children}
    </LaundryContext.Provider>
  );
}

export function useLaundryContext() {
  const context = useContext(LaundryContext);
  if (!context) {
    throw new Error("useLaundryContext must be used within a LaundryProvider");
  }
  return context;
}

export function useLaundryOperations() {
  const { selectedLocation, refreshTrigger } = useLaundryContext();
  
  const operationsQuery = useQuery<{
    machineFleet: SelectedMachine[];
    pos: any;
    pickupDelivery: any;
    staffSchedule: any;
    realtimeOrders: any;
  }>({
    queryKey: ["/api/laundry/operations", selectedLocation?.id, refreshTrigger],
    enabled: !!selectedLocation,
    staleTime: 15 * 1000,
  });

  return operationsQuery;
}

export function useLaundryMaintenance() {
  const { selectedLocation, refreshTrigger } = useLaundryContext();
  
  const maintenanceQuery = useQuery<{
    tickets: any[];
    inventory: any[];
    preventiveQueue: any[];
    stats: {
      openTickets: number;
      inProgress: number;
      completedThisMonth: number;
      lowStockParts: number;
    };
  }>({
    queryKey: ["/api/laundry/maintenance", selectedLocation?.id, refreshTrigger],
    enabled: !!selectedLocation,
    staleTime: 30 * 1000,
  });

  return maintenanceQuery;
}

export function useLaundryAnalytics() {
  const { selectedLocation, refreshTrigger } = useLaundryContext();
  
  const analyticsQuery = useQuery<{
    cleanbi: any;
    revenue: any;
    utilities: any;
    competitors: any;
    pricingRecommendations: any[];
  }>({
    queryKey: ["/api/laundry/analytics", selectedLocation?.id, refreshTrigger],
    enabled: !!selectedLocation,
    staleTime: 60 * 1000,
  });

  return analyticsQuery;
}

export function useLaundryMarketing() {
  const { selectedLocation, refreshTrigger } = useLaundryContext();
  
  const marketingQuery = useQuery<{
    campaigns: any[];
    coupons: any[];
    recentContent: any[];
    suggestions: any[];
    performance: {
      emailOpenRate: number;
      smsClickRate: number;
      couponRedemptions: number;
      newCustomersThisMonth: number;
      repeatCustomerRate: number;
    };
  }>({
    queryKey: ["/api/laundry/marketing", selectedLocation?.id, refreshTrigger],
    enabled: !!selectedLocation,
    staleTime: 60 * 1000,
  });

  return marketingQuery;
}

export function useMachineTelemetry(machineId: string | null) {
  const telemetryQuery = useQuery<any[]>({
    queryKey: ["/api/laundry/machine", machineId, "telemetry"],
    enabled: !!machineId,
    staleTime: 10 * 1000,
    refetchInterval: 10 * 1000,
  });

  return telemetryQuery;
}

export function useCrossModuleInsights() {
  const { selectedLocation, refreshTrigger } = useLaundryContext();
  
  const insightsQuery = useQuery<{
    maintenanceImpact: {
      totalCostsThisMonth: number;
      impactOnMargins: number;
      machinesAffectingRevenue: number;
      estimatedRevenueLoss: number;
      avgRepairCost: number;
    };
    utilityOptimization: {
      currentSpend: number;
      projectedSavings: number;
      savingsOpportunities: Array<{
        action: string;
        savings: number;
        difficulty: string;
      }>;
      pricingImpact: {
        suggestedIncrease: number;
        reason: string;
        projectedRevenueGain: number;
      };
    };
    competitorInsights: {
      avgCompetitorPrice: number;
      yourPrice: number;
      pricePosition: string;
      marketShareTrend: string;
      nearbyCompetitors: number;
      recommendations: Array<{
        action: string;
        impact: string;
        description: string;
      }>;
    };
    revenueFlows: {
      [key: string]: {
        percent: number;
        amount: number;
        trend: number;
      };
    };
    predictiveInsights: Array<{
      type: string;
      message: string;
      confidence: number;
    }>;
  }>({
    queryKey: ["/api/laundry/cross-module-insights", selectedLocation?.id, refreshTrigger],
    enabled: !!selectedLocation,
    staleTime: 60 * 1000,
  });

  return insightsQuery;
}

export interface MachineWebSocketUpdate {
  channel: 'laundry' | 'laundry_alert';
  locationId: string;
  type?: 'status_change' | 'alert' | 'telemetry' | 'maintenance';
  machineId?: string;
  data?: any;
  severity?: 'info' | 'warning' | 'critical';
  title?: string;
  message?: string;
  id?: string;
  timestamp: string;
}

export function useLaundryWebSocket(onUpdate?: (update: MachineWebSocketUpdate) => void) {
  const { selectedLocation, triggerRefresh } = useLaundryContext();
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<MachineWebSocketUpdate | null>(null);

  useEffect(() => {
    if (!selectedLocation) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/laundry`;
    
    let ws: WebSocket | null = null;
    let reconnectTimer: NodeJS.Timeout | null = null;
    let pingTimer: NodeJS.Timeout | null = null;

    const connect = () => {
      try {
        ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          console.log('[Laundry WS] Connected');
          setIsConnected(true);
          
          ws?.send(JSON.stringify({
            type: 'subscribe_laundry',
            locationId: selectedLocation.id,
          }));

          pingTimer = setInterval(() => {
            if (ws?.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'ping' }));
            }
          }, 30000);
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data) as MachineWebSocketUpdate;
            
            if (data.channel === 'laundry' || data.channel === 'laundry_alert') {
              setLastUpdate(data);
              onUpdate?.(data);

              if (data.type === 'status_change') {
                queryClient.invalidateQueries({ queryKey: ['/api/laundry/machines'] });
              } else if (data.type === 'alert' || data.channel === 'laundry_alert') {
                queryClient.invalidateQueries({ queryKey: ['/api/laundry/dashboard'] });
              } else if (data.type === 'maintenance') {
                queryClient.invalidateQueries({ queryKey: ['/api/laundry/maintenance'] });
              }
            }
          } catch (e) {
          }
        };

        ws.onclose = () => {
          console.log('[Laundry WS] Disconnected');
          setIsConnected(false);
          if (pingTimer) clearInterval(pingTimer);
          
          reconnectTimer = setTimeout(connect, 5000);
        };

        ws.onerror = (error) => {
          console.error('[Laundry WS] Error:', error);
        };
      } catch (e) {
        console.error('[Laundry WS] Connection failed:', e);
      }
    };

    connect();

    return () => {
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (pingTimer) clearInterval(pingTimer);
      if (ws) {
        ws.close();
      }
    };
  }, [selectedLocation?.id, onUpdate, queryClient]);

  return { isConnected, lastUpdate };
}
