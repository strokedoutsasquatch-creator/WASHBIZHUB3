import { createContext, useContext, useEffect, ReactNode } from "react";

// Single theme mode - always light
// Dark mode removed for visual consistency across all pages
type Theme = "light";

interface ThemeContextType {
  theme: Theme;
  effectiveTheme: "light";
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Always light mode - no toggle, no dark mode
  const theme: Theme = "light";
  const effectiveTheme = "light";

  useEffect(() => {
    const root = document.documentElement;
    // Remove dark class to ensure light mode
    root.classList.remove("dark");
    // Clear any stored theme preference
    localStorage.removeItem("washbizhub-theme");
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, effectiveTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
}
