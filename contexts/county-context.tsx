import createContextHook from "@nkzw/create-context-hook";
import { useState, useCallback, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "./auth-context";
import { api } from "@/lib/trpc";
import { COUNTIES } from "@/constants/counties";

export const [CountyContext, useCounty] = createContextHook(() => {
  const { user } = useAuth();
  const [selectedCountyId, setSelectedCountyId] = useState<string>("CNT-047");
  const [initialized, setInitialized] = useState(false);
  const loggedRef = useRef(false);

  useEffect(() => {
    if (user?.countyId && !initialized) {
      console.log("[County] Setting user's county:", user.countyId);
      setSelectedCountyId(user.countyId);
      setInitialized(true);
    }
  }, [user?.countyId, initialized]);

  const countiesQuery = useQuery({
    queryKey: ["counties"],
    queryFn: () => api.counties.list(),
    retry: false,
    staleTime: 1000 * 60 * 60,
    placeholderData: COUNTIES.map(c => ({ id: c.id, name: c.name, code: c.code, region: c.region })),
  });

  const selectCounty = useCallback((countyId: string) => {
    console.log("[County] County selected:", countyId);
    setSelectedCountyId(countyId);
  }, []);

  const allCounties = countiesQuery.data || COUNTIES;
  const selectedCounty = allCounties.find((c: { id: string }) => c.id === selectedCountyId);

  if (!loggedRef.current) {
    loggedRef.current = true;
    console.log("[County] Initialized with", allCounties.length, "counties");
  }

  return {
    selectedCountyId,
    selectedCounty,
    selectCounty,
    counties: allCounties,
    isLoading: countiesQuery.isLoading,
  };
});
