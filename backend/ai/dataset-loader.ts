import { Language, RequestIntent } from "../types";

function safeParseCSVRow(row: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < row.length; i++) {
    const char = row[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  fields.push(current.trim());
  return fields;
}

function validateCSVHeaders(headers: string[], requiredHeaders: string[]): boolean {
  try {
    const headerSet = new Set(headers.map(h => h.toLowerCase().trim()));
    return requiredHeaders.every(rh => headerSet.has(rh.toLowerCase()));
  } catch (error) {
    console.error('[DatasetLoader] Header validation error:', error);
    return false;
  }
}

export function safeLoadCSVData<T>(csvContent: string, requiredHeaders: string[], parser: (row: string[]) => T | null): T[] {
  try {
    if (!csvContent || typeof csvContent !== 'string') {
      console.warn('[DatasetLoader] Invalid CSV content, skipping');
      return [];
    }

    const lines = csvContent.split('\n').filter(line => line.trim().length > 0);
    if (lines.length < 2) {
      console.warn('[DatasetLoader] CSV has no data rows, skipping');
      return [];
    }

    const headers = safeParseCSVRow(lines[0]);
    if (!validateCSVHeaders(headers, requiredHeaders)) {
      console.warn('[DatasetLoader] CSV headers do not match required headers, skipping');
      console.warn('[DatasetLoader] Expected:', requiredHeaders.join(', '));
      console.warn('[DatasetLoader] Got:', headers.join(', '));
      return [];
    }

    const results: T[] = [];
    for (let i = 1; i < lines.length; i++) {
      try {
        const row = safeParseCSVRow(lines[i]);
        if (row.length < 2) continue;
        const parsed = parser(row);
        if (parsed) results.push(parsed);
      } catch (rowError) {
        console.warn(`[DatasetLoader] Skipping malformed row ${i}:`, rowError);
        continue;
      }
    }

    console.log(`[DatasetLoader] Successfully loaded ${results.length} records`);
    return results;
  } catch (error) {
    console.error('[DatasetLoader] Failed to load CSV data:', error);
    return [];
  }
}

export interface ServiceCatalogEntry {
  service_id: string;
  county: string;
  department: string;
  service_name: string;
  service_category: string;
  description: string;
  required_documents: string;
  fee_ksh: number;
  processing_days: number;
  channel_available: string;
  status: string;
}

export interface SLARule {
  sla_id: string;
  service_category: string;
  priority: string;
  response_time_hours: number;
  resolution_time_hours: number;
  escalation_level_1_hours: number;
  escalation_level_2_hours: number;
  escalation_level_3_hours: number;
  auto_escalate: boolean;
  notification_channel: string;
  department_responsible: string;
}

export interface RevenueTariff {
  tariff_id: string;
  county: string;
  revenue_type: string;
  sub_category: string;
  zone: string;
  unit: string;
  rate_ksh: string;
  penalty_rate_percent: number;
  grace_period_days: number;
  exemptions: string;
  effective_date: string;
  status: string;
}

export interface IntentTrainingPhrase {
  phrase_id: string;
  language: Language;
  phrase: string;
  intent: RequestIntent;
  service_id: string;
  confidence_weight: number;
  source: string;
}

export interface KnowledgeBaseEntry {
  kb_id: string;
  category: string;
  topic: string;
  question: string;
  answer_en: string;
  answer_sw: string;
  answer_luo: string;
  keywords: string;
  department: string;
  last_updated: string;
}

export interface WardBoundary {
  ward_id: string;
  county_code: string;
  county_name: string;
  sub_county: string;
  ward_name: string;
  ward_code: string;
  population_2019: number;
  area_sq_km: number;
  headquarters: string;
  latitude: number;
  longitude: number;
}

export interface HistoricalCase {
  case_id: string;
  county: string;
  ward: string;
  department: string;
  service_type: string;
  category: string;
  intent: RequestIntent;
  channel: string;
  language: Language;
  priority: string;
  status: string;
  created_at: string;
  resolution_time_hours: number;
  satisfaction_score: number;
}

const serviceCatalog: ServiceCatalogEntry[] = [
  { service_id: "SVC001", county: "All", department: "Revenue", service_name: "Daily Parking", service_category: "Parking", description: "Daily parking fee payment", required_documents: "Vehicle registration", fee_ksh: 200, processing_days: 0, channel_available: "mobile_app|ussd|whatsapp", status: "active" },
  { service_id: "SVC002", county: "All", department: "Revenue", service_name: "Monthly Parking", service_category: "Parking", description: "Monthly parking permit", required_documents: "Vehicle registration|ID copy", fee_ksh: 5000, processing_days: 1, channel_available: "mobile_app|bank", status: "active" },
  { service_id: "SVC003", county: "All", department: "Revenue", service_name: "Market Stall Daily", service_category: "Market Fee", description: "Daily market stall fee", required_documents: "None", fee_ksh: 100, processing_days: 0, channel_available: "mobile_app|ussd|cash", status: "active" },
  { service_id: "SVC004", county: "All", department: "Revenue", service_name: "Market Stall Monthly", service_category: "Market Fee", description: "Monthly market stall allocation", required_documents: "ID copy|Application form", fee_ksh: 2500, processing_days: 3, channel_available: "mobile_app|office", status: "active" },
  { service_id: "SVC005", county: "All", department: "Revenue", service_name: "Single Business Permit", service_category: "Business License", description: "Annual business permit", required_documents: "ID copy|KRA PIN|Business registration", fee_ksh: 15000, processing_days: 7, channel_available: "mobile_app|office", status: "active" },
  { service_id: "SVC009", county: "All", department: "Environment", service_name: "Garbage Collection", service_category: "Waste Management", description: "Report uncollected garbage", required_documents: "None", fee_ksh: 0, processing_days: 1, channel_available: "mobile_app|whatsapp|ussd", status: "active" },
  { service_id: "SVC011", county: "All", department: "Public Works", service_name: "Pothole Report", service_category: "Road Maintenance", description: "Report road potholes", required_documents: "Location|Photo", fee_ksh: 0, processing_days: 3, channel_available: "mobile_app|whatsapp", status: "active" },
  { service_id: "SVC012", county: "All", department: "Public Works", service_name: "Street Light Repair", service_category: "Infrastructure", description: "Report faulty street lights", required_documents: "Location|Pole number", fee_ksh: 0, processing_days: 2, channel_available: "mobile_app|whatsapp|ussd", status: "active" },
  { service_id: "SVC014", county: "All", department: "Water", service_name: "Water Supply Issue", service_category: "Water Services", description: "Report no water supply", required_documents: "Account number|Location", fee_ksh: 0, processing_days: 1, channel_available: "mobile_app|whatsapp|voice", status: "active" },
  { service_id: "SVC019", county: "All", department: "Health", service_name: "Ambulance Request", service_category: "Emergency", description: "Request emergency ambulance", required_documents: "Location|Patient details", fee_ksh: 0, processing_days: 0, channel_available: "voice|mobile_app", status: "active" },
  { service_id: "SVC020", county: "All", department: "Education", service_name: "Bursary Application", service_category: "Education", description: "Apply for education bursary", required_documents: "School admission|ID|Results", fee_ksh: 0, processing_days: 30, channel_available: "office|mobile_app", status: "active" },
  { service_id: "SVC021", county: "All", department: "Security", service_name: "Crime Report", service_category: "Security", description: "Report criminal activity", required_documents: "Location|Details", fee_ksh: 0, processing_days: 0, channel_available: "voice|mobile_app", status: "active" },
  { service_id: "SVC022", county: "All", department: "Security", service_name: "Corruption Report", service_category: "Anti-Corruption", description: "Report corruption cases", required_documents: "Evidence|Details", fee_ksh: 0, processing_days: 2, channel_available: "mobile_app|voice", status: "active" },
];

const intentTrainingData: IntentTrainingPhrase[] = [
  // Parking intents
  { phrase_id: "INT001", language: "en", phrase: "i want to pay for parking", intent: "pay_parking", service_id: "SVC001", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT002", language: "en", phrase: "pay my parking fee", intent: "pay_parking", service_id: "SVC001", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT003", language: "en", phrase: "parking payment", intent: "pay_parking", service_id: "SVC001", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT006", language: "sw", phrase: "nataka kulipa parking", intent: "pay_parking", service_id: "SVC001", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT007", language: "sw", phrase: "lipa maegesho", intent: "pay_parking", service_id: "SVC001", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT010", language: "luo", phrase: "adwaro chulo parking", intent: "pay_parking", service_id: "SVC001", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT011", language: "luo", phrase: "chulo gari", intent: "pay_parking", service_id: "SVC001", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT013", language: "kikuyu", phrase: "ndeenda kuriha parking", intent: "pay_parking", service_id: "SVC001", confidence_weight: 1.0, source: "manual" },
  
  // Market fee intents
  { phrase_id: "INT015", language: "en", phrase: "pay market fees", intent: "pay_market_fee", service_id: "SVC003", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT018", language: "sw", phrase: "lipa soko", intent: "pay_market_fee", service_id: "SVC003", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT021", language: "luo", phrase: "chulo soko", intent: "pay_market_fee", service_id: "SVC003", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT023", language: "kikuyu", phrase: "riha thoko", intent: "pay_market_fee", service_id: "SVC003", confidence_weight: 1.0, source: "manual" },
  
  // Business license intents
  { phrase_id: "INT024", language: "en", phrase: "i need a business license", intent: "business_license", service_id: "SVC005", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT027", language: "sw", phrase: "nataka leseni ya biashara", intent: "business_license", service_id: "SVC005", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT029", language: "luo", phrase: "adwaro licence mar ohala", intent: "business_license", service_id: "SVC005", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT030", language: "luo", phrase: "chulo licence", intent: "business_license", service_id: "SVC005", confidence_weight: 1.0, source: "manual" },
  
  // Garbage report intents
  { phrase_id: "INT032", language: "en", phrase: "report garbage", intent: "report_garbage", service_id: "SVC009", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT036", language: "sw", phrase: "ripoti takataka", intent: "report_garbage", service_id: "SVC009", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT039", language: "luo", phrase: "ripot yugi", intent: "report_garbage", service_id: "SVC009", confidence_weight: 1.0, source: "manual" },
  
  // Road report intents
  { phrase_id: "INT048", language: "en", phrase: "pothole on the road", intent: "report_road", service_id: "SVC011", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT051", language: "sw", phrase: "shimo barabarani", intent: "report_road", service_id: "SVC011", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT053", language: "luo", phrase: "bur mar yo", intent: "report_road", service_id: "SVC011", confidence_weight: 1.0, source: "manual" },
  
  // Water report intents
  { phrase_id: "INT055", language: "en", phrase: "no water supply", intent: "report_water", service_id: "SVC014", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT058", language: "sw", phrase: "hakuna maji", intent: "report_water", service_id: "SVC014", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT060", language: "luo", phrase: "onge pi", intent: "report_water", service_id: "SVC014", confidence_weight: 1.0, source: "manual" },
  
  // Emergency intents
  { phrase_id: "INT062", language: "en", phrase: "i need an ambulance", intent: "emergency", service_id: "SVC019", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT065", language: "sw", phrase: "nataka ambulance", intent: "emergency", service_id: "SVC019", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT067", language: "luo", phrase: "akwawo ambulance", intent: "emergency", service_id: "SVC019", confidence_weight: 1.0, source: "manual" },
  
  // Track case intents
  { phrase_id: "INT069", language: "en", phrase: "check my case status", intent: "track_case", service_id: "SVC030", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT072", language: "sw", phrase: "angalia hali ya kesi yangu", intent: "track_case", service_id: "SVC030", confidence_weight: 1.0, source: "manual" },
  { phrase_id: "INT074", language: "luo", phrase: "neno kesi mara", intent: "track_case", service_id: "SVC030", confidence_weight: 1.0, source: "manual" },
];

const knowledgeBase: KnowledgeBaseEntry[] = [
  { kb_id: "KB001", category: "Parking", topic: "Rates", question: "How much is daily parking?", answer_en: "Daily parking costs KSh 100-200 depending on the zone. CBD is KSh 200 while other areas are KSh 100-150.", answer_sw: "Parking ya siku ni KSh 100-200 kulingana na eneo. CBD ni KSh 200 na maeneo mengine ni KSh 100-150.", answer_luo: "Chudo mar parking pile en KSh 100-200 kaluwore gi kar. CBD en KSh 200 to kuonde mamoko en KSh 100-150.", keywords: "parking|fee|cost|rate|bei", department: "Revenue", last_updated: "2024-01-15" },
  { kb_id: "KB002", category: "Parking", topic: "Payment", question: "How do I pay for parking?", answer_en: "You can pay via M-Pesa Paybill 123456 or through our mobile app. Enter your vehicle registration number as the account.", answer_sw: "Unaweza kulipa kupitia M-Pesa Paybill 123456 au kupitia app yetu. Weka nambari ya gari kama akaunti.", answer_luo: "Inyalo chulo gi M-Pesa Paybill 123456 kata gi app marwa. Ket nambari mar gari kaka akaunti.", keywords: "parking|pay|mpesa|payment|lipa", department: "Revenue", last_updated: "2024-01-15" },
  { kb_id: "KB003", category: "Market", topic: "Fees", question: "What are market stall fees?", answer_en: "Daily stall fee is KSh 100 for standard stalls and KSh 200 for premium locations. Monthly allocation is KSh 2500-5000.", answer_sw: "Ada ya kibanda kwa siku ni KSh 100 kwa kawaida na KSh 200 kwa maeneo bora. Kwa mwezi ni KSh 2500-5000.", answer_luo: "Chudo mar duka pile en KSh 100 mar kawaida kod KSh 200 mar kuonde mabeyo. Mar dwe en KSh 2500-5000.", keywords: "market|stall|fee|soko|kibanda", department: "Revenue", last_updated: "2024-01-15" },
  { kb_id: "KB004", category: "License", topic: "Process", question: "How do I apply for a business license?", answer_en: "Visit the county offices with your ID, KRA PIN, and business registration certificate. Processing takes 7-14 days.", answer_sw: "Tembelea ofisi za kaunti na ID, KRA PIN, na cheti cha usajili wa biashara. Inachukua siku 7-14.", answer_luo: "Dhi e ofis mar kaunti gi ID, KRA PIN, kod cheti mar ohala. Kawo ndalo 7-14.", keywords: "license|permit|business|leseni|biashara", department: "Revenue", last_updated: "2024-01-15" },
  { kb_id: "KB005", category: "Garbage", topic: "Collection", question: "When is garbage collected?", answer_en: "Garbage collection schedules vary by area. Most residential areas have collection 2-3 times per week.", answer_sw: "Ratiba ya kukusanya takataka inategemea eneo. Maeneo mengi ya makazi yana ukusanyaji mara 2-3 kwa wiki.", answer_luo: "Seche mag golo yugi luwo kuonde. Kuonde mag dala nigi golo yugi dichiel 2-3 e juma.", keywords: "garbage|collection|schedule|takataka|yugi", department: "Environment", last_updated: "2024-01-15" },
  { kb_id: "KB010", category: "Security", topic: "Emergency", question: "What is the emergency number?", answer_en: "For police emergencies call 999 or 112. For county security matters call our hotline 020-789456.", answer_sw: "Kwa dharura ya polisi piga 999 au 112. Kwa mambo ya usalama wa kaunti piga 020-789456.", answer_luo: "Kuom heko mar polis gochni 999 kata 112. Kuom weche mag rit mar kaunti gochni 020-789456.", keywords: "emergency|police|security|999|dharura", department: "Security", last_updated: "2024-01-15" },
];

const slaRules: SLARule[] = [
  { sla_id: "SLA001", service_category: "Parking", priority: "normal", response_time_hours: 0, resolution_time_hours: 0, escalation_level_1_hours: 1, escalation_level_2_hours: 4, escalation_level_3_hours: 24, auto_escalate: false, notification_channel: "sms", department_responsible: "Revenue" },
  { sla_id: "SLA004", service_category: "Waste Management", priority: "normal", response_time_hours: 4, resolution_time_hours: 24, escalation_level_1_hours: 8, escalation_level_2_hours: 16, escalation_level_3_hours: 24, auto_escalate: true, notification_channel: "sms", department_responsible: "Environment" },
  { sla_id: "SLA006", service_category: "Road Maintenance", priority: "normal", response_time_hours: 8, resolution_time_hours: 72, escalation_level_1_hours: 24, escalation_level_2_hours: 48, escalation_level_3_hours: 72, auto_escalate: true, notification_channel: "sms", department_responsible: "Public Works" },
  { sla_id: "SLA009", service_category: "Water Services", priority: "normal", response_time_hours: 4, resolution_time_hours: 24, escalation_level_1_hours: 8, escalation_level_2_hours: 16, escalation_level_3_hours: 24, auto_escalate: true, notification_channel: "sms", department_responsible: "Water" },
  { sla_id: "SLA010", service_category: "Water Services", priority: "critical", response_time_hours: 1, resolution_time_hours: 4, escalation_level_1_hours: 2, escalation_level_2_hours: 3, escalation_level_3_hours: 4, auto_escalate: true, notification_channel: "sms|call", department_responsible: "Water" },
  { sla_id: "SLA013", service_category: "Emergency", priority: "emergency", response_time_hours: 0.25, resolution_time_hours: 1, escalation_level_1_hours: 0.5, escalation_level_2_hours: 0.75, escalation_level_3_hours: 1, auto_escalate: true, notification_channel: "call|sms", department_responsible: "Security" },
];

const revenueTariffs: RevenueTariff[] = [
  { tariff_id: "TAR001", county: "Nairobi", revenue_type: "Parking", sub_category: "Daily", zone: "CBD", unit: "per_day", rate_ksh: "200", penalty_rate_percent: 50, grace_period_days: 0, exemptions: "None", effective_date: "2024-01-01", status: "active" },
  { tariff_id: "TAR002", county: "Nairobi", revenue_type: "Parking", sub_category: "Daily", zone: "Westlands", unit: "per_day", rate_ksh: "150", penalty_rate_percent: 50, grace_period_days: 0, exemptions: "None", effective_date: "2024-01-01", status: "active" },
  { tariff_id: "TAR006", county: "Mombasa", revenue_type: "Parking", sub_category: "Daily", zone: "CBD", unit: "per_day", rate_ksh: "150", penalty_rate_percent: 50, grace_period_days: 0, exemptions: "None", effective_date: "2024-01-01", status: "active" },
  { tariff_id: "TAR008", county: "Kisumu", revenue_type: "Parking", sub_category: "Daily", zone: "CBD", unit: "per_day", rate_ksh: "150", penalty_rate_percent: 50, grace_period_days: 0, exemptions: "None", effective_date: "2024-01-01", status: "active" },
  { tariff_id: "TAR010", county: "All", revenue_type: "Market Fee", sub_category: "Daily Stall", zone: "Standard", unit: "per_day", rate_ksh: "100", penalty_rate_percent: 100, grace_period_days: 0, exemptions: "None", effective_date: "2024-01-01", status: "active" },
  { tariff_id: "TAR014", county: "All", revenue_type: "Business License", sub_category: "Retail Small", zone: "All", unit: "per_year", rate_ksh: "10000", penalty_rate_percent: 25, grace_period_days: 30, exemptions: "New businesses 1st year", effective_date: "2024-01-01", status: "active" },
];

export class DatasetLoader {
  getServiceCatalog(): ServiceCatalogEntry[] {
    return serviceCatalog;
  }

  getServiceById(serviceId: string): ServiceCatalogEntry | undefined {
    return serviceCatalog.find(s => s.service_id === serviceId);
  }

  getServicesByDepartment(department: string): ServiceCatalogEntry[] {
    return serviceCatalog.filter(s => s.department === department);
  }

  getIntentTrainingData(): IntentTrainingPhrase[] {
    return intentTrainingData;
  }

  getTrainingDataByLanguage(language: Language): IntentTrainingPhrase[] {
    return intentTrainingData.filter(t => t.language === language);
  }

  getTrainingDataByIntent(intent: RequestIntent): IntentTrainingPhrase[] {
    return intentTrainingData.filter(t => t.intent === intent);
  }

  getKnowledgeBase(): KnowledgeBaseEntry[] {
    return knowledgeBase;
  }

  searchKnowledgeBase(query: string, language: Language = "en"): KnowledgeBaseEntry[] {
    const lowerQuery = query.toLowerCase();
    return knowledgeBase.filter(kb => {
      const keywords = kb.keywords.toLowerCase().split("|");
      return keywords.some(kw => lowerQuery.includes(kw)) || 
             kb.question.toLowerCase().includes(lowerQuery) ||
             kb.topic.toLowerCase().includes(lowerQuery);
    });
  }

  getKnowledgeAnswer(kbId: string, language: Language): string {
    const entry = knowledgeBase.find(kb => kb.kb_id === kbId);
    if (!entry) return "";
    
    switch (language) {
      case "sw": return entry.answer_sw;
      case "luo": return entry.answer_luo;
      default: return entry.answer_en;
    }
  }

  getSLARules(): SLARule[] {
    return slaRules;
  }

  getSLAByCategory(category: string, priority: string = "normal"): SLARule | undefined {
    return slaRules.find(sla => 
      sla.service_category === category && sla.priority === priority
    );
  }

  getRevenueTariffs(): RevenueTariff[] {
    return revenueTariffs;
  }

  getTariff(county: string, revenueType: string, zone: string = "All"): RevenueTariff | undefined {
    return revenueTariffs.find(t => 
      (t.county === county || t.county === "All") && 
      t.revenue_type === revenueType &&
      (t.zone === zone || t.zone === "All" || zone === "All")
    );
  }

  matchIntent(text: string, language?: Language): { intent: RequestIntent; confidence: number; service_id?: string } | null {
    const lowerText = text.toLowerCase().trim();
    let bestMatch: { intent: RequestIntent; confidence: number; service_id?: string } | null = null;
    let highestScore = 0;

    for (const training of intentTrainingData) {
      if (language && training.language !== language && training.language !== "en") {
        continue;
      }

      const phrase = training.phrase.toLowerCase();
      let score = 0;

      if (lowerText === phrase) {
        score = 1.0 * training.confidence_weight;
      } else if (lowerText.includes(phrase)) {
        score = 0.8 * training.confidence_weight;
      } else {
        const words = phrase.split(" ");
        const matchedWords = words.filter(w => lowerText.includes(w));
        if (matchedWords.length > 0) {
          score = (matchedWords.length / words.length) * 0.6 * training.confidence_weight;
        }
      }

      if (score > highestScore) {
        highestScore = score;
        bestMatch = {
          intent: training.intent,
          confidence: score,
          service_id: training.service_id
        };
      }
    }

    return highestScore > 0.3 ? bestMatch : null;
  }
}

export const datasetLoader = new DatasetLoader();
