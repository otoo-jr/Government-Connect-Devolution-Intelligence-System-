
import type { AIResponse, County, ServiceRequest, AnomalyResult } from "./api-types";
import { COUNTIES } from "@/constants/counties";

const getBaseUrl = (): string | null => {
  const url = process.env.EXPO_PUBLIC_RORK_API_BASE_URL;
  if (!url) {
    return null;
  }
  return url;
};

function reviveDates(obj: unknown): unknown {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === 'string') {
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(obj)) {
      return obj;
    }
    return obj;
  }
  if (Array.isArray(obj)) return obj.map(reviveDates);
  if (typeof obj === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
      result[key] = reviveDates(value);
    }
    return result;
  }
  return obj;
}

function extractResult(data: unknown): unknown {
  const d = data as Record<string, unknown> | undefined;
  if (d?.result) {
    const result = d.result as Record<string, unknown>;
    if (result?.data) {
      const resultData = result.data as Record<string, unknown>;
      if (resultData?.json !== undefined) {
        return reviveDates(resultData.json);
      }
      return reviveDates(resultData);
    }
  }
  return reviveDates(d);
}

async function trpcCall<T>(path: string, type: "query" | "mutation", input?: unknown): Promise<T> {
  const baseUrl = getBaseUrl();
  if (!baseUrl) {
    throw new Error("API not configured");
  }

  let url = `${baseUrl}/api/trpc/${path}`;

  if (type === "query") {
    if (input !== undefined && input !== null) {
      const queryInput = { json: input };
      const encodedInput = encodeURIComponent(JSON.stringify(queryInput));
      url = `${url}?input=${encodedInput}`;
    }
  }

  const body = type === "mutation" ? JSON.stringify({ json: input ?? null }) : undefined;

  try {
    console.log(`[API] ${type} ${path}`);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(url, {
      method: type === "mutation" ? "POST" : "GET",
      headers: {
        "Content-Type": "application/json",
      },
      body,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    console.log(`[API] ${path} success`);

    return extractResult(data) as T;
  } catch (error) {
    throw error;
  }
}

function generateMockAnalytics(countyId: string) {
  const departments = [
    { department: "Revenue", total: 45, open: 12, resolved: 33 },
    { department: "Environment", total: 38, open: 8, resolved: 30 },
    { department: "Public Works / Roads", total: 52, open: 15, resolved: 37 },
    { department: "Water & Sanitation", total: 28, open: 6, resolved: 22 },
    { department: "Health", total: 35, open: 10, resolved: 25 },
  ];

  const total = departments.reduce((s, d) => s + d.total, 0);
  const open = departments.reduce((s, d) => s + d.open, 0);
  const resolved = departments.reduce((s, d) => s + d.resolved, 0);

  return {
    countyId,
    requests: {
      total,
      open,
      in_progress: Math.floor(open * 0.4),
      resolved,
      by_department: departments,
    },
    averageResolutionTime: 3.2,
  };
}

function generateMockBacklog(countyId: string) {
  return {
    departments: [
      {
        department: "Public Works / Roads",
        risk_level: "high",
        open_requests: 26,
        avg_age_hours: 192,
        breach_rate_percent: 35,
        oldest_case_hours: 480,
      },
      {
        department: "Environment",
        risk_level: "medium",
        open_requests: 18,
        avg_age_hours: 96,
        breach_rate_percent: 15,
        oldest_case_hours: 240,
      },
    ],
    total_requests: 44,
    departments_at_risk: 2,
    summary: `${countyId}: 2 departments showing backlog risks`,
  };
}

function generateMockRevenueAnomalies(countyId: string) {
  return {
    anomalies: [
      {
        type: "Revenue Drop",
        severity: "high" as const,
        description: "Parking revenue dropped 25% below expected baseline",
        affectedArea: "CBD Zone",
        recommendation: "Investigate collection agents and verify M-Pesa logs",
        source: "Parking Fees",
        expected: 850000,
        amount: 637500,
        deviation_percent: -25,
        date: new Date().toISOString(),
      },
      {
        type: "Collection Gap",
        severity: "medium" as const,
        description: "Market fees showing 15% gap between expected and actual",
        affectedArea: "Main Market",
        recommendation: "Audit market fee collection and agent activity",
        source: "Market Fees",
        expected: 450000,
        amount: 382500,
        deviation_percent: -15,
        date: new Date().toISOString(),
      },
    ],
    anomaly_count: 2,
    summary: "2 revenue anomalies detected requiring investigation",
  };
}

async function safeTrpcCall<T>(path: string, type: "query" | "mutation", input?: unknown, fallback?: T): Promise<T> {
  try {
    return await trpcCall<T>(path, type, input);
  } catch {
    if (fallback !== undefined) {
      return fallback;
    }
    throw new Error(`API call failed: ${path}`);
  }
}

export const api = {
  ai: {
    understand: async (input: {
      text: string;
      channel: string;
      conversationHistory?: { role: "user" | "assistant"; content: string }[];
      citizen?: { id?: string; phone: string };
      context?: {
        preferred_language?: string;
        county_id?: string;
        location_hint?: string;
        pending_action?: { type: string; collected_data?: Record<string, any> };
      };
    }): Promise<AIResponse> => {
      return trpcCall<AIResponse>("ai.understand", "mutation", input);
    },
    reply: async (input: {
      text: string;
      channel: string;
      conversationHistory?: { role: "user" | "assistant"; content: string }[];
      citizen?: { id?: string; phone: string };
      context?: {
        preferred_language?: string;
        county_id?: string;
        location_hint?: string;
        pending_action?: { type: string; collected_data?: Record<string, any> };
      };
    }): Promise<AIResponse & { case_number?: string; request_id?: string }> => {
      return trpcCall<AIResponse & { case_number?: string; request_id?: string }>("ai.reply", "mutation", input);
    },
  },
  counties: {
    list: async (): Promise<County[]> => {
      const localCounties = COUNTIES.map(c => ({ id: c.id, name: c.name, code: c.code, region: c.region }));
      return safeTrpcCall<County[]>("counties.list", "query", undefined, localCounties);
    },
  },
  requests: {
    list: async (input?: { countyId?: string; status?: string; citizenId?: string; citizenPhone?: string; limit?: number; offset?: number }): Promise<{ requests: ServiceRequest[]; total: number; offset: number; limit: number }> => {
      const emptyResult = { requests: [] as ServiceRequest[], total: 0, offset: 0, limit: 20 };
      return safeTrpcCall<{ requests: ServiceRequest[]; total: number; offset: number; limit: number }>("requests.list", "query", input ?? {}, emptyResult);
    },
  },
  analytics: {
    getCountyStats: async (input: { countyId: string; startDate?: string; endDate?: string }): Promise<any> => {
      return safeTrpcCall<any>("analytics.overview", "query", input, generateMockAnalytics(input.countyId));
    },
  },
  anomalyDetection: {
    detectBacklog: async (input: { countyId: string }): Promise<{ departments: unknown[]; anomalies?: unknown[]; total_requests?: number; departments_at_risk?: number; summary?: string }> => {
      return safeTrpcCall<{ departments: unknown[]; anomalies?: unknown[]; total_requests?: number; departments_at_risk?: number; summary?: string }>(
        "anomalyDetection.requestBacklogAnomalies", "query", input, generateMockBacklog(input.countyId)
      );
    },
    detectRevenueLeakage: async (input: { countyId: string }): Promise<{ anomalies: AnomalyResult[]; anomaly_count?: number; summary?: string }> => {
      return safeTrpcCall<{ anomalies: AnomalyResult[]; anomaly_count?: number; summary?: string }>(
        "anomalyDetection.revenueAnomalies", "query", input, generateMockRevenueAnomalies(input.countyId) as any
      );
    },
  },
};
