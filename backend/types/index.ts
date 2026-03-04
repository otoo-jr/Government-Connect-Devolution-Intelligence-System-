export type Language = "en" | "sw" | "luo" | "kikuyu" | "kisii" | "kalenjin" | "meru" | "luhya";

export type UserRole = "citizen" | "officer" | "admin" | "governor" | "super_admin";

export type RequestStatus = "open" | "in_progress" | "resolved" | "escalated" | "closed";

export type RequestPriority = "normal" | "high" | "emergency" | "low" | "urgent";

export type RequestChannel = "web" | "whatsapp" | "voice" | "app";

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

export type AIAction = "create_request" | "get_request_status" | "general_answer" | "escalate" | "ask_for_info";

export type RevenueSource = "parking" | "market_fees" | "licenses" | "permits" | "other";

export type IncidentType = "security" | "disaster" | "health" | "infrastructure";

export type IncidentSeverity = "low" | "medium" | "high";

export type IncidentSource = "citizen_report" | "system" | "imported_data";

export type RequestEventAction =
  | "created"
  | "status_changed"
  | "reassigned"
  | "comment_added"
  | "escalated";

export interface County {
  id: string;
  name: string;
  code: string;
  region?: string;
}

export interface Ward {
  id: string;
  name: string;
  countyId: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description: string;
  countyId: string;
}

export interface User {
  id: string;
  name: string;
  phone: string;
  email?: string;
  role: UserRole;
  departmentId?: string;
  countyId: string;
  preferredLanguage: Language;
  passwordHash?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Request {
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
  status: RequestStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface RequestEvent {
  id: string;
  requestId: string;
  actorId?: string;
  actionType: RequestEventAction;
  comment?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
}

export interface RevenueStats {
  id: string;
  date: Date;
  countyId: string;
  wardId?: string;
  source: RevenueSource;
  amount: number;
  createdAt: Date;
}

export interface Incident {
  id: string;
  date: Date;
  countyId: string;
  wardId: string;
  type: IncidentType;
  description: string;
  severity: IncidentSeverity;
  source: IncidentSource;
  createdAt: Date;
}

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

export type SectorType = 
  | "health"
  | "roads"
  | "water"
  | "electricity"
  | "garbage"
  | "education"
  | "security"
  | "agriculture"
  | "environment";

export type ReportType = "performance" | "incident" | "budget" | "progress" | "audit";

export type ReportStatus = "draft" | "submitted" | "approved" | "rejected";

export interface SectorData {
  id: string;
  sector: SectorType;
  countyId: string;
  wardId?: string;
  title: string;
  description: string;
  metrics: {
    key: string;
    value: number;
    unit: string;
    trend?: "up" | "down" | "stable";
  }[];
  issues: {
    description: string;
    severity: "low" | "medium" | "high" | "critical";
    status: "open" | "in_progress" | "resolved";
  }[];
  uploadedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface SectorReport {
  id: string;
  title: string;
  sector: SectorType;
  reportType: ReportType;
  countyId: string;
  wardId?: string;
  period: {
    start: Date;
    end: Date;
  };
  summary: string;
  findings: string[];
  recommendations: string[];
  status: ReportStatus;
  uploadedBy: string;
  createdAt: Date;
  updatedAt: Date;
}
