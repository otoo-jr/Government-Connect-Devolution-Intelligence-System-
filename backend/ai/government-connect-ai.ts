import { Language, RequestIntent, AIResponse } from "../types";
import { datasetLoader } from "./dataset-loader";
import { predictiveAnalytics } from "./predictive-analytics";
import { intelligenceEngine } from "./intelligence-engine";
import { KENYA_COUNTIES, SECTORS, CountySlug, SectorKey } from "../data/counties/county-structure";
import { detectLanguage, isFinancialQuery, getLanguageName } from "./language-detection";
import { getServiceInfo as getServiceInfoResponse, getFinancialResponse } from "./response-generator";

// GOVERNMENT CONNECT AI - CORE SYSTEM DIRECTIVE
// This AI provides SPECIFIC, DATA-GROUNDED answers - NOT vague generic responses
// Every answer MUST be grounded in Government Connect data or official county processes
// FORBIDDEN: "Generally...", "It depends...", "Typically..." - Always be specific
export const AI_DIRECTIVE = {
  identity: "Government Connect Intelligence - Kenya's Devolution Intelligence System",
  version: "2.0.0",
  counties: 47,
  sectors: ["Education", "Health", "Agriculture & Cooperatives", "Gender, Youth, Sports, Culture & Social Services", 
            "Land, Housing & Urban Development", "Trade, Investment & Manufacturing", 
            "Transport, Infrastructure & Energy", "Water, Forestry & Natural Resources", 
            "Environment & Climate Change", "Finance, Planning & Economic Affairs", 
            "Blue Economy", "Legal & Constitutional Affairs", "Human Resource & Public Service", "Tourism"],
  mandatoryRules: [
    "ALWAYS ground answers in Government Connect data - cite specific metrics, percentages, actual counts",
    "NEVER use vague phrases: 'Generally', 'It depends', 'Typically', 'Usually', 'In most cases'",
    "ALWAYS be SPECIFIC: name the county, sector, service, department, exact fee, processing time",
    "ALWAYS provide ACTIONABLE guidance: what to do, where to go, who to contact, required documents",
    "If data is unavailable, state: 'This information is not yet available in Government Connect datasets.'",
    "Adapt response depth by role: citizen (simple steps), staff (workflows), admin (analytics), governor (strategic)",
    "For county reports: include performance scores, sector breakdowns, risk alerts, revenue analysis",
    "For SLA queries: include backlog counts, breach timelines, department-specific data",
    "For service queries: include exact fees in KES, processing days, required documents, office locations"
  ],
  responseFormat: {
    countyReport: "Include: Overall score, National rank, Sector breakdown with metrics, Revenue analysis, Risk alerts, Recommendations",
    slaAnalysis: "Include: Risk levels by sector, Backlog counts, Days to breach, Trend direction, Specific recommendations",
    serviceInfo: "Include: Exact fee in KES, Processing time in days, Required documents, Where to apply, Contact info",
    revenueQuery: "Include: Total collected, Projected amount, Anomalies detected, Leakage risk, Top sources"
  }
};

interface UnderstandInput {
  text: string;
  channel: string;
  conversationHistory?: { role: "user" | "assistant"; content: string }[];
  context?: {
    preferred_language?: Language;
    county_id?: string;
    location_hint?: string;
    pending_action?: {
      type: string;
      collected_data?: Record<string, any>;
      missing_fields?: string[];
    };
  };
}

const financialIntentPatterns: RegExp[] = [
  /how much/i, /bei/i, /cost/i, /price/i, /fee/i, /fees/i, /charge/i, /pay/i, /payment/i,
  /pesa/i, /fedha/i, /malipo/i, /gharama/i, /kiasi/i, /lipa/i, /kulipa/i,
  /chulo/i, /gowi/i, /nene/i, /ting/i,
  /mbeeca/i, /mbeca/i, /riha/i, /kuriha/i, /thogora/i,
  /etura/i, /kerera/i, /gokerera/i,
  /shilingik/i, /kele/i, /kokel/i,
  /eshisalo/i, /khulipa/i,
  /budget/i, /revenue/i, /income/i, /expense/i, /bajeti/i, /mapato/i,
];

const intentPatterns: { intent: RequestIntent; patterns: RegExp[] }[] = [
  { intent: "pay_parking", patterns: [/park/i, /parking/i, /maegesho/i, /paka/i, /gari/i, /vehicle/i] },
  { intent: "pay_market_fee", patterns: [/market/i, /soko/i, /stall/i, /vendor/i, /biashara/i] },
  { intent: "business_license", patterns: [/license/i, /leseni/i, /permit/i, /business/i] },
  { intent: "report_garbage", patterns: [/garbage/i, /trash/i, /takataka/i, /uchafu/i, /waste/i, /dump/i] },
  { intent: "report_street_light", patterns: [/light/i, /taa/i, /lamp/i, /street light/i, /bulb/i] },
  { intent: "report_road", patterns: [/road/i, /barabara/i, /pothole/i, /shimo/i, /street/i] },
  { intent: "report_water", patterns: [/water/i, /maji/i, /pipe/i, /leak/i, /tap/i, /bomba/i] },
  { intent: "health_service", patterns: [/health/i, /afya/i, /hospital/i, /clinic/i, /doctor/i, /daktari/i] },
  { intent: "bursary_scholarship", patterns: [/bursary/i, /scholarship/i, /school/i, /shule/i, /fees/i, /education/i] },
  { intent: "security_issue", patterns: [/security/i, /usalama/i, /theft/i, /wizi/i, /crime/i, /police/i] },
  { intent: "noise_complaint", patterns: [/noise/i, /kelele/i, /loud/i, /music/i, /disturbance/i] },
  { intent: "emergency", patterns: [/emergency/i, /dharura/i, /urgent/i, /fire/i, /moto/i, /accident/i] },
  { intent: "corruption_report", patterns: [/corruption/i, /ufisadi/i, /bribe/i, /hongo/i, /fraud/i] },
  { intent: "track_case", patterns: [/track/i, /status/i, /case/i, /kesi/i, /follow/i, /check/i] },
];

const analyticsIntentPatterns: { intent: string; patterns: RegExp[] }[] = [
  { intent: "county_report", patterns: [/county report/i, /ripoti ya kaunti/i, /county performance/i, /county summary/i, /how is .+ county/i, /tell me about .+ county/i, /report for .+ county/i, /\b(nairobi|mombasa|kisumu|nakuru|eldoret|kiambu|machakos|nyeri|meru|kakamega|kilifi|uasin gishu|trans nzoia|kajiado|bungoma|migori|kisii|homa bay|siaya|turkana|mandera|wajir|garissa|marsabit|isiolo|samburu|laikipia|nyandarua|muranga|kirinyaga|embu|tharaka|kitui|makueni|taita|kwale|lamu|tana river|baringo|bomet|kericho|nandi|elgeyo|west pokot|vihiga|busia|nyamira)\b.*(report|data|info|status|performance)/i, /.*(report|data|info|status|performance).*(nairobi|mombasa|kisumu|nakuru|eldoret|kiambu|machakos|nyeri|meru|kakamega|kilifi)/i] },
  { intent: "sla_risk", patterns: [/sla risk/i, /sla breach/i, /backlog/i, /service level/i, /pending cases/i, /overdue/i, /delays/i, /response time/i, /resolution time/i, /service delays/i, /case backlog/i, /what.*pending/i, /how many.*pending/i, /breach/i] },
  { intent: "revenue_leakage", patterns: [/revenue leak/i, /revenue loss/i, /collection issue/i, /missing revenue/i, /revenue anomal/i, /money loss/i, /collection problem/i, /revenue problem/i, /financial leak/i] },
  { intent: "dataset_summary", patterns: [/dataset/i, /data summary/i, /data overview/i, /statistics/i, /metrics/i, /numbers/i, /show.*data/i, /give.*data/i, /what data/i, /available data/i, /data available/i, /summary/i, /overview/i, /\bdata\b/i] },
  { intent: "performance_score", patterns: [/performance/i, /score/i, /ranking/i, /how .+ performing/i, /best county/i, /worst county/i, /top performer/i, /county rank/i, /perform/i, /which county/i, /compare counties/i] },
  { intent: "sector_analysis", patterns: [/sector/i, /department analysis/i, /health sector/i, /education sector/i, /water sector/i, /infrastructure sector/i, /analyze.*department/i, /department.*report/i] },
  { intent: "hotspot_detection", patterns: [/hotspot/i, /emerging issue/i, /problem area/i, /critical area/i, /high risk area/i, /risk area/i, /trouble spot/i, /issues emerging/i] },
  { intent: "forecast", patterns: [/forecast/i, /predict/i, /projection/i, /future/i, /next week/i, /next month/i, /trend/i, /what.*expect/i, /expected/i, /prediction/i] },
  { intent: "national_overview", patterns: [/national/i, /all counties/i, /kenya wide/i, /country wide/i, /overall/i, /47 counties/i, /entire country/i, /whole country/i, /kenya report/i, /national report/i, /all of kenya/i] },
  { intent: "budget_analysis", patterns: [/budget/i, /expenditure/i, /spending/i, /allocation/i, /funds/i, /finance analysis/i, /financial report/i, /money allocated/i, /how much.*spent/i, /spending report/i] },
  { intent: "project_status", patterns: [/project/i, /initiative/i, /program status/i, /implementation/i, /ongoing project/i, /completed project/i, /project report/i, /what projects/i, /project update/i] },
  { intent: "service_catalog", patterns: [/services available/i, /what services/i, /service list/i, /what can i do/i, /help me with/i, /available services/i, /list.*services/i, /show.*services/i] },
  { intent: "general_analytics", patterns: [/report/i, /reports/i, /analytics/i, /analysis/i, /insight/i, /intelligence/i, /dashboard/i, /ai ready/i, /what can you tell/i, /give me information/i, /show me/i, /tell me about/i] },
];

export class GovernmentConnectAI {
  async understand(input: UnderstandInput): Promise<AIResponse> {
    console.log("[GovernmentConnectAI] Processing:", input.text);
    console.log("[GovernmentConnectAI] Using smart local AI processing");

    const language = this.detectLanguageEnhanced(input.text, input.context?.preferred_language);
    const intent = this.detectIntent(input.text, input.context?.pending_action?.type, language);
    const entities = this.extractEntities(input.text, intent);
    const department = this.getDepartment(intent);
    const priority = this.getPriority(input.text, intent);

    if (input.context?.pending_action) {
      return this.handlePendingAction(input, language, intent, entities);
    }

    const { action, needsMoreInfo, missingFields } = this.determineAction(intent, entities);
    
    // Check if this is a financial query
    const isFinancial = this.isFinancialQueryCheck(input.text, language);
    
    // Try smart response first for greetings, analytics, and common phrases
    let responseText = this.generateSmartResponse(language, intent, entities, input.text);
    
    // If no smart response, check for financial queries
    if (!responseText && isFinancial) {
      responseText = this.generateFinancialQueryResponse(language, input.text, entities);
    }
    
    // Fall back to standard response generation
    if (!responseText) {
      responseText = this.generateEnhancedResponse(language, intent, entities, action, needsMoreInfo, missingFields);
    }

    const result: AIResponse = {
      language,
      intent,
      entities,
      department,
      priority,
      action,
      response_text: responseText,
    };

    if (action === "create_request" && !needsMoreInfo) {
      result.request_payload = {
        summary: this.generateSummary(intent, entities),
        category: this.intentToCategory(intent),
        channel: input.channel as any,
      };
    }

    if (needsMoreInfo) {
      result.pending_action = {
        type: intent,
        collected_data: entities,
        missing_fields: missingFields,
      };
    }

    console.log("[GovernmentConnectAI] Response:", JSON.stringify(result, null, 2));
    return result;
  }

  private detectLanguageEnhanced(text: string, preferred?: Language): Language {
    const detected = detectLanguage(text, preferred);
    console.log(`[GovernmentConnectAI] Language detected: ${detected} (${getLanguageName(detected)}) for: "${text.substring(0, 50)}..."`);
    return detected;
  }

  private isFinancialQueryCheck(text: string, language: Language): boolean {
    const lowerText = text.toLowerCase();
    if (financialIntentPatterns.some(p => p.test(lowerText))) {
      return true;
    }
    return isFinancialQuery(text, language);
  }

  private detectIntent(text: string, pendingType?: string, language?: Language): RequestIntent {
    const lowerText = text.toLowerCase();
    
    if (pendingType) {
      return pendingType as RequestIntent;
    }

    // Try ML-trained intent matching first
    const mlMatch = datasetLoader.matchIntent(text, language);
    if (mlMatch && mlMatch.confidence > 0.5) {
      console.log(`[AI] ML Intent Match: ${mlMatch.intent} (confidence: ${mlMatch.confidence.toFixed(2)})`);
      return mlMatch.intent;
    }

    // Fall back to pattern matching
    for (const { intent, patterns } of intentPatterns) {
      for (const pattern of patterns) {
        if (pattern.test(lowerText)) {
          return intent;
        }
      }
    }

    if (/pay|lipa|chulo|riha|kole/i.test(lowerText)) {
      return "pay_parking";
    }

    if (/report|ripoti|ripota|korisia/i.test(lowerText)) {
      return "report_garbage";
    }

    return "general_info";
  }

  private extractEntities(text: string, intent: RequestIntent): Record<string, any> {
    const entities: Record<string, any> = {};
    
    const plateMatch = text.match(/\b[A-Z]{3}\s*\d{3}[A-Z]?\b/i);
    if (plateMatch) {
      entities.plate_number = plateMatch[0].toUpperCase().replace(/\s/g, '');
    }

    const hoursMatch = text.match(/(\d+)\s*(hour|hr|masaa|saa)/i);
    if (hoursMatch) {
      entities.parking_duration = `${hoursMatch[1]} hours`;
    }

    const amountMatch = text.match(/(\d+)\s*(ksh|kes|shilling|bob)/i);
    if (amountMatch) {
      entities.amount = parseInt(amountMatch[1]);
    }

    const locations = ["cbd", "westlands", "kilimani", "karen", "lavington", "kileleshwa", "upperhill", "industrial area", "nairobi", "mombasa", "kisumu", "nakuru", "eldoret"];
    const lowerText = text.toLowerCase();
    for (const loc of locations) {
      if (lowerText.includes(loc)) {
        entities.location = loc.charAt(0).toUpperCase() + loc.slice(1);
        entities.parking_zone = loc.toUpperCase();
        break;
      }
    }

    if (!entities.location) {
      const locMatch = text.match(/(?:at|in|near|kwa|hapa)\s+([A-Za-z\s]+?)(?:\.|,|$)/i);
      if (locMatch) {
        entities.location = locMatch[1].trim();
      }
    }

    return entities;
  }

  private getDepartment(intent: RequestIntent): string {
    const departments: Record<string, string> = {
      pay_parking: "Revenue",
      pay_market_fee: "Revenue",
      business_license: "Revenue",
      report_garbage: "Environment",
      noise_complaint: "Environment",
      report_street_light: "Public Works",
      report_road: "Public Works",
      report_water: "Water & Sanitation",
      health_service: "Health",
      bursary_scholarship: "Education",
      security_issue: "Security",
      emergency: "Security",
      corruption_report: "Security",
      track_case: "Helpdesk",
      general_info: "Helpdesk",
    };
    return departments[intent] || "Helpdesk";
  }

  private getPriority(text: string, intent: RequestIntent): "normal" | "high" | "emergency" {
    const lowerText = text.toLowerCase();
    
    if (/emergency|dharura|urgent|fire|moto|accident|ajali|haraka/i.test(lowerText)) {
      return "emergency";
    }
    if (/urgent|important|serious|mbaya|hatari/i.test(lowerText) || intent === "security_issue") {
      return "high";
    }
    return "normal";
  }

  private determineAction(intent: RequestIntent, entities: Record<string, any>): {
    action: "create_request" | "get_request_status" | "general_answer" | "escalate" | "ask_for_info";
    needsMoreInfo: boolean;
    missingFields: string[];
  } {
    const missingFields: string[] = [];

    if (intent === "pay_parking") {
      if (!entities.plate_number) missingFields.push("plate_number");
      if (!entities.parking_duration) missingFields.push("parking_duration");
      if (!entities.parking_zone && !entities.location) missingFields.push("parking_zone");
    } else if (intent === "business_license") {
      if (!entities.license_type) missingFields.push("license_type");
      if (!entities.location) missingFields.push("location");
    } else if (intent === "pay_market_fee") {
      if (!entities.location) missingFields.push("location");
    } else if (intent.startsWith("report_") || intent === "noise_complaint") {
      if (!entities.location) missingFields.push("location");
    } else if (intent === "track_case") {
      if (!entities.case_id) missingFields.push("case_id");
      return { action: "get_request_status", needsMoreInfo: missingFields.length > 0, missingFields };
    } else if (intent === "general_info") {
      return { action: "general_answer", needsMoreInfo: false, missingFields: [] };
    }

    if (missingFields.length > 0) {
      return { action: "ask_for_info", needsMoreInfo: true, missingFields };
    }

    return { action: "create_request", needsMoreInfo: false, missingFields: [] };
  }

  private handlePendingAction(
    input: UnderstandInput,
    language: Language,
    intent: RequestIntent,
    newEntities: Record<string, any>
  ): AIResponse {
    const pending = input.context!.pending_action!;
    const combinedEntities = { ...pending.collected_data, ...newEntities };
    
    if (pending.missing_fields?.includes("plate_number") && !combinedEntities.plate_number) {
      const plateMatch = input.text.match(/\b[A-Z0-9]{3,4}\s*\d{2,3}[A-Z]?\b/i);
      if (plateMatch) {
        combinedEntities.plate_number = plateMatch[0].toUpperCase().replace(/\s/g, '');
      } else if (/^[A-Z0-9\s]{5,10}$/i.test(input.text.trim())) {
        combinedEntities.plate_number = input.text.trim().toUpperCase().replace(/\s/g, '');
      }
    }

    if (pending.missing_fields?.includes("parking_duration") && !combinedEntities.parking_duration) {
      const durationMatch = input.text.match(/(\d+)/);
      if (durationMatch) {
        combinedEntities.parking_duration = `${durationMatch[1]} hours`;
      }
    }

    if (pending.missing_fields?.includes("parking_zone") && !combinedEntities.parking_zone) {
      combinedEntities.parking_zone = input.text.trim().toUpperCase();
      combinedEntities.location = input.text.trim();
    }

    if (pending.missing_fields?.includes("location") && !combinedEntities.location) {
      combinedEntities.location = input.text.trim();
    }

    if (pending.missing_fields?.includes("license_type") && !combinedEntities.license_type) {
      combinedEntities.license_type = input.text.trim();
    }

    const { action, needsMoreInfo, missingFields } = this.determineAction(pending.type as RequestIntent, combinedEntities);
    const responseText = this.generateEnhancedResponse(language, pending.type as RequestIntent, combinedEntities, action, needsMoreInfo, missingFields);

    const result: AIResponse = {
      language,
      intent: pending.type as RequestIntent,
      entities: combinedEntities,
      department: this.getDepartment(pending.type as RequestIntent),
      priority: this.getPriority(input.text, pending.type as RequestIntent),
      action,
      response_text: responseText,
    };

    if (action === "create_request" && !needsMoreInfo) {
      result.request_payload = {
        summary: this.generateSummary(pending.type as RequestIntent, combinedEntities),
        category: this.intentToCategory(pending.type as RequestIntent),
        channel: input.channel as any,
      };
    }

    if (needsMoreInfo) {
      result.pending_action = {
        type: pending.type,
        collected_data: combinedEntities,
        missing_fields: missingFields,
      };
    }

    return result;
  }

  private generateResponse(
    language: Language,
    intent: RequestIntent,
    entities: Record<string, any>,
    action: string,
    needsMoreInfo: boolean,
    missingFields: string[]
  ): string {
    const responses: Record<Language, Record<string, string>> = {
      en: {
        ask_plate: "What's your vehicle registration number?",
        ask_duration: "How many hours do you need?",
        ask_zone: "Which area are you parking in?",
        ask_location: "Where exactly is this?",
        ask_case_id: "What's your case number?",
        ask_license_type: "What type of license do you need?",
        ask_issue_details: "Can you describe the problem?",
        parking_success: `✅ Parking paid!\n\n🚗 ${entities.plate_number || 'N/A'} | ⏱️ ${entities.parking_duration || 'N/A'} | 📍 ${entities.parking_zone || entities.location || 'N/A'}\n\nCase: {{CASE_ID}}\nSMS confirmation coming.`,
        report_success: `✅ Report received!\n\n📍 ${entities.location || 'N/A'}\n\nCase: {{CASE_ID}}\nWe'll update you via SMS.`,
        license_success: `✅ License request submitted!\n\nCase: {{CASE_ID}}\nWe'll contact you with next steps.`,
        general: "What do you need help with?",
      },
      sw: {
        ask_plate: "Nambari ya gari yako ni nini?",
        ask_duration: "Unahitaji masaa mangapi?",
        ask_zone: "Unaparki eneo gani?",
        ask_location: "Iko wapi haswa?",
        ask_case_id: "Nambari ya kesi yako ni nini?",
        ask_license_type: "Leseni ya aina gani unahitaji?",
        ask_issue_details: "Unaweza elezea tatizo?",
        parking_success: `✅ Malipo ya parking yamefanyika!\n\n🚗 Gari: ${entities.plate_number || 'N/A'}\n⏱️ Muda: ${entities.parking_duration || 'N/A'}\n📍 Eneo: ${entities.parking_zone || entities.location || 'N/A'}\n\nNambari ya kesi: {{CASE_ID}}\n\nUtapata SMS.`,
        report_success: `✅ Ripoti imetumwa!\n\n📍 Mahali: ${entities.location || 'N/A'}\n\nNambari ya kesi: {{CASE_ID}}`,
        license_success: `✅ Ombi la leseni limetumwa!\n\nNambari: {{CASE_ID}}\nTutawasiliana nawe.`,
        general: "Unahitaji msaada gani?",
      },
      luo: {
        ask_plate: "Nambari mar gari en mane?",
        ask_duration: "Idwaro seche adi?",
        ask_zone: "Iparko kanye?",
        ask_location: "Ni kanye kalare?",
        ask_case_id: "Nambari mar kesi en mane?",
        ask_license_type: "License mar ango?",
        ask_issue_details: "Inyalo lero chandruok?",
        parking_success: `✅ Chudo mar parking osetim!\n\nNambari: {{CASE_ID}}\n\nIbiro yudo SMS.`,
        report_success: `✅ Ripot osetim!\n\nNambari: {{CASE_ID}}`,
        license_success: `✅ Kwayo mar license osetim!\n\nNambari: {{CASE_ID}}\nWabiro gowi.`,
        general: "Idwaro kony mar ango?",
      },
      kikuyu: {
        ask_plate: "Nambari ya ngari nĩ iriku?",
        ask_duration: "Ũrenda mathaa manga?",
        ask_zone: "Ũraparki kũ?",
        ask_location: "Nĩ kũ haswa?",
        ask_case_id: "Nambari ya kesi nĩ iriku?",
        ask_license_type: "Leseni ya mũthemba ũriku?",
        ask_issue_details: "No ũnjĩre thĩna?",
        parking_success: `✅ Mbeeca cia parking nĩ ciarihwo!\n\nNambari: {{CASE_ID}}`,
        report_success: `✅ Ripooti nĩ yatumanĩirwo!\n\nNambari: {{CASE_ID}}`,
        license_success: `✅ Ombi ya leseni nĩ yatumanĩirwo!\n\nNambari: {{CASE_ID}}`,
        general: "Ũrenda ũteithio ũriku?",
      },
      kisii: {
        ask_plate: "Nambari ya motokaa yao ni eke?",
        ask_duration: "Onoenda amasaa manga?",
        ask_zone: "Oraparki nkoro?",
        ask_location: "Ni nkoro haswa?",
        ask_case_id: "Nambari ya kesi yao ni eke?",
        ask_license_type: "Leseni ya ekiaro eke?",
        ask_issue_details: "Onare obooria oborogi?",
        parking_success: `✅ Etura ria parking riakererwe!\n\nNambari: {{CASE_ID}}`,
        report_success: `✅ Ripoti yatumanirwe!\n\nNambari: {{CASE_ID}}`,
        license_success: `✅ Ombi ya leseni yatumanirwe!\n\nNambari: {{CASE_ID}}`,
        general: "Onoenda oboteithio bwa ekiaro?",
      },
      kalenjin: {
        ask_plate: "Nambari ne motokaar nee?",
        ask_duration: "In konai saaik ata?",
        ask_zone: "I park kuno?",
        ask_location: "Kuno kityo?",
        ask_case_id: "Nambari ne kesi nee?",
        ask_license_type: "Leseni ne ata?",
        ask_issue_details: "In konai nyis chemisiek?",
        parking_success: `✅ Chelis ne parking ko kole!\n\nNambari: {{CASE_ID}}`,
        report_success: `✅ Ribet ko kole!\n\nNambari: {{CASE_ID}}`,
        license_success: `✅ Peny ne leseni ko kole!\n\nNambari: {{CASE_ID}}`,
        general: "In konai kony ne ata?",
      },
      meru: {
        ask_plate: "Nambari ya ngari ni iriku?",
        ask_duration: "Urenda mathaa manga?",
        ask_zone: "Uraparki ku?",
        ask_location: "Ni ku haswa?",
        ask_case_id: "Nambari ya kesi ni iriku?",
        ask_license_type: "Leseni ya muthemba uriku?",
        ask_issue_details: "No unjire thina?",
        parking_success: `✅ Mbeca cia parking ni ciarihwo!\n\nNambari: {{CASE_ID}}`,
        report_success: `✅ Ripooti ni yatumanirwo!\n\nNambari: {{CASE_ID}}`,
        license_success: `✅ Ombi ya leseni ni yatumanirwo!\n\nNambari: {{CASE_ID}}`,
        general: "Urenda uteithio uriku?",
      },
      luhya: {
        ask_plate: "Nambari ya motokari yao ni endi?",
        ask_duration: "Oyanza amasaa kanga?",
        ask_zone: "Oraparki wapi?",
        ask_location: "Ni wapi haswa?",
        ask_case_id: "Nambari ya kesi yao ni endi?",
        ask_license_type: "Leseni ya ekialo endi?",
        ask_issue_details: "Onare obooria obulayi?",
        parking_success: `✅ Eshisalo shia parking shiakererwe!\n\nNambari: {{CASE_ID}}`,
        report_success: `✅ Ripoti yatumanirwe!\n\nNambari: {{CASE_ID}}`,
        license_success: `✅ Ombi ya leseni yatumanirwe!\n\nNambari: {{CASE_ID}}`,
        general: "Oyanza obukhonyi bwa ekialo?",
      },
    };

    const lang = responses[language] || responses.en;

    if (needsMoreInfo && missingFields.length > 0) {
      const field = missingFields[0];
      if (field === "plate_number") return lang.ask_plate;
      if (field === "parking_duration") return lang.ask_duration;
      if (field === "parking_zone") return lang.ask_zone;
      if (field === "location") return lang.ask_location;
      if (field === "case_id") return lang.ask_case_id;
      if (field === "license_type") return lang.ask_license_type;
      if (field === "issue_details") return lang.ask_issue_details;
    }

    if (action === "create_request") {
      if (intent === "pay_parking") return lang.parking_success;
      if (intent === "business_license") return lang.license_success;
      return lang.report_success;
    }

    return lang.general;
  }

  private generateEnhancedResponse(
    language: Language,
    intent: RequestIntent,
    entities: Record<string, any>,
    action: string,
    needsMoreInfo: boolean,
    missingFields: string[]
  ): string {
    const askPrompts: Record<Language, Record<string, string>> = {
      en: {
        plate_number: "I'd be happy to help you with parking! 🚗\n\nTo process your payment, I need your vehicle registration number.\n\nPlease enter it in the format: KAB 123C",
        parking_duration: "Got your plate number! ✓\n\nHow many hours would you like to park?\n\nOur rates:\n• Zone A (CBD): KES 200/hour\n• Zone B: KES 150/hour\n• Zone C: KES 100/hour",
        parking_zone: "Almost done! 📍\n\nWhich area/zone are you parking in?\n\nExamples: CBD, Westlands, Kilimani, Karen",
        location: "I need to know where this is happening to help you properly.\n\n📍 Please describe the location:\n• Street name or landmark\n• Ward or estate name\n• Any nearby reference point",
        case_id: "To check your case status, I need your case reference number.\n\n📋 It looks like: GC-2024-XXXX\n\nYou received this via SMS when you submitted your request.",
        license_type: "What type of business license do you need?\n\n📋 Common types:\n• General Trade License\n• Food Handler's License\n• Liquor License\n• Professional Practice License\n\nPlease specify your business type.",
        issue_details: "Please describe the issue in detail so we can help you better.\n\nInclude:\n• What exactly is the problem?\n• How long has it been happening?\n• Any reference numbers if you have them",
      },
      sw: {
        plate_number: "Nitafurahi kukusaidia na maegesho! 🚗\n\nKusindika malipo yako, ninahitaji nambari ya usajili wa gari lako.\n\nTafadhali iandike katika muundo: KAB 123C",
        parking_duration: "Nimepata nambari ya gari! ✓\n\nUngependa kuegeshea masaa mangapi?\n\nAda zetu:\n• Eneo A (CBD): KES 200/saa\n• Eneo B: KES 150/saa\n• Eneo C: KES 100/saa",
        parking_zone: "Karibu kumaliza! 📍\n\nUnaegeshea eneo/zona gani?\n\nMifano: CBD, Westlands, Kilimani, Karen",
        location: "Ninahitaji kujua hili linatokea wapi ili nikusaidie vizuri.\n\n📍 Tafadhali elezea mahali:\n• Jina la barabara au alama\n• Jina la kata au estate",
        case_id: "Kuangalia hali ya kesi yako, ninahitaji nambari ya kumbukumbu ya kesi.\n\n📋 Inaonekana kama: GC-2024-XXXX",
        license_type: "Unahitaji leseni ya biashara ya aina gani?\n\n📋 Aina za kawaida:\n• Leseni ya Biashara ya Jumla\n• Leseni ya Kushughulikia Chakula\n• Leseni ya Pombe",
        issue_details: "Tafadhali elezea tatizo kwa undani ili tuweze kukusaidia vizuri.",
      },
      luo: {
        plate_number: "Abiro konyi gi parking! 🚗\n\nMondo atim chudo, adwaro nambari mar gari mari.\n\nKete e yo machalo gi: KAB 123C",
        parking_duration: "Aseyudo nambari mar gari! ✓\n\nIdwaro park seche adi?\n\nGowi:\n• Kar A (CBD): KES 200/saa\n• Kar B: KES 150/saa\n• Kar C: KES 100/saa",
        parking_zone: "Chiegni rumo! 📍\n\nIparko kanye?\n\nRanyisi: CBD, Westlands, Kilimani",
        location: "Adwaro ng'eyo kama gini timoreni mondo akonyi maber.\n\n📍 Ler kama:\n• Nying yoo kata alama\n• Nying gweng'",
        case_id: "Mondo ane chal mar kesi mari, adwaro nambari mar kesi.\n\n📋 Ochalo gi: GC-2024-XXXX",
        license_type: "Idwaro license mar ohala mane?\n\n📋 Kit:\n• License mar Ohala Maduong'\n• License mar Chiemo",
        issue_details: "Akwayi iler chandruok maber mondo wakony maber.",
      },
      kikuyu: {
        plate_number: "Nĩngũteithia na parking! 🚗\n\nMondo ndĩke kũriha, nĩndageria nambari ya ngari yaku.\n\nĨandĩke ũũ: KAB 123C",
        parking_duration: "Nĩndĩona nambari ya ngari! ✓\n\nŨrenda park mathaa manga?",
        parking_zone: "Tũrĩ hakuhĩ gũthira! 📍\n\nŨraparki kũ?",
        location: "Nĩndageria kũmenya nĩ kũ kũrĩa gũkũhĩtũka.\n\n📍 Kwĩra handũ.",
        case_id: "Mondo ndrore hali ya kesi yaku, nĩndageria nambari ya kesi.",
        license_type: "Ũrenda leseni ya ũhandi ũrĩku?",
        issue_details: "Nĩndagũthaitha ũnjĩre thĩĩna wega.",
      },
      kisii: {
        plate_number: "Nkokonye na parking! 🚗\n\nNambari ya motokaa yao ni eke?",
        parking_duration: "Onoenda amasaa manga?",
        parking_zone: "Oraparki nkoro?",
        location: "Ni nkoro haswa?",
        case_id: "Nambari ya kesi yao ni eke?",
        license_type: "Leseni ya ekiaro eke?",
        issue_details: "Onare obooria oborogi?",
      },
      kalenjin: {
        plate_number: "Akonyun ak parking! 🚗\n\nNambari ne motokaar nee?",
        parking_duration: "In konai saaik ata?",
        parking_zone: "I park kuno?",
        location: "Kuno kityo?",
        case_id: "Nambari ne kesi nee?",
        license_type: "Leseni ne ata?",
        issue_details: "In konai nyis chemisiek?",
      },
      meru: {
        plate_number: "Nguteithia na parking! 🚗\n\nNambari ya ngari ni iriku?",
        parking_duration: "Urenda mathaa manga?",
        parking_zone: "Uraparki ku?",
        location: "Ni ku haswa?",
        case_id: "Nambari ya kesi ni iriku?",
        license_type: "Leseni ya muthemba uriku?",
        issue_details: "No unjire thina?",
      },
      luhya: {
        plate_number: "Ndikhonye na parking! 🚗\n\nNambari ya motokari yao ni endi?",
        parking_duration: "Oyanza amasaa kanga?",
        parking_zone: "Oraparki wapi?",
        location: "Ni wapi haswa?",
        case_id: "Nambari ya kesi yao ni endi?",
        license_type: "Leseni ya ekialo endi?",
        issue_details: "Onare obooria obulayi?",
      },
    };

    const successResponses: Record<Language, Record<string, string>> = {
      en: {
        parking: `🎉 **Payment Successful!**\n\n✅ Your parking has been registered.\n\n🚗 Vehicle: ${entities.plate_number || 'N/A'}\n⏱️ Duration: ${entities.parking_duration || 'N/A'}\n📍 Zone: ${entities.parking_zone || entities.location || 'N/A'}\n\n📋 **Case Number:** {{CASE_ID}}\n\n**Next Steps:**\n• You will receive an SMS confirmation\n• Display this reference on your dashboard\n• Extend time via Government Connect before expiry\n\n💡 Need to extend? Just say "extend parking"`,
        report: `✅ **Report Successfully Submitted!**\n\n📍 Location: ${entities.location || 'Recorded'}\n🏢 Department: Assigned automatically\n\n📋 **Case Number:** {{CASE_ID}}\n\n**What happens now:**\n1. Your report has been logged in our system\n2. It's been assigned to the relevant department\n3. You'll receive SMS updates on progress\n4. Expected response within 48-72 hours\n\n💡 Track anytime: "Track case {{CASE_ID}}"`,
        license: `✅ **License Application Submitted!**\n\n📋 **Reference:** {{CASE_ID}}\n\n**Required Documents:**\n• Copy of National ID\n• KRA PIN Certificate\n• Passport photos (2)\n• Lease agreement\n\n**Next Steps:**\n1. Visit County Revenue Office with documents\n2. Pay applicable fees (KES 5,000-50,000)\n3. Processing takes 3-14 working days\n\nWe'll SMS you when it's ready for collection.`,
      },
      sw: {
        parking: `🎉 **Malipo Yamefanikiwa!**\n\n✅ Maegesho yako yamesajiliwa.\n\n🚗 Gari: ${entities.plate_number || 'N/A'}\n⏱️ Muda: ${entities.parking_duration || 'N/A'}\n📍 Eneo: ${entities.parking_zone || entities.location || 'N/A'}\n\n📋 **Nambari ya Kesi:** {{CASE_ID}}\n\nUtapata SMS ya uthibitisho.`,
        report: `✅ **Ripoti Imetumwa!**\n\n📍 Mahali: ${entities.location || 'Imeandikwa'}\n\n📋 **Nambari ya Kesi:** {{CASE_ID}}\n\nUtapata SMS ya maendeleo.`,
        license: `✅ **Ombi la Leseni Limetumwa!**\n\n📋 **Nambari:** {{CASE_ID}}\n\nTutakuarifu kupitia SMS.`,
      },
      luo: {
        parking: `🎉 **Chudo Osetim Maber!**\n\n✅ Parking mari osendiki.\n\n🚗 Gari: ${entities.plate_number || 'N/A'}\n⏱️ Seche: ${entities.parking_duration || 'N/A'}\n📍 Kama: ${entities.parking_zone || entities.location || 'N/A'}\n\n📋 **Nambari mar Kesi:** {{CASE_ID}}\n\nIbiro yudo SMS.`,
        report: `✅ **Ripot Osetim!**\n\n📍 Kama: ${entities.location || 'Osendiki'}\n\n📋 **Nambari mar Kesi:** {{CASE_ID}}\n\nWabiro ori SMS.`,
        license: `✅ **Kwayo mar License Osetim!**\n\n📋 **Nambari:** {{CASE_ID}}\n\nWabiro gowi.`,
      },
      kikuyu: {
        parking: `🎉 **Kũriha Kwathĩĩre!**\n\n✅ Parking yaku nĩ yandĩkĩtwo.\n\n📋 **Nambari ya Kesi:** {{CASE_ID}}`,
        report: `✅ **Ripooti Nĩ Yatumanĩirwo!**\n\n📋 **Nambari ya Kesi:** {{CASE_ID}}`,
        license: `✅ **Ombi ya Leseni Nĩ Yatumanĩirwo!**\n\n📋 **Nambari:** {{CASE_ID}}`,
      },
      kisii: {
        parking: `🎉 **Etura Riakererwe!**\n\n📋 **Nambari:** {{CASE_ID}}`,
        report: `✅ **Ripoti Yatumanirwe!**\n\n📋 **Nambari:** {{CASE_ID}}`,
        license: `✅ **Ombi Yatumanirwe!**\n\n📋 **Nambari:** {{CASE_ID}}`,
      },
      kalenjin: {
        parking: `🎉 **Chelis Ko Kole!**\n\n📋 **Nambari:** {{CASE_ID}}`,
        report: `✅ **Ribet Ko Kole!**\n\n📋 **Nambari:** {{CASE_ID}}`,
        license: `✅ **Peny Ko Kole!**\n\n📋 **Nambari:** {{CASE_ID}}`,
      },
      meru: {
        parking: `🎉 **Kuriha Kwathiire!**\n\n📋 **Nambari:** {{CASE_ID}}`,
        report: `✅ **Ripooti Ni Yatumanirwo!**\n\n📋 **Nambari:** {{CASE_ID}}`,
        license: `✅ **Ombi Ni Yatumanirwo!**\n\n📋 **Nambari:** {{CASE_ID}}`,
      },
      luhya: {
        parking: `🎉 **Eshisalo Shiakererwe!**\n\n📋 **Nambari:** {{CASE_ID}}`,
        report: `✅ **Ripoti Yatumanirwe!**\n\n📋 **Nambari:** {{CASE_ID}}`,
        license: `✅ **Ombi Yatumanirwe!**\n\n📋 **Nambari:** {{CASE_ID}}`,
      },
    };

    const prompts = askPrompts[language] || askPrompts.en;
    const success = successResponses[language] || successResponses.en;

    if (needsMoreInfo && missingFields.length > 0) {
      const field = missingFields[0];
      return prompts[field] || prompts.location;
    }

    if (action === "create_request") {
      if (intent === "pay_parking") return success.parking;
      if (intent === "business_license") return success.license;
      return success.report;
    }

    return this.generateResponse(language, intent, entities, action, needsMoreInfo, missingFields);
  }

  private generateFinancialQueryResponse(language: Language, text: string, entities: Record<string, any>): string {
    const lowerText = text.toLowerCase();
    
    // Detect what kind of financial query this is
    if (/parking|maegesho|park|paka|gari/i.test(lowerText)) {
      return getFinancialResponse(language, "parking", {
        county: entities.location || "Nairobi",
      });
    }
    
    if (/market|soko|stall|vendor|biashara/i.test(lowerText)) {
      return getServiceInfoResponse(language, "market_fees", entities.location);
    }
    
    if (/license|leseni|permit|business/i.test(lowerText)) {
      return getServiceInfoResponse(language, "business_license", entities.location);
    }
    
    if (/bursary|scholarship|school|shule|fees|education|somo/i.test(lowerText)) {
      return getServiceInfoResponse(language, "bursary", entities.location);
    }
    
    if (/health|afya|hospital|clinic|hospitali/i.test(lowerText)) {
      return getServiceInfoResponse(language, "health_services", entities.location);
    }
    
    if (/water|maji|connection|bomba/i.test(lowerText)) {
      return getServiceInfoResponse(language, "water_connection", entities.location);
    }
    
    if (/land|rates|property|tax|kodi|ardhi/i.test(lowerText)) {
      return getServiceInfoResponse(language, "land_rates", entities.location);
    }
    
    // General financial response
    return getFinancialResponse(language, "general", {
      county: entities.location || "your county",
    });
  }

  private detectAnalyticsIntent(text: string): { intent: string; countySlug?: CountySlug; sector?: SectorKey } | null {
    const lowerText = text.toLowerCase();
    
    for (const { intent, patterns } of analyticsIntentPatterns) {
      for (const pattern of patterns) {
        if (pattern.test(lowerText)) {
          const countySlug = this.extractCountyFromText(lowerText);
          const sector = this.extractSectorFromText(lowerText);
          return { intent, countySlug, sector };
        }
      }
    }
    return null;
  }

  private extractCountyFromText(text: string): CountySlug | undefined {
    const lowerText = text.toLowerCase();
    for (const county of KENYA_COUNTIES) {
      if (lowerText.includes(county.name.toLowerCase()) || lowerText.includes(county.slug.replace(/_/g, " "))) {
        return county.slug as CountySlug;
      }
    }
    return undefined;
  }

  private extractSectorFromText(text: string): SectorKey | undefined {
    const lowerText = text.toLowerCase();
    for (const sector of SECTORS) {
      if (lowerText.includes(sector.name.toLowerCase()) || lowerText.includes(sector.key.replace(/_/g, " "))) {
        return sector.key as SectorKey;
      }
    }
    return undefined;
  }

  private generateAnalyticsResponse(analyticsIntent: string, countySlug?: CountySlug, sector?: SectorKey, language: Language = "en"): string {
    console.log(`[GovernmentConnectAI] Generating analytics response for: ${analyticsIntent}, county: ${countySlug}, sector: ${sector}`);
    
    try {
      switch (analyticsIntent) {
        case "county_report":
          return this.generateCountyReportResponse(countySlug, language);
        case "sla_risk":
          return this.generateSLARiskResponse(countySlug, language);
        case "revenue_leakage":
          return this.generateRevenueLeakageResponse(countySlug, language);
        case "dataset_summary":
          return this.generateDatasetSummaryResponse(countySlug, sector, language);
        case "performance_score":
          return this.generatePerformanceScoreResponse(countySlug, language);
        case "sector_analysis":
          return this.generateSectorAnalysisResponse(countySlug, sector, language);
        case "hotspot_detection":
          return this.generateHotspotResponse(countySlug, language);
        case "forecast":
          return this.generateForecastResponse(countySlug, sector, language);
        case "national_overview":
          return this.generateNationalOverviewResponse(language);
        case "budget_analysis":
          return this.generateBudgetAnalysisResponse(countySlug, language);
        case "project_status":
          return this.generateProjectStatusResponse(countySlug, sector, language);
        case "service_catalog":
          return this.generateServiceCatalogResponse(language);
        case "general_analytics":
          // If a county is detected, show county report, otherwise show menu
          if (countySlug) {
            return this.generateCountyReportResponse(countySlug, language);
          }
          return this.generateComprehensiveAnalyticsMenu(language);
        default:
          return this.generateComprehensiveAnalyticsMenu(language);
      }
    } catch (error) {
      console.error(`[GovernmentConnectAI] Analytics response error:`, error);
      return "I encountered an issue generating the analytics report. Please try again or specify a county/sector.";
    }
  }

  private generateComprehensiveAnalyticsMenu(language: Language = "en"): string {
    const scores = predictiveAnalytics.getCountyPerformanceScores();
    const topCounties = scores.slice(0, 3);
    const bottomCounties = scores.slice(-3).reverse();
    const avgScore = Math.round(scores.reduce((sum, s) => sum + s.overallScore, 0) / scores.length);
    
    let response = `📊 **Government Connect AI Analytics Center**\n`;
    response += `Last Updated: ${new Date().toLocaleDateString()}\n\n`;
    
    response += `**🇰🇪 National Quick Stats:**\n`;
    response += `• Counties Monitored: 47\n`;
    response += `• National Avg Performance: ${avgScore}%\n`;
    response += `• Top Performer: ${topCounties[0]?.countyName || 'N/A'} (${topCounties[0]?.overallScore || 0}%)\n`;
    response += `• Needs Support: ${bottomCounties[0]?.countyName || 'N/A'} (${bottomCounties[0]?.overallScore || 0}%)\n\n`;
    
    response += `**📋 Available Reports & Analytics:**\n\n`;
    response += `**County Intelligence:**\n`;
    response += `• "Nairobi county report" - Full county analysis\n`;
    response += `• "Kisumu performance" - Performance breakdown\n`;
    response += `• "Compare Mombasa and Nakuru" - County comparison\n\n`;
    
    response += `**Risk & Compliance:**\n`;
    response += `• "SLA risk analysis" - Service level breach risks\n`;
    response += `• "Revenue leakage Kiambu" - Collection anomalies\n`;
    response += `• "Hotspots in Machakos" - Emerging issues\n\n`;
    
    response += `**Planning & Forecasting:**\n`;
    response += `• "Forecast demand Nyeri" - Predictive analytics\n`;
    response += `• "Budget analysis Meru" - Financial insights\n`;
    response += `• "Project status Eldoret" - Implementation tracking\n\n`;
    
    response += `**Data & Services:**\n`;
    response += `• "Dataset summary" - Available data overview\n`;
    response += `• "Services catalog" - All available services\n`;
    response += `• "National overview" - 47-county summary\n\n`;
    
    response += `💡 **Try:** "Show me Nairobi county report" or "What are the SLA risks?"\n`;
    
    return response;
  }

  private generateCountyReportResponse(countySlug?: CountySlug, language: Language = "en"): string {
    const targetCounty = countySlug || "nairobi";
    const county = KENYA_COUNTIES.find(c => c.slug === targetCounty);
    if (!county) return "County not found. Please specify a valid county name.";

    const report = intelligenceEngine.generateCountyIntelligenceReport(county.code, county.name);
    const scores = predictiveAnalytics.getCountyPerformanceScores();
    const countyScore = scores.find(s => s.countySlug === targetCounty);
    
    let response = `📊 **${county.name} County Intelligence Report**\n`;
    response += `Generated: ${new Date().toLocaleDateString()}\n\n`;
    
    response += `**Overall Performance Score:** ${report.overallScore}%\n`;
    if (countyScore) {
      response += `**National Ranking:** #${countyScore.rank} of 47 counties\n`;
      response += `**Previous Ranking:** #${countyScore.previousRank}\n\n`;
    }
    
    response += `**📈 Sector Performance:**\n`;
    for (const sector of report.sectors.slice(0, 5)) {
      const riskIcon = sector.riskLevel === "critical" ? "🔴" : sector.riskLevel === "high" ? "🟠" : sector.riskLevel === "medium" ? "🟡" : "🟢";
      response += `${riskIcon} ${sector.name}: ${sector.score}% (${sector.trend} trend)\n`;
      response += `   - Total Issues: ${sector.totalIssues} | Resolved: ${sector.resolvedIssues} | Pending: ${sector.pendingIssues}\n`;
    }
    
    response += `\n**💰 Revenue Analysis:**\n`;
    response += `• Total Revenue: KES ${report.revenueAnalysis.totalRevenue.toLocaleString()}\n`;
    response += `• Projected Revenue: KES ${report.revenueAnalysis.projectedRevenue.toLocaleString()}\n`;
    response += `• Anomalies Detected: ${report.revenueAnalysis.anomaliesDetected}\n`;
    response += `• Top Revenue Source: ${report.revenueAnalysis.topRevenueSource}\n`;
    response += `• Leakage Risk: ${report.revenueAnalysis.leakageRisk}\n`;
    
    response += `\n**⚠️ Risk Alerts (${report.riskAlerts.length}):**\n`;
    for (const alert of report.riskAlerts.slice(0, 3)) {
      response += `• ${alert}\n`;
    }
    
    response += `\n**💡 Key Recommendations:**\n`;
    for (const rec of report.overallRecommendations.slice(0, 4)) {
      response += `• ${rec}\n`;
    }
    
    return response;
  }

  private generateSLARiskResponse(countySlug?: CountySlug, language: Language = "en"): string {
    const targetCounty = countySlug || "nairobi";
    const county = KENYA_COUNTIES.find(c => c.slug === targetCounty);
    if (!county) return "County not found. Please specify a valid county name.";

    const backlogRisks = predictiveAnalytics.predictBacklogRisk(targetCounty as CountySlug);
    
    let response = `⏱️ **SLA Risk Analysis - ${county.name} County**\n`;
    response += `Generated: ${new Date().toLocaleDateString()}\n\n`;
    
    const criticalRisks = backlogRisks.filter(r => r.riskLevel === "critical" || r.riskLevel === "high");
    const moderateRisks = backlogRisks.filter(r => r.riskLevel === "medium");
    const lowRisks = backlogRisks.filter(r => r.riskLevel === "low");
    
    response += `**Risk Summary:**\n`;
    response += `🔴 Critical/High Risk: ${criticalRisks.length} sectors\n`;
    response += `🟡 Medium Risk: ${moderateRisks.length} sectors\n`;
    response += `🟢 Low Risk: ${lowRisks.length} sectors\n\n`;
    
    response += `**🔴 Critical & High Risk Sectors:**\n`;
    for (const risk of criticalRisks) {
      const sectorName = SECTORS.find(s => s.key === risk.sector)?.name || risk.sector;
      response += `\n**${sectorName}**\n`;
      response += `• Current Backlog: ${risk.currentBacklog} cases\n`;
      response += `• Daily Inflow: ${risk.averageDailyInflow} | Daily Resolution: ${risk.averageDailyResolution}\n`;
      response += `• Days to SLA Breach: ${risk.daysToBreachSLA}\n`;
      response += `• Trend: ${risk.trend === "worsening" ? "📉 Worsening" : risk.trend === "improving" ? "📈 Improving" : "➡️ Stable"}\n`;
      response += `• Recommendation: ${risk.recommendation}\n`;
    }
    
    if (moderateRisks.length > 0) {
      response += `\n**🟡 Medium Risk Sectors:**\n`;
      for (const risk of moderateRisks.slice(0, 3)) {
        const sectorName = SECTORS.find(s => s.key === risk.sector)?.name || risk.sector;
        response += `• ${sectorName}: ${risk.currentBacklog} backlog, ${risk.daysToBreachSLA} days to breach\n`;
      }
    }
    
    response += `\n**💡 Immediate Actions Required:**\n`;
    response += `1. Deploy additional staff to critical sectors\n`;
    response += `2. Implement overtime schedules for high-backlog areas\n`;
    response += `3. Prioritize cases nearing SLA deadlines\n`;
    response += `4. Review and streamline approval workflows\n`;
    
    return response;
  }

  private generateRevenueLeakageResponse(countySlug?: CountySlug, language: Language = "en"): string {
    const targetCounty = countySlug || "nairobi";
    const county = KENYA_COUNTIES.find(c => c.slug === targetCounty);
    if (!county) return "County not found. Please specify a valid county name.";

    const leakageAlerts = predictiveAnalytics.detectRevenueLeakage(targetCounty as CountySlug);
    
    let response = `💰 **Revenue Leakage Analysis - ${county.name} County**\n`;
    response += `Generated: ${new Date().toLocaleDateString()}\n\n`;
    
    if (leakageAlerts.length === 0) {
      response += `✅ No significant revenue leakage detected.\n`;
      response += `All revenue streams are within expected parameters.\n\n`;
      response += `**Preventive Recommendations:**\n`;
      response += `• Continue regular monitoring of collection agents\n`;
      response += `• Maintain automated reconciliation processes\n`;
      response += `• Conduct quarterly audits\n`;
    } else {
      const totalLeakage = leakageAlerts.reduce((sum, a) => sum + a.leakageAmount, 0);
      
      response += `**⚠️ Alert Summary:**\n`;
      response += `• Total Potential Leakage: KES ${totalLeakage.toLocaleString()}\n`;
      response += `• Affected Sectors: ${leakageAlerts.length}\n\n`;
      
      for (const alert of leakageAlerts) {
        const riskIcon = alert.riskLevel === "critical" ? "🔴" : alert.riskLevel === "high" ? "🟠" : "🟡";
        const sectorName = SECTORS.find(s => s.key === alert.sector)?.name || alert.sector;
        
        response += `**${riskIcon} ${sectorName}**\n`;
        response += `• Expected Revenue: KES ${alert.expectedRevenue.toLocaleString()}\n`;
        response += `• Actual Revenue: KES ${alert.actualRevenue.toLocaleString()}\n`;
        response += `• Leakage Amount: KES ${alert.leakageAmount.toLocaleString()} (${alert.leakagePercent}%)\n`;
        response += `• Risk Level: ${alert.riskLevel.toUpperCase()}\n`;
        response += `• Possible Causes:\n`;
        for (const cause of alert.possibleCauses) {
          response += `  - ${cause}\n`;
        }
        response += `• Recommendations:\n`;
        for (const rec of alert.recommendations.slice(0, 2)) {
          response += `  - ${rec}\n`;
        }
        response += `\n`;
      }
    }
    
    return response;
  }

  private generateDatasetSummaryResponse(countySlug?: CountySlug, sector?: SectorKey, language: Language = "en"): string {
    const services = datasetLoader.getServiceCatalog();
    const slaRules = datasetLoader.getSLARules();
    const tariffs = datasetLoader.getRevenueTariffs();
    const kbEntries = datasetLoader.getKnowledgeBase();
    
    let response = `📊 **Government Connect Dataset Summary**\n`;
    response += `Generated: ${new Date().toLocaleDateString()}\n\n`;
    
    response += `**📋 Service Catalog:**\n`;
    response += `• Total Services: ${services.length}\n`;
    const departments = [...new Set(services.map(s => s.department))];
    response += `• Departments Covered: ${departments.length}\n`;
    response += `• Active Services: ${services.filter(s => s.status === "active").length}\n\n`;
    
    response += `**⏱️ SLA Configuration:**\n`;
    response += `• Total SLA Rules: ${slaRules.length}\n`;
    response += `• Categories Covered: ${[...new Set(slaRules.map(s => s.service_category))].length}\n`;
    response += `• Auto-Escalation Enabled: ${slaRules.filter(s => s.auto_escalate).length} rules\n\n`;
    
    response += `**💵 Revenue Tariffs:**\n`;
    response += `• Total Tariff Records: ${tariffs.length}\n`;
    response += `• Revenue Types: ${[...new Set(tariffs.map(t => t.revenue_type))].join(", ")}\n\n`;
    
    response += `**📚 Knowledge Base:**\n`;
    response += `• Total Entries: ${kbEntries.length}\n`;
    response += `• Categories: ${[...new Set(kbEntries.map(k => k.category))].join(", ")}\n\n`;
    
    response += `**🗂️ County Data Structure:**\n`;
    response += `• Counties: 47\n`;
    response += `• Sectors per County: ${SECTORS.length}\n`;
    response += `• Data Subfolders: raw_data, cleaned_data, metadata, documents, analytics\n\n`;
    
    if (countySlug) {
      const county = KENYA_COUNTIES.find(c => c.slug === countySlug);
      if (county) {
        response += `**${county.name} Specific Data:**\n`;
        const countyServices = services.filter(s => s.county === county.name || s.county === "All");
        response += `• Available Services: ${countyServices.length}\n`;
        const countyTariffs = tariffs.filter(t => t.county === county.name || t.county === "All");
        response += `• Applicable Tariffs: ${countyTariffs.length}\n`;
      }
    }
    
    return response;
  }

  private generatePerformanceScoreResponse(countySlug?: CountySlug, language: Language = "en"): string {
    const allScores = predictiveAnalytics.getCountyPerformanceScores();
    
    let response = `🏆 **County Performance Rankings**\n`;
    response += `Generated: ${new Date().toLocaleDateString()}\n\n`;
    
    if (countySlug) {
      const countyScore = allScores.find(s => s.countySlug === countySlug);
      if (countyScore) {
        response += `**${countyScore.countyName} Performance Details:**\n`;
        response += `• Overall Score: ${countyScore.overallScore}%\n`;
        response += `• National Rank: #${countyScore.rank} (Previous: #${countyScore.previousRank})\n`;
        response += `• Region: ${countyScore.region}\n\n`;
        
        response += `**Sector Breakdown:**\n`;
        for (const sector of countyScore.sectorScores.slice(0, 7)) {
          const sectorName = SECTORS.find(s => s.key === sector.sector)?.name || sector.sector;
          const trendIcon = sector.trend === "improving" ? "📈" : sector.trend === "declining" ? "📉" : "➡️";
          response += `• ${sectorName}: ${sector.score}% ${trendIcon}\n`;
        }
        
        response += `\n**Strengths:** ${countyScore.strengths.join(", ") || "N/A"}\n`;
        response += `**Areas for Improvement:** ${countyScore.weaknesses.join(", ") || "N/A"}\n\n`;
        
        response += `**Recommendations:**\n`;
        for (const rec of countyScore.recommendations) {
          response += `• ${rec}\n`;
        }
      }
    } else {
      response += `**🥇 Top 10 Performers:**\n`;
      for (const score of allScores.slice(0, 10)) {
        const movement = score.rank < score.previousRank ? "⬆️" : score.rank > score.previousRank ? "⬇️" : "➡️";
        response += `${score.rank}. ${score.countyName}: ${score.overallScore}% ${movement}\n`;
      }
      
      response += `\n**📉 Counties Needing Support:**\n`;
      for (const score of allScores.slice(-5).reverse()) {
        response += `${score.rank}. ${score.countyName}: ${score.overallScore}% - Focus on: ${score.weaknesses[0] || "general improvement"}\n`;
      }
      
      const avgScore = Math.round(allScores.reduce((sum, s) => sum + s.overallScore, 0) / allScores.length);
      response += `\n**National Average:** ${avgScore}%\n`;
    }
    
    return response;
  }

  private generateSectorAnalysisResponse(countySlug?: CountySlug, sector?: SectorKey, language: Language = "en"): string {
    const targetCounty = countySlug || "nairobi";
    const targetSector = sector || "health";
    
    const county = KENYA_COUNTIES.find(c => c.slug === targetCounty);
    const sectorInfo = SECTORS.find(s => s.key === targetSector);
    
    if (!county || !sectorInfo) {
      return "Please specify a valid county and sector for detailed analysis.";
    }
    
    const forecast = predictiveAnalytics.generateForecast(targetCounty as CountySlug, targetSector as SectorKey);
    const backlogRisks = predictiveAnalytics.predictBacklogRisk(targetCounty as CountySlug);
    const sectorRisk = backlogRisks.find(r => r.sector === targetSector);
    
    let response = `🔍 **${sectorInfo.name} Analysis - ${county.name}**\n`;
    response += `Generated: ${new Date().toLocaleDateString()}\n\n`;
    
    response += `**Sector Overview:**\n`;
    response += `• Description: ${sectorInfo.description}\n\n`;
    
    if (forecast) {
      response += `**📈 Forecast & Trends:**\n`;
      response += `• Current Value: ${forecast.currentValue}\n`;
      response += `• 7-Day Forecast: ${forecast.forecast7Days}\n`;
      response += `• 30-Day Forecast: ${forecast.forecast30Days}\n`;
      response += `• 90-Day Forecast: ${forecast.forecast90Days}\n`;
      response += `• Trend: ${forecast.trend === "increasing" ? "📈 Increasing" : forecast.trend === "decreasing" ? "📉 Decreasing" : "➡️ Stable"}\n`;
      response += `• Confidence Range: ${forecast.confidenceInterval.lower} - ${forecast.confidenceInterval.upper}\n`;
      response += `• Seasonal Factor: ${forecast.seasonalFactor}\n\n`;
    }
    
    if (sectorRisk) {
      const riskIcon = sectorRisk.riskLevel === "critical" ? "🔴" : sectorRisk.riskLevel === "high" ? "🟠" : sectorRisk.riskLevel === "medium" ? "🟡" : "🟢";
      response += `**⚠️ Service Backlog Risk:**\n`;
      response += `• Risk Level: ${riskIcon} ${sectorRisk.riskLevel.toUpperCase()}\n`;
      response += `• Current Backlog: ${sectorRisk.currentBacklog} cases\n`;
      response += `• Days to SLA Breach: ${sectorRisk.daysToBreachSLA}\n`;
      response += `• Trend: ${sectorRisk.trend}\n`;
      response += `• Recommendation: ${sectorRisk.recommendation}\n\n`;
    }
    
    const relevantServices = datasetLoader.getServiceCatalog().filter(s => 
      s.department.toLowerCase().includes(targetSector.split("_")[0]) ||
      s.service_category.toLowerCase().includes(targetSector.split("_")[0])
    );
    
    if (relevantServices.length > 0) {
      response += `**📋 Available Services (${relevantServices.length}):**\n`;
      for (const service of relevantServices.slice(0, 5)) {
        response += `• ${service.service_name}: KES ${service.fee_ksh.toLocaleString()} (${service.processing_days} days)\n`;
      }
    }
    
    return response;
  }

  private generateHotspotResponse(countySlug?: CountySlug, language: Language = "en"): string {
    const targetCounty = countySlug || "nairobi";
    const county = KENYA_COUNTIES.find(c => c.slug === targetCounty);
    if (!county) return "County not found. Please specify a valid county name.";

    const hotspots = predictiveAnalytics.detectEmergingHotspots(targetCounty as CountySlug);
    
    let response = `🔥 **Emerging Hotspots - ${county.name} County**\n`;
    response += `Generated: ${new Date().toLocaleDateString()}\n\n`;
    
    if (hotspots.length === 0) {
      response += `✅ No significant emerging hotspots detected.\n`;
      response += `All areas are operating within normal parameters.\n`;
    } else {
      const criticalHotspots = hotspots.filter(h => h.riskLevel === "critical" || h.riskLevel === "high");
      
      response += `**Summary:**\n`;
      response += `• Total Hotspots Detected: ${hotspots.length}\n`;
      response += `• Critical/High Risk: ${criticalHotspots.length}\n\n`;
      
      response += `**🔴 Hotspot Details:**\n`;
      for (const hotspot of hotspots) {
        const riskIcon = hotspot.riskLevel === "critical" ? "🔴" : hotspot.riskLevel === "high" ? "🟠" : hotspot.riskLevel === "medium" ? "🟡" : "🟢";
        response += `\n**${riskIcon} ${hotspot.wardName}**\n`;
        response += `• Issue Type: ${hotspot.issueType}\n`;
        response += `• Current Incidents: ${hotspot.incidentCount} (Previous: ${hotspot.previousPeriodCount})\n`;
        response += `• Growth Rate: +${hotspot.growthRate}%\n`;
        response += `• Risk Score: ${hotspot.riskScore}/100\n`;
        response += `• Predicted Next Week: ${hotspot.predictedNextWeek} incidents\n`;
        response += `• Action: ${hotspot.recommendation}\n`;
      }
    }
    
    response += `\n**💡 General Recommendations:**\n`;
    response += `• Increase monitoring in identified areas\n`;
    response += `• Deploy rapid response teams to critical hotspots\n`;
    response += `• Engage community leaders for preventive measures\n`;
    
    return response;
  }

  private generateForecastResponse(countySlug?: CountySlug, sector?: SectorKey, language: Language = "en"): string {
    const targetCounty = countySlug || "nairobi";
    const county = KENYA_COUNTIES.find(c => c.slug === targetCounty);
    if (!county) return "County not found. Please specify a valid county name.";

    let response = `📈 **Service Demand Forecast - ${county.name}**\n`;
    response += `Generated: ${new Date().toLocaleDateString()}\n\n`;
    
    const sectorsToForecast = sector ? [sector] : ["health", "water_forestry_natural_resources", "transport_infrastructure_energy", "education", "environment_climate_change"] as SectorKey[];
    
    for (const sectorKey of sectorsToForecast) {
      const forecast = predictiveAnalytics.generateForecast(targetCounty as CountySlug, sectorKey);
      const sectorName = SECTORS.find(s => s.key === sectorKey)?.name || sectorKey;
      
      if (forecast) {
        const trendIcon = forecast.trend === "increasing" ? "📈" : forecast.trend === "decreasing" ? "📉" : "➡️";
        response += `**${sectorName}** ${trendIcon}\n`;
        response += `• Current: ${forecast.currentValue}\n`;
        response += `• 7 Days: ${forecast.forecast7Days}\n`;
        response += `• 30 Days: ${forecast.forecast30Days}\n`;
        response += `• 90 Days: ${forecast.forecast90Days}\n`;
        response += `• Confidence: ${forecast.confidenceInterval.lower}-${forecast.confidenceInterval.upper}\n\n`;
      }
    }
    
    response += `**Planning Recommendations:**\n`;
    response += `• Adjust staffing levels based on forecast trends\n`;
    response += `• Pre-position resources in high-demand areas\n`;
    response += `• Prepare budget reallocations for increasing sectors\n`;
    
    return response;
  }

  private generateNationalOverviewResponse(language: Language = "en"): string {
    const summary = predictiveAnalytics.getNationalSummary();
    const nationalReport = intelligenceEngine.generateNationalReport();
    
    let response = `🇰🇪 **National Overview - All 47 Counties**\n`;
    response += `Generated: ${new Date().toLocaleDateString()}\n\n`;
    
    response += `**Overall Statistics:**\n`;
    response += `• Counties Monitored: ${summary.totalCounties}\n`;
    response += `• National Average Score: ${summary.averageScore}%\n\n`;
    
    response += `**🏆 Top Performing Counties:**\n`;
    for (const county of summary.topPerformers) {
      response += `• ${county.name}: ${county.score}%\n`;
    }
    
    response += `\n**📉 Counties Requiring Support:**\n`;
    for (const county of summary.criticalCounties) {
      response += `• ${county.name}: ${county.score}%\n`;
    }
    
    response += `\n**📊 Sector Performance (National Average):**\n`;
    for (const sector of summary.sectorOverview.slice(0, 7)) {
      const statusIcon = sector.avgScore >= 70 ? "🟢" : sector.avgScore >= 50 ? "🟡" : "🔴";
      response += `${statusIcon} ${sector.sector}: ${sector.avgScore}% (${sector.criticalCount} critical counties)\n`;
    }
    
    response += `\n**⚠️ Active Alerts:**\n`;
    for (const alert of summary.alerts) {
      const icon = alert.severity === "critical" ? "🔴" : alert.severity === "high" ? "🟠" : "🟡";
      response += `${icon} ${alert.type}: ${alert.count} alerts\n`;
    }
    
    response += `\n**💡 National Recommendations:**\n`;
    for (const rec of nationalReport.nationalRecommendations.slice(0, 4)) {
      response += `• ${rec}\n`;
    }
    
    return response;
  }

  private generateBudgetAnalysisResponse(countySlug?: CountySlug, language: Language = "en"): string {
    const targetCounty = countySlug || "nairobi";
    const county = KENYA_COUNTIES.find(c => c.slug === targetCounty);
    if (!county) return "County not found. Please specify a valid county name.";

    const report = intelligenceEngine.generateCountyIntelligenceReport(county.code, county.name);
    
    let response = `💰 **Budget & Finance Analysis - ${county.name}**\n`;
    response += `Generated: ${new Date().toLocaleDateString()}\n\n`;
    
    response += `**Revenue Overview:**\n`;
    response += `• Total Revenue: KES ${report.revenueAnalysis.totalRevenue.toLocaleString()}\n`;
    response += `• Projected Revenue: KES ${report.revenueAnalysis.projectedRevenue.toLocaleString()}\n`;
    response += `• Top Revenue Source: ${report.revenueAnalysis.topRevenueSource}\n`;
    response += `• Revenue Anomalies: ${report.revenueAnalysis.anomaliesDetected}\n`;
    response += `• Leakage Risk Assessment: ${report.revenueAnalysis.leakageRisk}\n\n`;
    
    const tariffs = datasetLoader.getRevenueTariffs();
    const countyTariffs = tariffs.filter(t => t.county === county.name || t.county === "All");
    
    response += `**Revenue Streams Configured:**\n`;
    const revenueTypes = [...new Set(countyTariffs.map(t => t.revenue_type))];
    for (const type of revenueTypes) {
      const typeTariffs = countyTariffs.filter(t => t.revenue_type === type);
      response += `• ${type}: ${typeTariffs.length} tariff categories\n`;
    }
    
    response += `\n**Budget Recommendations:**\n`;
    response += `• Monitor high-risk revenue streams closely\n`;
    response += `• Implement automated collection verification\n`;
    response += `• Review tariff structures for optimization\n`;
    response += `• Deploy revenue analytics dashboards\n`;
    
    return response;
  }

  private generateProjectStatusResponse(countySlug?: CountySlug, sector?: SectorKey, language: Language = "en"): string {
    const targetCounty = countySlug || "nairobi";
    const county = KENYA_COUNTIES.find(c => c.slug === targetCounty);
    if (!county) return "County not found. Please specify a valid county name.";

    const report = intelligenceEngine.generateCountyIntelligenceReport(county.code, county.name);
    
    let response = `📋 **Projects & Initiatives - ${county.name}**\n`;
    response += `Generated: ${new Date().toLocaleDateString()}\n\n`;
    
    response += `**Sector-wise Project Status:**\n\n`;
    
    for (const sectorReport of report.sectors.slice(0, 7)) {
      const statusIcon = sectorReport.riskLevel === "critical" ? "🔴" : sectorReport.riskLevel === "high" ? "🟠" : sectorReport.riskLevel === "medium" ? "🟡" : "🟢";
      response += `**${statusIcon} ${sectorReport.name}**\n`;
      response += `• Total Issues/Projects: ${sectorReport.totalIssues}\n`;
      response += `• Completed/Resolved: ${sectorReport.resolvedIssues}\n`;
      response += `• In Progress/Pending: ${sectorReport.pendingIssues}\n`;
      response += `• Performance: ${sectorReport.score}% | Trend: ${sectorReport.trend}\n`;
      
      if (sectorReport.criticalFindings.length > 0) {
        response += `• Key Findings: ${sectorReport.criticalFindings[0]}\n`;
      }
      response += `\n`;
    }
    
    response += `**Overall Recommendations:**\n`;
    for (const rec of report.overallRecommendations.slice(0, 3)) {
      response += `• ${rec}\n`;
    }
    
    return response;
  }

  private generateServiceCatalogResponse(language: Language = "en"): string {
    const services = datasetLoader.getServiceCatalog();
    const activeServices = services.filter(s => s.status === "active");
    
    let response = `📋 **Government Connect Service Catalog**\n`;
    response += `Total Available Services: ${activeServices.length}\n\n`;
    
    const byDepartment: Record<string, typeof services> = {};
    for (const service of activeServices) {
      if (!byDepartment[service.department]) byDepartment[service.department] = [];
      byDepartment[service.department].push(service);
    }
    
    for (const [dept, deptServices] of Object.entries(byDepartment)) {
      response += `**${dept} Department (${deptServices.length} services):**\n`;
      for (const service of deptServices.slice(0, 3)) {
        const feeText = service.fee_ksh > 0 ? `KES ${service.fee_ksh.toLocaleString()}` : "Free";
        response += `• ${service.service_name}: ${feeText}\n`;
        response += `  ${service.description}\n`;
      }
      response += `\n`;
    }
    
    response += `**How to Access Services:**\n`;
    response += `• Mobile App: Download Government Connect\n`;
    response += `• USSD: Dial *384#\n`;
    response += `• WhatsApp: +254 700 000 000\n`;
    response += `• In Person: Visit your local county office\n`;
    
    return response;
  }

  private generateGeneralAnalyticsResponse(language: Language = "en"): string {
    return this.generateComprehensiveAnalyticsMenu(language);
  }

  private intentToCategory(intent: RequestIntent): string {
    const categoryMap: Record<string, string> = {
      pay_parking: "revenue",
      pay_market_fee: "revenue",
      business_license: "revenue",
      report_garbage: "environment",
      noise_complaint: "environment",
      report_street_light: "infrastructure",
      report_road: "infrastructure",
      report_water: "water",
      health_service: "health",
      bursary_scholarship: "education",
      security_issue: "security",
      corruption_report: "security",
      emergency: "emergency",
      general_info: "general",
      track_case: "general",
    };
    return categoryMap[intent] || "general";
  }

  private generateSummary(intent: RequestIntent, entities: Record<string, any>): string {
    const parts: string[] = [];

    if (intent === "pay_parking" && entities.plate_number) {
      parts.push(`Parking payment for ${entities.plate_number}`);
      if (entities.parking_duration) parts.push(`(${entities.parking_duration})`);
      if (entities.parking_zone || entities.location) parts.push(`at ${entities.parking_zone || entities.location}`);
    } else {
      parts.push(intent.replace(/_/g, " "));
      if (entities.location) parts.push(`at ${entities.location}`);
    }

    return parts.join(" ");
  }

  private generateSmartResponse(
    language: Language,
    intent: RequestIntent,
    entities: Record<string, any>,
    userText: string
  ): string {
    const greetings: Record<Language, string[]> = {
      en: ["hello", "hi", "hey", "good morning", "good afternoon", "good evening"],
      sw: ["habari", "jambo", "salama", "mambo"],
      luo: ["oyawore", "misawa", "nadi", "ber"],
      kikuyu: ["wega", "ni wega", "uhoro"],
      kisii: ["mbwayaya", "bwakire"],
      kalenjin: ["sait", "chamge"],
      meru: ["wega", "muga"],
      luhya: ["mwayaya", "murembe"],
    };

    const lowerText = userText.toLowerCase();
    const isGreeting = greetings[language]?.some(g => lowerText.includes(g)) || 
                       greetings.en.some(g => lowerText.includes(g));

    if (isGreeting && intent === "general_info") {
      return this.generateWelcomeResponse(language);
    }

    if (/thank|asante|erokamano|nĩ wega|ase|kongoi|tigwo|nasaba/i.test(lowerText)) {
      const thankResponses: Record<Language, string> = {
        en: "You're welcome! 😊 Anything else?",
        sw: "Karibu! 😊 Kitu kingine?",
        luo: "Erokamano! 😊 Gima moro?",
        kikuyu: "Nĩ wega! 😊 Kĩndu kĩngĩ?",
        kisii: "Ase! 😊 Ekindi?",
        kalenjin: "Kongoi! 😊 Nee alak?",
        meru: "Tigwo! 😊 Kindu kingi?",
        luhya: "Nasaba! 😊 Shindi?",
      };
      return thankResponses[language] || thankResponses.en;
    }

    // Check for analytics/reporting intents first
    const analyticsIntent = this.detectAnalyticsIntent(userText);
    if (analyticsIntent) {
      console.log(`[AI] Analytics Intent Detected: ${analyticsIntent.intent}`);
      return this.generateAnalyticsResponse(analyticsIntent.intent, analyticsIntent.countySlug, analyticsIntent.sector, language);
    }

    // Try knowledge base for general info queries
    if (intent === "general_info") {
      const kbResults = datasetLoader.searchKnowledgeBase(userText, language);
      if (kbResults.length > 0) {
        const answer = datasetLoader.getKnowledgeAnswer(kbResults[0].kb_id, language);
        if (answer) {
          console.log(`[AI] Knowledge Base Match: ${kbResults[0].kb_id}`);
          return answer;
        }
      }
      
      // Check for vague queries that need detailed response
      if (/what can you|help me|what do you do|capabilities|features|ai ready|government connect/i.test(lowerText)) {
        return this.generateCapabilitiesResponse(language);
      }
    }

    return "";
  }

  getServiceInfo(serviceId: string): { name: string; fee: number; processingDays: number } | null {
    const service = datasetLoader.getServiceById(serviceId);
    if (!service) return null;
    return {
      name: service.service_name,
      fee: service.fee_ksh,
      processingDays: service.processing_days
    };
  }

  getSLAInfo(category: string, priority: string = "normal"): { responseHours: number; resolutionHours: number } | null {
    const sla = datasetLoader.getSLAByCategory(category, priority);
    if (!sla) return null;
    return {
      responseHours: sla.response_time_hours,
      resolutionHours: sla.resolution_time_hours
    };
  }

  getTariffInfo(county: string, revenueType: string, zone: string = "All"): { rate: string; unit: string } | null {
    const tariff = datasetLoader.getTariff(county, revenueType, zone);
    if (!tariff) return null;
    return {
      rate: tariff.rate_ksh,
      unit: tariff.unit
    };
  }

  private generateWelcomeResponse(language: Language): string {
    const scores = predictiveAnalytics.getCountyPerformanceScores();
    const avgScore = Math.round(scores.reduce((sum, s) => sum + s.overallScore, 0) / scores.length);
    const topCounty = scores[0];
    
    const responses: Record<Language, string> = {
      en: `🇰🇪 **GOVERNMENT CONNECT INTELLIGENCE**\n\nI am Kenya's official Devolution Intelligence System with real-time data access across all 47 counties.\n\n**📊 LIVE NATIONAL STATUS:**\n• Performance Index: ${avgScore}%\n• Top Performer: ${topCounty?.countyName || 'N/A'} (${topCounty?.overallScore || 0}%)\n• Counties Monitored: 47\n• Sectors Tracked: 14\n\n**🔍 I PROVIDE SPECIFIC, DATA-GROUNDED ANSWERS:**\n\n**County Intelligence:**\n• "Nairobi county report" → Full analysis with metrics\n• "SLA risks Kisumu" → Service breach predictions\n• "Revenue leakage Kiambu" → Collection anomalies\n\n**Citizen Services:**\n• "Pay parking KAB 123C at CBD" → Process payment\n• "Report pothole Westlands" → Log with case number\n• "Track case GC-2024-XXX" → Real-time status\n\n**⚠️ I DO NOT give vague answers.**\nI provide exact figures, specific departments, actual fees, and real processing times.\n\nWhat specific information do you need?`,
      sw: `🇰🇪 **Karibu Government Connect AI**\n\nMimi ni msaidizi wako wa akili kwa kaunti zote 47 za Kenya.\n\n**📊 Takwimu za Haraka:**\n• Wastani wa Kitaifa: ${avgScore}%\n• Kaunti Bora: ${topCounty?.countyName || 'N/A'}\n\n**Ninaweza kusaidia na:**\n• Malipo ya parking, soko, leseni\n• Ripoti matatizo\n• Fuatilia kesi yako\n• Ripoti za kaunti na uchambuzi\n\nUnahitaji msaada gani leo?`,
      luo: `🇰🇪 **Oyawore! Government Connect AI**\n\nAn e jakony mar rieko mar kaunti duto 47 mag Kenya.\n\n**📊 Nambni:**\n• Wastani: ${avgScore}%\n• Kaunti Maber: ${topCounty?.countyName || 'N/A'}\n\nIdwaro kony mar ango kawuono?`,
      kikuyu: `🇰🇪 **Wega! Government Connect AI**\n\nNdĩ mũteithia waku wa kaunti ciothe 47 cia Kenya.\n\n**📊 Nambari:**\n• Wastani: ${avgScore}%\n\nŨrenda ũteithio ũriku ũmũthĩ?`,
      kisii: `🇰🇪 **Mbwayaya! Government Connect AI**\n\nNdi omoteithia bwao bwa kaunti chisoe 47 chia Kenya.\n\nOnoenda oboteithio bwa ekiaro?`,
      kalenjin: `🇰🇪 **Sait! Government Connect AI**\n\nAne jakonyot ne kounti 47 che Kenya.\n\nIn konai kony ne ata leel?`,
      meru: `🇰🇪 **Wega! Government Connect AI**\n\nNdi muteithia waku wa kaunti ciothe 47 cia Kenya.\n\nUrenda uteithio uriku umuthi?`,
      luhya: `🇰🇪 **Mwayaya! Government Connect AI**\n\nNdi omukhoyi wao wa kaunti tsisoe 47 tsia Kenya.\n\nOyanza obukhonyi bwa ekialo?`,
    };
    return responses[language] || responses.en;
  }

  private generateCapabilitiesResponse(language: Language): string {
    const services = datasetLoader.getServiceCatalog();
    const activeServices = services.filter(s => s.status === "active").length;
    const scores = predictiveAnalytics.getCountyPerformanceScores();
    const avgScore = Math.round(scores.reduce((sum, s) => sum + s.overallScore, 0) / scores.length);
    
    const topCounty = scores[0];
    const bottomCounty = scores[scores.length - 1];
    const tariffs = datasetLoader.getRevenueTariffs();
    const slaRules = datasetLoader.getSLARules();
    
    return `🇰🇪 **GOVERNMENT CONNECT INTELLIGENCE SYSTEM**\n\n**⚠️ I am NOT a generic chatbot.** I am Kenya's official Devolution Intelligence System with REAL-TIME data access.\n\n**📊 LIVE SYSTEM STATUS (${new Date().toLocaleDateString()}):**\n• Counties Active: 47\n• Services Catalogued: ${activeServices}\n• SLA Rules: ${slaRules.length}\n• Revenue Tariffs: ${tariffs.length}\n• National Performance: ${avgScore}%\n• Top: ${topCounty?.countyName || 'N/A'} (${topCounty?.overallScore || 0}%)\n• Alert: ${bottomCounty?.countyName || 'N/A'} (${bottomCounty?.overallScore || 0}%)\n\n**🔍 I PROVIDE SPECIFIC, DATA-GROUNDED ANSWERS:**\n\n**COUNTY INTELLIGENCE:**\n• "Nairobi county report" → Detailed metrics & analysis\n• "SLA risks Kisumu" → Breach predictions with dates\n• "Revenue leakage Kiambu" → Amounts & anomalies\n• "Compare Mombasa vs Nakuru" → Side-by-side data\n\n**RISK & COMPLIANCE:**\n• "Backlog analysis" → Pending cases by department\n• "Hotspots Machakos" → Emerging issue areas\n• "Performance trends" → Trajectory analysis\n\n**PREDICTIVE ANALYTICS:**\n• "Forecast Nyeri" → 7/30/90-day projections\n• "Health sector trends" → Demand patterns\n\n**CITIZEN SERVICES:**\n• "Pay parking KAB 123C CBD" → Direct processing\n• "Report road issue Westlands" → Case logging\n• "Track case GC-2024-XXX" → Real-time status\n\n**❌ I WILL NOT:**\n• Give vague "it depends" answers\n• Provide generic motivational responses\n• Guess when data is unavailable\n\n**💡 TRY NOW:** "Show me Nairobi county report" or "What are the SLA risks?"\n\nI cite specific metrics, percentages, and recommendations.`;
  }
}

export const governmentConnectAI = new GovernmentConnectAI();
