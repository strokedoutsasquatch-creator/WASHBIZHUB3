import { createContext, useContext, useState, ReactNode, useCallback } from "react";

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
}

export interface LaundryContextType {
  locations: SelectedLocation[];
  selectedLocation: SelectedLocation | null;
  setSelectedLocation: (location: SelectedLocation | null) => void;
  selectedMachine: SelectedMachine | null;
  setSelectedMachine: (machine: SelectedMachine | null) => void;
  dateRange: { start: Date; end: Date };
  setDateRange: (range: { start: Date; end: Date }) => void;
  viewMode: "overview" | "operations" | "maintenance" | "marketing" | "analytics";
  setViewMode: (mode: "overview" | "operations" | "maintenance" | "marketing" | "analytics") => void;
  refreshTrigger: number;
  triggerRefresh: () => void;
}

const defaultLocations: SelectedLocation[] = [
  { id: "loc-1", name: "Downtown Laundromat", address: "123 Main St, Chicago, IL", lat: 41.8781, lng: -87.6298 },
  { id: "loc-2", name: "Westside Wash", address: "456 Oak Ave, Chicago, IL", lat: 41.8819, lng: -87.6278 },
];

const LaundryContext = createContext<LaundryContextType | null>(null);

export function LaundryProvider({ children }: { children: ReactNode }) {
  const [locations] = useState<SelectedLocation[]>(defaultLocations);
  const [selectedLocation, setSelectedLocation] = useState<SelectedLocation | null>(defaultLocations[0]);
  const [selectedMachine, setSelectedMachine] = useState<SelectedMachine | null>(null);
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().setDate(new Date().getDate() - 30)),
    end: new Date()
  });
  const [viewMode, setViewMode] = useState<LaundryContextType["viewMode"]>("overview");
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const triggerRefresh = useCallback(() => {
    setRefreshTrigger(prev => prev + 1);
  }, []);

  return (
    <LaundryContext.Provider
      value={{
        locations,
        selectedLocation,
        setSelectedLocation,
        selectedMachine,
        setSelectedMachine,
        dateRange,
        setDateRange,
        viewMode,
        setViewMode,
        refreshTrigger,
        triggerRefresh,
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
