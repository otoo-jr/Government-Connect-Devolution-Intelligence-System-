import { AIEntities } from "../types";

const LOCATION_KEYWORDS = [
  "pipeline",
  "embakasi",
  "umoja",
  "cbd",
  "westlands",
  "kibera",
  "mathare",
  "kawangware",
  "kasarani",
  "langata",
  "dagoretti",
  "roysambu",
  "ruaraka",
  "makadara",
  "kamukunji",
  "starehe",
];

const DURATION_PATTERNS = [
  { pattern: /(\d+)\s*(day|days|siku)/i, multiplier: 1 },
  { pattern: /(\d+)\s*(week|weeks|wiki|juma)/i, multiplier: 7 },
  { pattern: /(\d+)\s*(month|months|mwezi|miezi)/i, multiplier: 30 },
];

const CASE_ID_PATTERN = /GC-\d{4}-\d{4}/i;

export function extractEntities(text: string, intent: string): AIEntities {
  const normalizedText = text.toLowerCase();
  const entities: AIEntities = {
    urgency: "normal",
  };

  for (const location of LOCATION_KEYWORDS) {
    if (normalizedText.includes(location)) {
      entities.location = location.charAt(0).toUpperCase() + location.slice(1);
      break;
    }
  }

  for (const { pattern, multiplier } of DURATION_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      entities.duration_days = parseInt(match[1]) * multiplier;
      break;
    }
  }

  const caseIdMatch = text.match(CASE_ID_PATTERN);
  if (caseIdMatch) {
    entities.case_id = caseIdMatch[0];
  }

  const urgencyKeywords = ["emergency", "dharura", "urgent", "haraka", "danger", "hatari"];
  if (urgencyKeywords.some((kw) => normalizedText.includes(kw))) {
    entities.urgency = "emergency";
  }

  const highPriorityKeywords = ["high", "juu", "kubwa", "serious", "mkubwa"];
  if (highPriorityKeywords.some((kw) => normalizedText.includes(kw))) {
    entities.urgency = "high";
  }

  if (intent.includes("garbage")) {
    entities.issue_type = "uncollected_garbage";
  } else if (intent.includes("street_light")) {
    entities.issue_type = "broken_streetlight";
  } else if (intent.includes("road")) {
    entities.issue_type = "road_damage";
  } else if (intent.includes("water")) {
    entities.issue_type = "water_issue";
  }

  return entities;
}
