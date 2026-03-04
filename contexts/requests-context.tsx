import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import createContextHook from "@nkzw/create-context-hook";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { normalizePhone } from "@/lib/phone";

const getApiBaseUrl = (): string | null => {
  return process.env.EXPO_PUBLIC_RORK_API_BASE_URL || null;
};

async function sendSmsTrpc(path: string, input: Record<string, unknown>): Promise<void> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    console.warn("[RequestsContext] No API base URL configured, skipping SMS");
    return;
  }
  const url = `${baseUrl}/api/trpc/${path}`;
  console.log(`[RequestsContext] Calling tRPC SMS: POST ${url}`);
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ json: input }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    const text = await res.text();
    console.log(`[RequestsContext] SMS tRPC ${path} status=${res.status} body=${text.substring(0, 300)}`);
    if (!res.ok) {
      console.error(`[RequestsContext] SMS tRPC error ${res.status}: ${text.substring(0, 200)}`);
    }
  } catch (err: any) {
    console.error(`[RequestsContext] SMS tRPC call failed (non-blocking): ${err?.message}`);
  }
}

export interface ServiceRequest {
  id: string;
  caseNumber: string;
  citizenId?: string;
  citizenPhone?: string;
  channel: "web" | "whatsapp" | "voice" | "app";
  language: string;
  intent: string;
  title?: string;
  summary: string;
  description: string;
  category: string;
  countyId: string;
  countyName?: string;
  wardId?: string;
  locationText?: string;
  location?: string;
  priority: "low" | "normal" | "high" | "urgent" | "emergency";
  status: "open" | "in_progress" | "resolved" | "escalated" | "closed" | "pending";
  urgency?: string;
  createdAt: string;
  updatedAt: string;
  entities?: Record<string, any>;
}

const STORAGE_KEY = "government_connect_requests";

export const [RequestsProvider, useRequests] = createContextHook(() => {
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<number>(Date.now());

  const loadRequests = useCallback(async () => {
    try {
      console.log("[RequestsContext] Loading requests from storage...");
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        console.log("[RequestsContext] Loaded requests:", parsed.length);
        setRequests(parsed);
      }
    } catch (error) {
      console.error("[RequestsContext] Error loading requests:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const saveRequests = useCallback(async (newRequests: ServiceRequest[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newRequests));
      console.log("[RequestsContext] Saved requests:", newRequests.length);
    } catch (error) {
      console.error("[RequestsContext] Error saving requests:", error);
    }
  }, []);

  const generateCaseNumber = useCallback(() => {
    const year = new Date().getFullYear();
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 4).toUpperCase();
    return `GC-${year}-${timestamp}${random}`;
  }, []);

  const addRequest = useCallback(async (request: Omit<ServiceRequest, "id" | "caseNumber" | "createdAt" | "updatedAt">) => {
    const now = new Date().toISOString();
    const newRequest: ServiceRequest = {
      ...request,
      id: `REQ-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      caseNumber: generateCaseNumber(),
      createdAt: now,
      updatedAt: now,
    };

    console.log("[RequestsContext] Adding request:", newRequest.caseNumber);
    
    setRequests(prev => {
      const updated = [newRequest, ...prev];
      saveRequests(updated);
      return updated;
    });

    setLastUpdate(Date.now());

    if (newRequest.citizenPhone) {
      const phone = normalizePhone(newRequest.citizenPhone);
      const serviceType = newRequest.category || newRequest.intent || "Service Request";
      console.log("[RequestsContext] Auto-sending SMS via tRPC for new request:", newRequest.caseNumber, "to", phone);
      sendSmsTrpc("sms.sendRequestCreated", {
        phone,
        caseNumber: newRequest.caseNumber,
        serviceType,
        language: newRequest.language || "en",
        userId: newRequest.citizenId,
        requestId: newRequest.id,
      }).catch((err) => console.error("[RequestsContext] SMS send failed (non-blocking):", err));
    }

    return newRequest;
  }, [generateCaseNumber, saveRequests]);

  const requestsRef = useRef(requests);
  requestsRef.current = requests;

  const updateRequest = useCallback(async (id: string, updates: Partial<ServiceRequest>) => {
    console.log("[RequestsContext] Updating request:", id);

    const existing = requestsRef.current.find(r => r.id === id);
    const oldStatus = existing?.status;
    const newStatus = updates.status;
    
    setRequests(prev => {
      const updated = prev.map(req => 
        req.id === id 
          ? { ...req, ...updates, updatedAt: new Date().toISOString() }
          : req
      );
      saveRequests(updated);
      return updated;
    });

    setLastUpdate(Date.now());

    if (newStatus && newStatus !== oldStatus && existing?.citizenPhone) {
      const phone = normalizePhone(existing.citizenPhone);
      console.log("[RequestsContext] Auto-sending status update SMS via tRPC:", existing.caseNumber, newStatus, "to", phone);
      sendSmsTrpc("sms.sendStatusUpdate", {
        phone,
        caseNumber: existing.caseNumber,
        newStatus,
        language: existing.language || "en",
        userId: existing.citizenId,
        requestId: existing.id,
      }).catch((err) => console.error("[RequestsContext] Status SMS failed (non-blocking):", err));
    }
  }, [saveRequests]);

  const getRequestById = useCallback((id: string) => {
    return requests.find(r => r.id === id);
  }, [requests]);

  const getRequestByCaseNumber = useCallback((caseNumber: string) => {
    return requests.find(r => r.caseNumber.toLowerCase() === caseNumber.toLowerCase());
  }, [requests]);

  const refreshRequests = useCallback(() => {
    setLastUpdate(Date.now());
    loadRequests();
  }, [loadRequests]);

  const stats = useMemo(() => {
    const total = requests.length;
    const open = requests.filter(r => r.status === "open" || r.status === "pending").length;
    const inProgress = requests.filter(r => r.status === "in_progress").length;
    const resolved = requests.filter(r => r.status === "resolved" || r.status === "closed").length;
    const active = open + inProgress;

    return { total, open, inProgress, resolved, active };
  }, [requests]);

  return {
    requests,
    isLoading,
    lastUpdate,
    stats,
    addRequest,
    updateRequest,
    getRequestById,
    getRequestByCaseNumber,
    refreshRequests,
    generateCaseNumber,
  };
});

export function useFilteredRequests(filters: {
  citizenId?: string;
  status?: string;
  countyId?: string;
  limit?: number;
}) {
  const { requests } = useRequests();

  return useMemo(() => {
    let filtered = [...requests];

    if (filters.citizenId) {
      filtered = filtered.filter(r => r.citizenId === filters.citizenId);
    }

    if (filters.status) {
      filtered = filtered.filter(r => r.status === filters.status);
    }

    if (filters.countyId) {
      filtered = filtered.filter(r => r.countyId === filters.countyId);
    }

    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    if (filters.limit) {
      filtered = filtered.slice(0, filters.limit);
    }

    return filtered;
  }, [requests, filters.citizenId, filters.status, filters.countyId, filters.limit]);
}
