import { RequestIntent } from "../types";

const INTENT_KEYWORDS: Record<RequestIntent, string[]> = {
  pay_parking: [
    "parking", "park", "paka", "ushuru wa gari", "kushughulikia parking", 
    "kulipa parking", "lipa parking", "pay parking", "chulo paka", 
    "kuriha parking", "gokerera parking", "etura", "khulipa parking"
  ],
  pay_market_fee: [
    "market", "soko", "market fee", "ushuru wa soko", "kulipa soko",
    "pay market", "lipa soko", "fees soko", "ada ya soko"
  ],
  business_license: [
    "license", "leseni", "business", "biashara", "permit", "ruhusa", "kibali",
    "license ya biashara", "business permit", "trading license"
  ],
  report_garbage: [
    "garbage", "trash", "taka", "takataka", "waste", "uchafu",
    "kuchukuliwa", "uncollected", "ripoti taka", "report garbage",
    "yugi", "chandruok mar yugi", "cukura", "oroba", "obulafu",
    "ripoto takataka", "kuriporta taka", "korisia taka"
  ],
  report_street_light: [
    "street light", "taa", "lighting", "mwanga", "light", "taa za barabara",
    "lights", "streetlight", "wang", "taa za njiani"
  ],
  report_road: [
    "road", "barabara", "pothole", "shimo", "repair", "tengeneza",
    "yore", "njira", "ebisarara", "oret", "muren",
    "ripoti barabara", "road damage", "bad road"
  ],
  report_water: [
    "water", "maji", "pipe", "bomba", "supply", "usambazaji",
    "pi", "mai", "amache", "pik", "no water", "hakuna maji"
  ],
  health_service: [
    "health", "afya", "hospital", "hospitali", "clinic", "kliniki",
    "doctor", "daktari", "medical", "dispensary"
  ],
  bursary_scholarship: [
    "bursary", "scholarship", "elimu", "school", "shule", "fees", "ada",
    "school fees", "education", "bursary application"
  ],
  security_issue: [
    "security", "usalama", "police", "polisi", "crime", "uhalifu",
    "theft", "wizi", "danger", "hatari", "insecurity", "unsafe",
    "stolen", "robbery", "attack"
  ],
  noise_complaint: [
    "noise", "kelele", "loud", "sauti", "disturb", "usumbufu",
    "noisy", "disturbing", "too loud"
  ],
  track_case: [
    "track", "status", "hali", "case", "kesi", "number", "nambari", "GC-",
    "my request", "ombi langu", "check status", "follow up"
  ],
  general_info: [
    "info", "information", "habari", "taarifa", "help", "saidia",
    "hi", "hello", "jambo", "mambo", "vipi", "hujambo", "oyawore",
    "misawa", "wega", "mbuya", "kong'alal", "mwayaya"
  ],
  emergency: [
    "emergency", "dharura", "urgent", "haraka", "fire", "moto",
    "accident", "ajali", "flood", "mafuriko", "help now", "serious"
  ],
  corruption_report: [
    "corruption", "rushwa", "bribe", "hongo", "fraud", "udanganyifu",
    "corrupt", "report corruption"
  ],
};

export function classifyIntent(text: string): RequestIntent {
  const normalizedText = text.toLowerCase();
  const scores: Partial<Record<RequestIntent, number>> = {};

  for (const [intent, keywords] of Object.entries(INTENT_KEYWORDS)) {
    let score = 0;
    for (const keyword of keywords) {
      if (normalizedText.includes(keyword.toLowerCase())) {
        score++;
      }
    }
    if (score > 0) {
      scores[intent as RequestIntent] = score;
    }
  }

  if (Object.keys(scores).length === 0) {
    return "general_info";
  }

  const sortedIntents = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  return sortedIntents[0][0] as RequestIntent;
}
