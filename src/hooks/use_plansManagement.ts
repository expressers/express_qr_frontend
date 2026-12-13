import { useCallback, useEffect, useState } from "react";
import { plansManagementService, type PlansCatalog } from "@/service/api";

const EMPTY: PlansCatalog = { plans: [], suggestedCurrency: "AOA", country: null, annualSavingsPercent: 0, onlinePayments: false, transferPayments: false };

/** Planos públicos (GET /api/plans) com preços, promoções, moeda sugerida e pagamentos online. */
function usePlanManagement() {
  const [catalog, setCatalog] = useState<PlansCatalog>(EMPTY);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const getPlans = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      setCatalog(await plansManagementService.getCatalog());
    } catch (err) {
      setError(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    getPlans();
  }, [getPlans]);

  return { data: catalog.plans, catalog, isLoading, error, refetch: getPlans };
}

export { usePlanManagement };
