import { RequestIntent } from "../types";

const INTENT_TO_DEPARTMENT: Record<RequestIntent, string> = {
  pay_parking: "Revenue",
  pay_market_fee: "Revenue",
  business_license: "Revenue",
  report_garbage: "Environment",
  noise_complaint: "Environment",
  report_street_light: "Public Works / Roads",
  report_road: "Public Works / Roads",
  report_water: "Water & Sanitation",
  health_service: "Health",
  bursary_scholarship: "Education & Social Services",
  security_issue: "Security / Inspectorate",
  corruption_report: "Security / Inspectorate",
  emergency: "Disaster Management",
  general_info: "Helpdesk / System",
  track_case: "Helpdesk / System",
};

export function routeToDepartment(intent: RequestIntent): string {
  return INTENT_TO_DEPARTMENT[intent] || "Helpdesk / System";
}
