// Frontend-only API type definitions
// These mirror the backend types without importing backend files

export type Language = "en" | "sw" | "luo" | "kikuyu" | "kisii" | "kalenjin" | "meru" | "luhya";

export type RequestIntent =
  | "pay_parking"
  | "pay_market_fee"
  | "business_license"
  | "report_garbage"
  | "report_street_light"
  | "report_road"
  | "report_water"
  | "health_service"
  | "bursary_scholarship"
  | "security_issue"
  | "noise_complaint"
  | "track_case"
  | "general_info"
  | "emergency"
  | "corruption_report";

export type RequestPriority = "normal" | "high" | "emergency" | "low" | "urgent";

export type RequestChannel = "web" | "whatsapp" | "voice" | "app";

export type AIAction = "create_request" | "get_request_status" | "general_answer" | "escalate" | "ask_for_info";

export interface AIEntities {
  location?: string;
  ward?: string;
  county?: string;
  issue_type?: string;
  duration_days?: number;
  case_id?: string;
  urgency?: "normal" | "high" | "emergency";
  plate_number?: string;
  parking_duration?: string;
  parking_zone?: string;
  amount?: number;
}

export interface AIResponse {
  language: Language;
  intent: RequestIntent;
  entities: AIEntities;
  department: string;
  priority: RequestPriority;
  action: AIAction;
  request_payload?: {
    summary: string;
    category: string;
    channel: RequestChannel;
  };
  response_text: string;
  pending_action?: {
    type: string;
    collected_data?: Record<string, any>;
    missing_fields?: string[];
  };
  case_number?: string;
  request_id?: string;
}

export interface County {
  id: string;
  name: string;
  code: string;
  region?: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description: string;
  countyId: string;
}

export interface ServiceRequest {
  id: string;
  caseNumber: string;
  citizenId?: string;
  citizenPhone: string;
  channel: RequestChannel;
  language: Language;
  intent: RequestIntent;
  summary: string;
  description?: string;
  category: string;
  departmentId: string;
  countyId: string;
  wardId?: string;
  locationText?: string;
  priority: RequestPriority;
  status: "open" | "in_progress" | "resolved" | "escalated" | "closed";
  createdAt: string;
  updatedAt: string;
}

export interface CountyAnalytics {
  totalRequests: number;
  openRequests: number;
  resolvedRequests: number;
  averageResolutionTime: number;
  departmentBreakdown: { name: string; count: number }[];
}

export interface AnomalyResult {
  type: string;
  severity: "low" | "medium" | "high" | "critical";
  description: string;
  affectedArea: string;
  recommendation: string;
}
