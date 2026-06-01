import { createContext, useContext, useMemo } from "react";
import { useProfile } from "@/lib/hooks";
import { formatCurrency as _fmt } from "@/lib/utils";

interface CurrencyContextValue {
  currency: string;
  formatCurrency: (amount: number) => string;
}

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: "USD",
  formatCurrency: (n) => _fmt(n, "USD"),
});

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const { data: profile } = useProfile();
  const currency = profile?.currency ?? "USD";

  const value = useMemo<CurrencyContextValue>(
    () => ({
      currency,
      formatCurrency: (amount: number) => _fmt(amount, currency),
    }),
    [currency]
  );

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
