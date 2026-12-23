import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type ThemeMode = "light" | "dark";

type ThemeContextType = {
  themeMode: ThemeMode;
  isDark: boolean;
  toggleTheme: (checked: boolean) => void;
};

const ThemeContext = createContext<ThemeContextType | null>(null);

type Props = {
  children: ReactNode;
};

export function ThemeProvider({ children }: Props) {
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    return (localStorage.getItem("theme") as ThemeMode) ?? "light";
  });

  const value = useMemo(
    () => ({
      themeMode,
      isDark: themeMode === "dark",
      toggleTheme: (checked: boolean) =>
        setThemeMode(checked ? "dark" : "light"),
    }),
    [themeMode],
  );
  useEffect(() => {
    localStorage.setItem("theme", themeMode);
  }, [themeMode]);
  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }

  return context;
}
