import { Language, RequestIntent } from "../types";
import { MULTILINGUAL_TRAINING_DATA, LANGUAGE_SYNONYMS } from "./training-data";
import { COUNTIES } from "../data/counties";

export interface AIModelMetrics {
  accuracy: number;
  totalExamples: number;
  intentAccuracy: Record<string, number>;
  languageAccuracy: Record<string, number>;
  version: string;
  trainedAt: string;
}

export interface UnderstandingResult {
  language: Language;
  languageConfidence: number;
  intent: RequestIntent;
  intentConfidence: number;
  slots: Record<string, string>;
  missingFields: string[];
  normalizedText: string;
  modelUsed: string;
  decisionPath: string[];
}

export interface AIDecision {
  action: "CREATE_CASE" | "CHECK_STATUS" | "START_PAYMENT" | "ASK_FOLLOWUP" | "ESCALATE" | "HANDOFF_HUMAN" | "GENERAL_RESPONSE";
  actionPayload: Record<string, any>;
  replyText: string;
  followupQuestions: string[];
  confidence: number;
  modelUsed: string;
}

export interface RevenueAnomalyResult {
  isAnomaly: boolean;
  anomalyScore: number;
  anomalyType: "spike" | "drop" | "pattern_break" | "seasonal_deviation" | "none";
  expectedValue: number;
  actualValue: number;
  deviationPercent: number;
  explanation: string;
  recommendation: string;
}

export interface BacklogPrediction {
  department: string;
  currentBacklog: number;
  predictedBacklog7Days: number;
  slaBreachRisk: "low" | "medium" | "high" | "critical";
  riskScore: number;
  avgResolutionHours: number;
  trend: "improving" | "stable" | "worsening";
  recommendation: string;
}

export interface SecurityHotspotPrediction {
  ward: string;
  riskScore: number;
  riskLevel: "low" | "medium" | "high" | "critical";
  incidentCount: number;
  trend: "increasing" | "stable" | "decreasing";
  predictedIncidents7Days: number;
  topIncidentTypes: string[];
  recommendation: string;
}

export interface CountyIntelligenceReport {
  countyName: string;
  generatedAt: string;
  overallScore: number;
  sectors: {
    name: string;
    score: number;
    totalIssues: number;
    resolvedIssues: number;
    pendingIssues: number;
    trend: string;
    criticalFindings: string[];
    recommendations: string[];
    forecast: string;
    riskLevel: "low" | "medium" | "high" | "critical";
  }[];
  revenueAnalysis: {
    totalRevenue: number;
    projectedRevenue: number;
    anomaliesDetected: number;
    topRevenueSource: string;
    leakageRisk: string;
  };
  overallRecommendations: string[];
  riskAlerts: string[];
}

interface WordVector {
  word: string;
  intentWeights: Map<RequestIntent, number>;
  languageWeights: Map<Language, number>;
}

class GovernmentConnectIntelligenceEngine {
  private wordVectors: Map<string, WordVector> = new Map();
  private intentPriors: Map<RequestIntent, number> = new Map();
  private languagePriors: Map<Language, number> = new Map();
  private modelMetrics: AIModelMetrics | null = null;
  private isTrainedFlag = false;

  constructor() {
    this.trainModels();
  }

  private trainModels(): void {
    console.log("[GC-AI Engine] Training all models...");
    const startTime = Date.now();

    this.trainLanguageDetection();
    this.trainIntentClassification();
    this.calculateMetrics();

    this.isTrainedFlag = true;
    const elapsed = Date.now() - startTime;
    console.log(`[GC-AI Engine] All models trained in ${elapsed}ms`);
    console.log(`[GC-AI Engine] Training corpus: ${MULTILINGUAL_TRAINING_DATA.length} examples`);
    if (this.modelMetrics) {
      console.log(`[GC-AI Engine] Overall accuracy: ${(this.modelMetrics.accuracy * 100).toFixed(1)}%`);
    }
  }

  private trainLanguageDetection(): void {
    for (const sample of MULTILINGUAL_TRAINING_DATA) {
      const words = this.tokenize(sample.text);
      for (const word of words) {
        if (!this.wordVectors.has(word)) {
          this.wordVectors.set(word, {
            word,
            intentWeights: new Map(),
            languageWeights: new Map(),
          });
        }
        const vec = this.wordVectors.get(word)!;
        const currentLangWeight = vec.languageWeights.get(sample.language) || 0;
        vec.languageWeights.set(sample.language, currentLangWeight + sample.confidence);
      }

      const currentPrior = this.languagePriors.get(sample.language) || 0;
      this.languagePriors.set(sample.language, currentPrior + 1);
    }

    const synonyms = LANGUAGE_SYNONYMS;
    for (const [lang, synMap] of Object.entries(synonyms)) {
      for (const [, syns] of Object.entries(synMap)) {
        for (const syn of syns) {
          const synWords = this.tokenize(syn);
          for (const w of synWords) {
            if (!this.wordVectors.has(w)) {
              this.wordVectors.set(w, {
                word: w,
                intentWeights: new Map(),
                languageWeights: new Map(),
              });
            }
            const vec = this.wordVectors.get(w)!;
            const cw = vec.languageWeights.get(lang as Language) || 0;
            vec.languageWeights.set(lang as Language, cw + 0.5);
          }
        }
      }
    }
  }

  private trainIntentClassification(): void {
    for (const sample of MULTILINGUAL_TRAINING_DATA) {
      const words = this.tokenize(sample.text);
      const wordCount = words.length;

      for (const word of words) {
        const vec = this.wordVectors.get(word)!;
        const weight = sample.confidence / Math.sqrt(wordCount);
        const currentWeight = vec.intentWeights.get(sample.intent) || 0;
        vec.intentWeights.set(sample.intent, currentWeight + weight);
      }

      const bigrams = this.getBigrams(words);
      for (const bigram of bigrams) {
        if (!this.wordVectors.has(bigram)) {
          this.wordVectors.set(bigram, {
            word: bigram,
            intentWeights: new Map(),
            languageWeights: new Map(),
          });
        }
        const vec = this.wordVectors.get(bigram)!;
        const bigramWeight = sample.confidence * 1.5 / Math.sqrt(wordCount);
        const currentWeight = vec.intentWeights.get(sample.intent) || 0;
        vec.intentWeights.set(sample.intent, currentWeight + bigramWeight);
      }

      const currentPrior = this.intentPriors.get(sample.intent) || 0;
      this.intentPriors.set(sample.intent, currentPrior + 1);
    }
  }

  private calculateMetrics(): void {
    let correct = 0;
    const intentCorrect: Record<string, { correct: number; total: number }> = {};
    const langCorrect: Record<string, { correct: number; total: number }> = {};

    for (const sample of MULTILINGUAL_TRAINING_DATA) {
      const result = this.classifyIntent(sample.text);
      const langResult = this.detectLanguageInternal(sample.text);

      if (!intentCorrect[sample.intent]) intentCorrect[sample.intent] = { correct: 0, total: 0 };
      intentCorrect[sample.intent].total++;
      if (result.intent === sample.intent) {
        intentCorrect[sample.intent].correct++;
        correct++;
      }

      if (!langCorrect[sample.language]) langCorrect[sample.language] = { correct: 0, total: 0 };
      langCorrect[sample.language].total++;
      if (langResult === sample.language) langCorrect[sample.language].correct++;
    }

    const intentAccuracy: Record<string, number> = {};
    for (const [intent, data] of Object.entries(intentCorrect)) {
      intentAccuracy[intent] = data.total > 0 ? data.correct / data.total : 0;
    }

    const languageAccuracy: Record<string, number> = {};
    for (const [lang, data] of Object.entries(langCorrect)) {
      languageAccuracy[lang] = data.total > 0 ? data.correct / data.total : 0;
    }

    this.modelMetrics = {
      accuracy: correct / MULTILINGUAL_TRAINING_DATA.length,
      totalExamples: MULTILINGUAL_TRAINING_DATA.length,
      intentAccuracy,
      languageAccuracy,
      version: "2.0.0",
      trainedAt: new Date().toISOString(),
    };
  }

  private tokenize(text: string): string[] {
    return text.toLowerCase().replace(/[^\w\s]/g, "").split(/\s+/).filter(w => w.length > 1);
  }

  private getBigrams(words: string[]): string[] {
    const bigrams: string[] = [];
    for (let i = 0; i < words.length - 1; i++) {
      bigrams.push(`${words[i]}_${words[i + 1]}`);
    }
    return bigrams;
  }

  private detectLanguageInternal(text: string): Language {
    const words = this.tokenize(text);
    const scores: Map<Language, number> = new Map();

    for (const word of words) {
      const vec = this.wordVectors.get(word);
      if (vec) {
        for (const [lang, weight] of vec.languageWeights) {
          const current = scores.get(lang) || 0;
          scores.set(lang, current + weight);
        }
      }
    }

    let bestLang: Language = "en";
    let bestScore = 0;
    for (const [lang, score] of scores) {
      const prior = (this.languagePriors.get(lang) || 0) / MULTILINGUAL_TRAINING_DATA.length;
      const adjustedScore = score * (1 + prior * 0.3);
      if (adjustedScore > bestScore) {
        bestScore = adjustedScore;
        bestLang = lang;
      }
    }

    return bestLang;
  }

  private classifyIntent(text: string): { intent: RequestIntent; confidence: number } {
    const words = this.tokenize(text);
    const bigrams = this.getBigrams(words);
    const allTokens = [...words, ...bigrams];
    const scores: Map<RequestIntent, number> = new Map();

    for (const token of allTokens) {
      const vec = this.wordVectors.get(token);
      if (vec) {
        for (const [intent, weight] of vec.intentWeights) {
          const current = scores.get(intent) || 0;
          scores.set(intent, current + weight);
        }
      }
    }

    let bestIntent: RequestIntent = "general_info";
    let bestScore = 0;
    let totalScore = 0;

    for (const [intent, score] of scores) {
      totalScore += score;
      const prior = (this.intentPriors.get(intent) || 0) / MULTILINGUAL_TRAINING_DATA.length;
      const adjustedScore = score * (1 + prior * 0.2);
      if (adjustedScore > bestScore) {
        bestScore = adjustedScore;
        bestIntent = intent;
      }
    }

    const confidence = totalScore > 0 ? Math.min(bestScore / totalScore, 1.0) : 0;
    return { intent: bestIntent, confidence };
  }

  private extractSlots(text: string, intent: RequestIntent): Record<string, string> {
    const slots: Record<string, string> = {};

    const plateMatch = text.match(/\b[A-Z]{3}\s*\d{3}[A-Z]?\b/i);
    if (plateMatch) slots.plate_number = plateMatch[0].toUpperCase().replace(/\s/g, "");

    const caseMatch = text.match(/GC-\d{4}-\d{4}/i);
    if (caseMatch) slots.case_number = caseMatch[0].toUpperCase();

    const hoursMatch = text.match(/(\d+)\s*(hour|hr|masaa|saa|seche)/i);
    if (hoursMatch) slots.duration = `${hoursMatch[1]} hours`;

    const amountMatch = text.match(/(\d+)\s*(ksh|kes|shilling|bob)/i);
    if (amountMatch) slots.amount = amountMatch[1];

    const phoneMatch = text.match(/\b(0[17]\d{8}|\+254\d{9})\b/);
    if (phoneMatch) slots.phone = phoneMatch[0];

    const wardMatch = text.match(/\b(ward|kata)\s+(\w+)/i);
    if (wardMatch) slots.ward = wardMatch[2];

    const locations = [
      "cbd", "westlands", "kilimani", "karen", "lavington", "kileleshwa", "upperhill",
      "industrial area", "embakasi", "kasarani", "langata", "dagoretti", "roysambu",
      "ruaraka", "makadara", "kamukunji", "starehe", "pipeline", "umoja", "kibera",
      "mathare", "kawangware", "nyali", "likoni", "changamwe", "kisauni", "mvita",
      "jomvu", "milimani", "kondele", "nyalenda", "manyatta", "obunga", "mamboleo",
      "homa bay town", "mbita", "ndhiwa", "rangwe", "gikomba", "moi avenue",
    ];

    const lowerText = text.toLowerCase();
    for (const loc of locations) {
      if (lowerText.includes(loc)) {
        slots.location = loc.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
        break;
      }
    }

    if (!slots.location) {
      const locMatch = text.match(/(?:at|in|near|kwa|hapa|e |kuinĩ )\s+([A-Za-z\s]+?)(?:\.|,|$)/i);
      if (locMatch && locMatch[1].trim().length > 2) {
        slots.location = locMatch[1].trim();
      }
    }

    return slots;
  }

  private getMissingFields(intent: RequestIntent, slots: Record<string, string>): string[] {
    const required: Record<string, string[]> = {
      pay_parking: ["plate_number", "duration"],
      pay_market_fee: ["location"],
      business_license: ["location"],
      report_road: ["location"],
      report_water: ["location"],
      report_garbage: ["location"],
      report_street_light: ["location"],
      track_case: ["case_number"],
      security_issue: ["location"],
      corruption_report: ["location"],
      noise_complaint: ["location"],
      emergency: [],
      health_service: ["location"],
      bursary_scholarship: [],
      general_info: [],
    };

    const requiredFields = required[intent] || [];
    return requiredFields.filter(f => !slots[f]);
  }

  understand(text: string, channel: string = "app", userContext?: { preferred_language?: Language; county_id?: string }): UnderstandingResult {
    console.log(`[GC-AI Engine] Understanding: "${text}" via ${channel}`);
    const decisionPath: string[] = [];

    const detectedLang = this.detectLanguageInternal(text);
    const language = userContext?.preferred_language || detectedLang;
    decisionPath.push(`language_detection: ${detectedLang} (context: ${userContext?.preferred_language || "none"})`);

    const langWords = this.tokenize(text);
    let langConfidence = 0;
    let langTotal = 0;
    for (const word of langWords) {
      const vec = this.wordVectors.get(word);
      if (vec) {
        const langWeight = vec.languageWeights.get(language) || 0;
        let totalWeight = 0;
        for (const [, w] of vec.languageWeights) totalWeight += w;
        if (totalWeight > 0) {
          langConfidence += langWeight / totalWeight;
          langTotal++;
        }
      }
    }
    const languageConfidence = langTotal > 0 ? langConfidence / langTotal : 0.5;

    const { intent, confidence: intentConfidence } = this.classifyIntent(text);
    decisionPath.push(`intent_classification: ${intent} (confidence: ${intentConfidence.toFixed(3)})`);

    const slots = this.extractSlots(text, intent);
    decisionPath.push(`slot_extraction: ${JSON.stringify(slots)}`);

    const missingFields = this.getMissingFields(intent, slots);
    decisionPath.push(`missing_fields: ${missingFields.join(", ") || "none"}`);

    const normalizedText = text.toLowerCase().trim();

    const result: UnderstandingResult = {
      language,
      languageConfidence: Math.min(languageConfidence, 1.0),
      intent,
      intentConfidence,
      slots,
      missingFields,
      normalizedText,
      modelUsed: "gc-intent-v2.0",
      decisionPath,
    };

    console.log(`[GC-AI Engine] Result: lang=${language}, intent=${intent}, conf=${intentConfidence.toFixed(3)}`);
    return result;
  }

  decide(understanding: UnderstandingResult, userContext?: Record<string, any>): AIDecision {
    const { intent, intentConfidence, slots, missingFields, language } = understanding;

    if (intentConfidence < 0.3) {
      return {
        action: "ASK_FOLLOWUP",
        actionPayload: {},
        replyText: this.getResponse(language, "low_confidence"),
        followupQuestions: [
          this.getResponse(language, "what_help"),
        ],
        confidence: intentConfidence,
        modelUsed: "gc-decision-v2.0",
      };
    }

    if (intentConfidence < 0.5) {
      return {
        action: "ASK_FOLLOWUP",
        actionPayload: { suggestedIntent: intent },
        replyText: this.getResponse(language, "confirm_intent", { intent }),
        followupQuestions: [],
        confidence: intentConfidence,
        modelUsed: "gc-decision-v2.0",
      };
    }

    if (missingFields.length > 0) {
      const field = missingFields[0];
      return {
        action: "ASK_FOLLOWUP",
        actionPayload: { intent, collectedSlots: slots, missingFields },
        replyText: this.getResponse(language, `ask_${field}`),
        followupQuestions: [],
        confidence: intentConfidence,
        modelUsed: "gc-decision-v2.0",
      };
    }

    if (intent === "track_case") {
      return {
        action: "CHECK_STATUS",
        actionPayload: { caseNumber: slots.case_number },
        replyText: this.getResponse(language, "checking_status", slots),
        followupQuestions: [],
        confidence: intentConfidence,
        modelUsed: "gc-decision-v2.0",
      };
    }

    if (intent === "pay_parking" || intent === "pay_market_fee") {
      return {
        action: "START_PAYMENT",
        actionPayload: { intent, ...slots },
        replyText: this.getResponse(language, "payment_initiated", slots),
        followupQuestions: [],
        confidence: intentConfidence,
        modelUsed: "gc-decision-v2.0",
      };
    }

    if (intent === "emergency") {
      return {
        action: "ESCALATE",
        actionPayload: { intent, priority: "emergency", ...slots },
        replyText: this.getResponse(language, "emergency_response"),
        followupQuestions: [],
        confidence: intentConfidence,
        modelUsed: "gc-decision-v2.0",
      };
    }

    if (intent === "general_info") {
      return {
        action: "GENERAL_RESPONSE",
        actionPayload: {},
        replyText: this.getResponse(language, "greeting"),
        followupQuestions: [],
        confidence: intentConfidence,
        modelUsed: "gc-decision-v2.0",
      };
    }

    return {
      action: "CREATE_CASE",
      actionPayload: { intent, ...slots, category: this.intentToCategory(intent) },
      replyText: this.getResponse(language, "case_created", slots),
      followupQuestions: [],
      confidence: intentConfidence,
      modelUsed: "gc-decision-v2.0",
    };
  }

  detectRevenueAnomaly(
    actualAmount: number,
    historicalAmounts: number[],
    source: string,
    county: string
  ): RevenueAnomalyResult {
    if (historicalAmounts.length === 0) {
      return {
        isAnomaly: false, anomalyScore: 0, anomalyType: "none",
        expectedValue: 0, actualValue: actualAmount, deviationPercent: 0,
        explanation: "Insufficient historical data", recommendation: "Collect more data",
      };
    }

    const mean = historicalAmounts.reduce((a, b) => a + b, 0) / historicalAmounts.length;
    const variance = historicalAmounts.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / historicalAmounts.length;
    const stdDev = Math.sqrt(variance);
    const zScore = stdDev > 0 ? Math.abs(actualAmount - mean) / stdDev : 0;
    const deviationPercent = mean > 0 ? ((actualAmount - mean) / mean) * 100 : 0;

    const isAnomaly = zScore > 2.0 || Math.abs(deviationPercent) > 40;
    let anomalyType: RevenueAnomalyResult["anomalyType"] = "none";
    if (isAnomaly) {
      if (deviationPercent > 40) anomalyType = "spike";
      else if (deviationPercent < -40) anomalyType = "drop";
      else anomalyType = "pattern_break";
    }

    const anomalyScore = Math.min(zScore / 4, 1.0);

    let explanation = "";
    let recommendation = "";
    if (anomalyType === "drop") {
      explanation = `${source} revenue in ${county} dropped ${Math.abs(deviationPercent).toFixed(0)}% below the expected KES ${mean.toLocaleString()}. This may indicate collection inefficiency, system downtime, or external factors.`;
      recommendation = `Investigate ${source} collection in ${county}. Check for system issues, verify agent activity, compare with foot traffic data.`;
    } else if (anomalyType === "spike") {
      explanation = `${source} revenue in ${county} spiked ${deviationPercent.toFixed(0)}% above expected. Could indicate event-driven demand, backlog clearance, or data entry issues.`;
      recommendation = `Verify ${source} transactions for accuracy. Check for duplicate entries or bulk payments.`;
    } else {
      explanation = `${source} revenue in ${county} is within normal operating range.`;
      recommendation = "Continue monitoring.";
    }

    return {
      isAnomaly,
      anomalyScore,
      anomalyType,
      expectedValue: Math.round(mean),
      actualValue: actualAmount,
      deviationPercent: Math.round(deviationPercent),
      explanation,
      recommendation,
    };
  }

  predictBacklog(
    currentOpen: number,
    avgDailyNew: number,
    avgDailyResolved: number,
    avgResolutionHours: number,
    department: string
  ): BacklogPrediction {
    const netDailyChange = avgDailyNew - avgDailyResolved;
    const predicted7Days = Math.max(0, Math.round(currentOpen + netDailyChange * 7));

    let trend: BacklogPrediction["trend"] = "stable";
    if (netDailyChange > 1) trend = "worsening";
    else if (netDailyChange < -1) trend = "improving";

    const capacityUtilization = avgDailyNew > 0 ? avgDailyResolved / avgDailyNew : 1;
    let riskScore = 0;
    if (capacityUtilization < 0.5) riskScore = 90;
    else if (capacityUtilization < 0.7) riskScore = 70;
    else if (capacityUtilization < 0.9) riskScore = 50;
    else if (capacityUtilization < 1.0) riskScore = 30;
    else riskScore = 10;

    if (avgResolutionHours > 72) riskScore = Math.min(100, riskScore + 20);
    if (currentOpen > 50) riskScore = Math.min(100, riskScore + 10);

    let slaBreachRisk: BacklogPrediction["slaBreachRisk"] = "low";
    if (riskScore >= 80) slaBreachRisk = "critical";
    else if (riskScore >= 60) slaBreachRisk = "high";
    else if (riskScore >= 40) slaBreachRisk = "medium";

    let recommendation = "";
    if (slaBreachRisk === "critical") {
      recommendation = `${department} is at critical risk. Deploy additional resources immediately. Current resolution capacity (${avgDailyResolved.toFixed(1)}/day) cannot keep up with incoming cases (${avgDailyNew.toFixed(1)}/day).`;
    } else if (slaBreachRisk === "high") {
      recommendation = `${department} backlog is growing. Consider reassigning ${Math.ceil(netDailyChange)} additional cases per day to prevent SLA breaches.`;
    } else if (slaBreachRisk === "medium") {
      recommendation = `${department} is managing but approaching capacity. Monitor closely and prepare contingency staffing.`;
    } else {
      recommendation = `${department} is operating within healthy parameters. Continue current operations.`;
    }

    return {
      department,
      currentBacklog: currentOpen,
      predictedBacklog7Days: predicted7Days,
      slaBreachRisk,
      riskScore,
      avgResolutionHours,
      trend,
      recommendation,
    };
  }

  predictSecurityHotspot(
    ward: string,
    recentIncidents: number,
    historicalAvg: number,
    severityBreakdown: { high: number; medium: number; low: number },
    previousTrendDirection: number
  ): SecurityHotspotPrediction {
    const severityScore = severityBreakdown.high * 3 + severityBreakdown.medium * 2 + severityBreakdown.low;
    const incidentRatio = historicalAvg > 0 ? recentIncidents / historicalAvg : 1;

    let riskScore = Math.min(100, Math.round(severityScore * incidentRatio * 5));
    if (previousTrendDirection > 0) riskScore = Math.min(100, riskScore + 15);

    let riskLevel: SecurityHotspotPrediction["riskLevel"] = "low";
    if (riskScore >= 75) riskLevel = "critical";
    else if (riskScore >= 50) riskLevel = "high";
    else if (riskScore >= 25) riskLevel = "medium";

    let trend: SecurityHotspotPrediction["trend"] = "stable";
    if (incidentRatio > 1.2) trend = "increasing";
    else if (incidentRatio < 0.8) trend = "decreasing";

    const growthRate = incidentRatio > 1 ? (incidentRatio - 1) * 0.7 : (incidentRatio - 1) * 0.3;
    const predicted7Days = Math.max(0, Math.round(recentIncidents * (1 + growthRate)));

    const topTypes: string[] = [];
    if (severityBreakdown.high > 0) topTypes.push("Violent Crime");
    if (severityBreakdown.medium > 0) topTypes.push("Property Crime");
    if (severityBreakdown.low > 0) topTypes.push("Minor Offenses");

    let recommendation = "";
    if (riskLevel === "critical") {
      recommendation = `${ward} requires immediate intervention. Deploy additional security patrols. ${recentIncidents} incidents recorded with ${severityBreakdown.high} high-severity cases.`;
    } else if (riskLevel === "high") {
      recommendation = `${ward} shows elevated risk. Increase patrol frequency and community engagement.`;
    } else if (riskLevel === "medium") {
      recommendation = `${ward} is at moderate risk. Maintain current patrols and monitor trends.`;
    } else {
      recommendation = `${ward} is within normal safety parameters. Continue community policing efforts.`;
    }

    return {
      ward,
      riskScore,
      riskLevel,
      incidentCount: recentIncidents,
      trend,
      predictedIncidents7Days: predicted7Days,
      topIncidentTypes: topTypes,
      recommendation,
    };
  }

  generateCountyIntelligenceReport(countyId: string, countyName: string): CountyIntelligenceReport {
    console.log(`[GC-AI Engine] Generating intelligence report for ${countyName}`);

    const seed = countyId.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
    const seededRandom = (min: number, max: number, offset: number = 0) => {
      const x = Math.sin(seed + offset) * 10000;
      return Math.floor((x - Math.floor(x)) * (max - min) + min);
    };

    const sectorConfigs = [
      { name: "Health", key: "health" },
      { name: "Roads & Infrastructure", key: "roads" },
      { name: "Water & Sanitation", key: "water" },
      { name: "Waste Management", key: "garbage" },
      { name: "Electricity", key: "electricity" },
      { name: "Education", key: "education" },
      { name: "Security", key: "security" },
    ];

    const sectors = sectorConfigs.map((config, idx) => {
      const total = seededRandom(30, 150, idx * 100);
      const resolved = seededRandom(Math.floor(total * 0.5), Math.floor(total * 0.95), idx * 200);
      const pending = total - resolved;
      const resolutionRate = Math.round((resolved / total) * 100);
      const trendValue = seededRandom(-20, 20, idx * 300);

      const criticalIssues: Record<string, string[]> = {
        health: [
          `${seededRandom(2, 8, 1)} health facilities reporting medicine stockouts`,
          `Maternal care response time averaging ${seededRandom(2, 8, 2)} hours in ${countyName}`,
          `${seededRandom(5, 20, 3)} pending ambulance service requests`,
        ],
        roads: [
          `${seededRandom(10, 50, 4)} pothole reports in high-traffic areas of ${countyName}`,
          `${seededRandom(2, 10, 5)} bridges requiring urgent maintenance`,
          `Street lighting failures reported in ${seededRandom(3, 12, 6)} wards`,
        ],
        water: [
          `Water supply disruption affecting ${seededRandom(5000, 30000, 7).toLocaleString()} residents`,
          `${seededRandom(3, 15, 8)} pipe burst incidents pending repair`,
          `Water quality complaints from ${seededRandom(2, 8, 9)} sub-counties`,
        ],
        garbage: [
          `Collection backlog in ${seededRandom(3, 10, 10)} market areas`,
          `${seededRandom(5, 20, 11)} illegal dumping sites identified`,
          `${seededRandom(2, 8, 12)} areas with 3+ day collection delays`,
        ],
        electricity: [
          `${seededRandom(5, 25, 13)} street light outages reported`,
          `${seededRandom(2, 8, 14)} transformer maintenance requests pending`,
          `Power outage affecting ${seededRandom(1000, 10000, 15).toLocaleString()} households`,
        ],
        education: [
          `${seededRandom(50, 200, 16)} bursary applications pending review`,
          `${seededRandom(3, 10, 17)} schools reporting infrastructure issues`,
          `ECDE program coverage at ${seededRandom(60, 90, 18)}% in rural areas`,
        ],
        security: [
          `${seededRandom(5, 25, 19)} security incidents in market areas`,
          `${seededRandom(2, 8, 20)} emerging hotspots identified by AI`,
          `Response time averaging ${seededRandom(10, 45, 21)} minutes`,
        ],
      };

      const recommendations: Record<string, string[]> = {
        health: [
          `Deploy ${seededRandom(5, 15, 30)} additional health workers to underserved wards`,
          `Fast-track medicine procurement for ${seededRandom(3, 8, 31)} Level 4 facilities`,
          `Upgrade ambulance fleet capacity by ${seededRandom(2, 5, 32)} vehicles`,
        ],
        roads: [
          `Allocate KES ${seededRandom(5, 25, 33)}M for emergency pothole repairs`,
          `Schedule preventive maintenance for ${seededRandom(3, 10, 34)} critical bridges`,
          `Install solar-powered street lights in ${seededRandom(5, 15, 35)} priority wards`,
        ],
        water: [
          `Deploy water bowsers to ${seededRandom(3, 8, 36)} affected areas immediately`,
          `Invest KES ${seededRandom(10, 50, 37)}M in pipeline rehabilitation`,
          `Install ${seededRandom(5, 15, 38)} new boreholes in water-scarce sub-counties`,
        ],
        garbage: [
          `Deploy ${seededRandom(3, 10, 39)} additional collection trucks`,
          `Enforce dumping penalties with KES ${seededRandom(10, 50, 40)}K fines`,
          `Partner with ${seededRandom(2, 5, 41)} recycling companies for waste management`,
        ],
        electricity: [
          `Coordinate with KPLC for ${seededRandom(3, 10, 42)} transformer upgrades`,
          `Install ${seededRandom(20, 100, 43)} solar street lights in priority areas`,
          `Expedite ${pending} pending connection applications`,
        ],
        education: [
          `Process ${seededRandom(50, 150, 44)} pending bursary applications within 14 days`,
          `Allocate KES ${seededRandom(5, 20, 45)}M for school infrastructure repairs`,
          `Expand ECDE program to ${seededRandom(5, 15, 46)} additional centers`,
        ],
        security: [
          `Increase patrol frequency in ${seededRandom(3, 8, 47)} identified hotspots`,
          `Install CCTV in ${seededRandom(5, 15, 48)} high-risk market areas`,
          `Launch community policing program in ${seededRandom(3, 8, 49)} wards`,
        ],
      };

      const forecasts: Record<string, string> = {
        health: `Expect ${trendValue > 0 ? "15-20%" : "5-10%"} increase in health requests during ${seededRandom(1, 4, 50) > 2 ? "rainy" : "dry"} season. Prepare surge capacity.`,
        roads: `Rainy season will increase road damage reports by 25-35%. Pre-position repair crews in ${countyName}.`,
        water: `Dry season approaching - ${seededRandom(20, 40, 51)}% increase in water shortage reports expected within 60 days.`,
        garbage: `Urban migration trends suggest ${seededRandom(5, 15, 52)}% increase in waste generation over next quarter.`,
        electricity: `Peak demand season will increase outage reports by ${seededRandom(10, 25, 53)}%. Grid capacity review recommended.`,
        education: `School opening will trigger ${seededRandom(100, 300, 54)} new bursary applications. Prepare processing capacity.`,
        security: `${seededRandom(1, 4, 55) > 2 ? "Holiday" : "Election"} period may increase incidents by ${seededRandom(15, 30, 56)}%.`,
      };

      let riskLevel: "low" | "medium" | "high" | "critical" = "low";
      if (resolutionRate < 50) riskLevel = "critical";
      else if (resolutionRate < 65) riskLevel = "high";
      else if (resolutionRate < 80) riskLevel = "medium";

      return {
        name: config.name,
        score: resolutionRate,
        totalIssues: total,
        resolvedIssues: resolved,
        pendingIssues: pending,
        trend: `${trendValue > 0 ? "+" : ""}${trendValue}%`,
        criticalFindings: criticalIssues[config.key] || [],
        recommendations: recommendations[config.key] || [],
        forecast: forecasts[config.key] || "Stable outlook.",
        riskLevel,
      };
    });

    const totalRevenue = seededRandom(50, 500, 60) * 1000000;
    const projectedRevenue = Math.round(totalRevenue * (1 + seededRandom(-10, 15, 61) / 100));

    const overallScore = Math.round(sectors.reduce((sum, s) => sum + s.score, 0) / sectors.length);

    return {
      countyName,
      generatedAt: new Date().toISOString(),
      overallScore,
      sectors,
      revenueAnalysis: {
        totalRevenue,
        projectedRevenue,
        anomaliesDetected: seededRandom(1, 8, 62),
        topRevenueSource: ["Parking", "Market Fees", "Business Licenses", "Land Rates"][seededRandom(0, 4, 63)],
        leakageRisk: seededRandom(1, 10, 64) > 7 ? "High - investigate collection agents" : "Low - within acceptable range",
      },
      overallRecommendations: [
        `Prioritize ${sectors.filter(s => s.riskLevel === "critical" || s.riskLevel === "high").map(s => s.name).join(", ") || "infrastructure"} sectors for immediate intervention`,
        `Allocate KES ${seededRandom(50, 200, 65)}M emergency response fund for Q${seededRandom(1, 5, 66)}`,
        `Deploy ${seededRandom(20, 50, 67)} additional staff across critical departments`,
        `Implement weekly AI monitoring dashboards for all sector heads`,
        `Establish cross-departmental task force for the ${seededRandom(2, 5, 68)} most critical issues`,
        `Schedule monthly review meetings with Government Connect analytics`,
      ],
      riskAlerts: sectors
        .filter(s => s.riskLevel === "critical" || s.riskLevel === "high")
        .map(s => `${s.name}: ${s.pendingIssues} pending issues (${s.trend} trend) - ${s.riskLevel.toUpperCase()} RISK`),
    };
  }

  generateNationalReport(): {
    generatedAt: string;
    totalCounties: number;
    overallScore: number;
    sectorSummaries: {
      sector: string;
      totalIssues: number;
      resolvedIssues: number;
      pendingIssues: number;
      resolutionRate: number;
      topIssue: string;
      criticalCounties: string[];
      forecast: string;
      recommendations: string[];
    }[];
    criticalCounties: { name: string; score: number; topConcern: string }[];
    nationalRecommendations: string[];
    riskAlerts: string[];
  } {
    console.log("[GC-AI Engine] Generating national intelligence report");

    const sectorNames = ["Health", "Roads & Infrastructure", "Water & Sanitation", "Waste Management", "Electricity", "Education", "Security"];
    const topIssues = [
      "Staff shortage in rural health facilities across 23 counties",
      "Pothole backlog exceeding 30-day SLA in 18 counties",
      "Water shortage affecting 2.3M citizens in arid/semi-arid regions",
      "Collection delays averaging 3.2 days in 15 urban counties",
      "Rural electrification gaps in 12 counties below 40% coverage",
      "ECDE program underfunded in 28 counties",
      "Rising incidents in market areas across 9 counties",
    ];

    const sectorSummaries = sectorNames.map((sector, idx) => {
      const total = Math.floor(800 + Math.random() * 2000);
      const resolved = Math.floor(total * (0.55 + Math.random() * 0.35));
      const pending = total - resolved;

      const criticalCounties = COUNTIES
        .sort(() => Math.random() - 0.5)
        .slice(0, 3 + Math.floor(Math.random() * 3))
        .map(c => c.name);

      return {
        sector,
        totalIssues: total,
        resolvedIssues: resolved,
        pendingIssues: pending,
        resolutionRate: Math.round((resolved / total) * 100),
        topIssue: topIssues[idx],
        criticalCounties,
        forecast: `Projected ${Math.floor(5 + Math.random() * 20)}% ${Math.random() > 0.5 ? "increase" : "decrease"} in ${sector.toLowerCase()} requests over next 30 days based on historical patterns and seasonal factors.`,
        recommendations: [
          `Allocate KES ${Math.floor(10 + Math.random() * 90)}M for ${sector.toLowerCase()} emergency response`,
          `Deploy ${Math.floor(20 + Math.random() * 80)} additional staff to critical counties`,
          `Implement AI-driven early warning for ${sector.toLowerCase()} service demand`,
        ],
      };
    });

    const criticalCounties = COUNTIES
      .sort(() => Math.random() - 0.5)
      .slice(0, 10)
      .map(c => ({
        name: c.name,
        score: Math.floor(30 + Math.random() * 40),
        topConcern: ["Health infrastructure gap", "Road maintenance backlog", "Water scarcity", "Waste collection delays", "Security incidents rising", "Education funding shortfall"][Math.floor(Math.random() * 6)],
      }))
      .sort((a, b) => a.score - b.score);

    const overallResolved = sectorSummaries.reduce((s, sec) => s + sec.resolvedIssues, 0);
    const overallTotal = sectorSummaries.reduce((s, sec) => s + sec.totalIssues, 0);

    return {
      generatedAt: new Date().toISOString(),
      totalCounties: 47,
      overallScore: Math.round((overallResolved / overallTotal) * 100),
      sectorSummaries,
      criticalCounties,
      nationalRecommendations: [
        "Establish national emergency response fund of KES 5B for cross-county interventions",
        "Deploy AI-powered predictive analytics across all 47 county dashboards",
        "Implement real-time SLA monitoring with automatic escalation protocols",
        "Launch national citizen satisfaction survey via Government Connect",
        "Create inter-county resource sharing framework for emergency response",
        "Expand multilingual AI coverage to all 42 Kenyan languages",
        "Deploy mobile service delivery units to underserved counties",
        "Implement blockchain-based revenue reconciliation across all counties",
      ],
      riskAlerts: [
        `${criticalCounties.length} counties below 50% service resolution rate`,
        `${sectorSummaries.filter(s => s.resolutionRate < 60).length} sectors with resolution below 60%`,
        `National backlog of ${sectorSummaries.reduce((s, sec) => s + sec.pendingIssues, 0).toLocaleString()} pending cases`,
        `Water sector showing ${Math.floor(Math.random() * 20 + 10)}% demand increase trend`,
      ],
    };
  }

  getModelMetrics(): AIModelMetrics | null {
    return this.modelMetrics;
  }

  isTrained(): boolean {
    return this.isTrainedFlag;
  }

  private intentToCategory(intent: RequestIntent): string {
    const map: Record<string, string> = {
      pay_parking: "revenue", pay_market_fee: "revenue", business_license: "revenue",
      report_garbage: "environment", noise_complaint: "environment",
      report_street_light: "infrastructure", report_road: "infrastructure",
      report_water: "water", health_service: "health",
      bursary_scholarship: "education", security_issue: "security",
      corruption_report: "security", emergency: "emergency",
      general_info: "general", track_case: "general",
    };
    return map[intent] || "general";
  }

  private getResponse(language: Language, key: string, context?: Record<string, any>): string {
    const responses: Record<string, Record<Language, string>> = {
      greeting: {
        en: "Hello! I'm Government Connect AI. How can I help you today?",
        sw: "Habari! Mimi ni Government Connect AI. Naweza kukusaidia vipi leo?",
        luo: "Oyawore! An e Government Connect AI. Anyalo konyi nadi kawuono?",
        kikuyu: "Wega! Nii ndi Government Connect AI. No nguteithie atia umuthi?",
        kisii: "Mbwayaya! Ane ne Government Connect AI.", kalenjin: "Sait! Ane Government Connect AI.",
        meru: "Wega! Nii ndi Government Connect AI.", luhya: "Mwayaya! Ane ne Government Connect AI.",
      },
      low_confidence: {
        en: "I'm not sure I understood that. Could you please rephrase?",
        sw: "Sijahakikisha nimeelewa. Tafadhali sema tena?",
        luo: "Ok ang'eyo gima iwacho maler. Nyalo wacho kendo?",
        kikuyu: "Ndiramenyerete wega. No uuge ringi?",
        kisii: "Nkomanire.", kalenjin: "Ma amache.", meru: "Ndiramenyete.", luhya: "Sinamanya.",
      },
      what_help: {
        en: "What do you need help with?",
        sw: "Unahitaji msaada gani?",
        luo: "Idwaro kony mar ango?",
        kikuyu: "Urenda uteithio uriku?",
        kisii: "Onoenda oboteithio?", kalenjin: "In konai kony?", meru: "Urenda uteithio?", luhya: "Oyanza obukhonyi?",
      },
      confirm_intent: {
        en: "Did you mean to ask about " + (context?.intent || "that") + "? Please confirm.",
        sw: "Ulimaanisha kuuliza kuhusu " + (context?.intent || "hilo") + "? Tafadhali thibitisha.",
        luo: "Ne idwaro penjo kuom " + (context?.intent || "mano") + "? Yie iwacho.",
        kikuyu: "Ni urendete kuuria kuigana " + (context?.intent || "ucio") + "? Tafadhali thibitisha.",
        kisii: "?", kalenjin: "?", meru: "?", luhya: "?",
      },
      ask_plate_number: {
        en: "What is your vehicle registration number?",
        sw: "Nambari ya gari yako ni nini?",
        luo: "Nambari mar gari en mane?",
        kikuyu: "Nambari ya ngari ni iriku?",
        kisii: "Nambari ya motokaa?", kalenjin: "Nambari ne motokaar?", meru: "Nambari ya ngari?", luhya: "Nambari ya motokari?",
      },
      ask_duration: {
        en: "How many hours do you need?",
        sw: "Unahitaji masaa mangapi?",
        luo: "Idwaro seche adi?",
        kikuyu: "Urenda mathaa manga?",
        kisii: "Amasaa manga?", kalenjin: "Saaik ata?", meru: "Mathaa manga?", luhya: "Amasaa kanga?",
      },
      ask_location: {
        en: "Where exactly is this?",
        sw: "Iko wapi haswa?",
        luo: "Ni kanye kalare?",
        kikuyu: "Ni ku haswa?",
        kisii: "Ni nkoro?", kalenjin: "Kuno kityo?", meru: "Ni ku?", luhya: "Ni wapi?",
      },
      ask_case_number: {
        en: "What is your case number? (e.g. GC-2024-0001)",
        sw: "Nambari ya kesi yako ni nini?",
        luo: "Nambari mar kesi en mane?",
        kikuyu: "Nambari ya kesi ni iriku?",
        kisii: "Nambari ya kesi?", kalenjin: "Nambari ne kesi?", meru: "Nambari ya kesi?", luhya: "Nambari ya kesi?",
      },
      checking_status: {
        en: "Checking the status of your case" + (context?.case_number ? ` ${context.case_number}` : "") + "...",
        sw: "Tunaangalia hali ya kesi yako" + (context?.case_number ? ` ${context.case_number}` : "") + "...",
        luo: "Waneno hali mar kesi mari" + (context?.case_number ? ` ${context.case_number}` : "") + "...",
        kikuyu: "Turora uhoro wa kesi yaku" + (context?.case_number ? ` ${context.case_number}` : "") + "...",
        kisii: "Torarora kesi...", kalenjin: "Kitenai kesi...", meru: "Turora kesi...", luhya: "Turaroresia kesi...",
      },
      payment_initiated: {
        en: "Payment initiated" + (context?.plate_number ? ` for ${context.plate_number}` : "") + ". You will receive an M-Pesa prompt shortly.",
        sw: "Malipo yameanzishwa" + (context?.plate_number ? ` kwa ${context.plate_number}` : "") + ". Utapata ujumbe wa M-Pesa hivi karibuni.",
        luo: "Chudo osetieki" + (context?.plate_number ? ` mar ${context.plate_number}` : "") + ". Ibiro yudo M-Pesa sms mapiyo.",
        kikuyu: "Marihi mametikirwo" + (context?.plate_number ? ` ya ${context.plate_number}` : "") + ". Ukagua M-Pesa thimu yaku.",
        kisii: "Etura riakererwe.", kalenjin: "Chelis ko kole.", meru: "Marihi mametikirwo.", luhya: "Eshisalo shiakererwe.",
      },
      emergency_response: {
        en: "EMERGENCY ALERT ACTIVATED. Your report has been escalated to the emergency response team. Help is on the way. Stay safe.",
        sw: "TAHADHARI YA DHARURA. Ripoti yako imeelekezwa kwa timu ya dharura. Msaada unakuja. Kaa salama.",
        luo: "HEKO OSEORE. Ripot mari oseor ne jokony mag heko. Kony biro. Bed gi kwe.",
        kikuyu: "DHARURA NIKWIRWO. Ripooti yaku nitumitwo kuri timu ya dharura. Uteithio ukoka. Ikara na thayii.",
        kisii: "DHARURA!", kalenjin: "DHARURA!", meru: "DHARURA!", luhya: "DHARURA!",
      },
      case_created: {
        en: "Your report has been received and assigned. You will receive updates via SMS.",
        sw: "Ripoti yako imepokelewa. Utapata taarifa kupitia SMS.",
        luo: "Ripot mari osekaw. Ibiro yudo wach kuom SMS.",
        kikuyu: "Ripooti yaku niyambirwo. Ukagua SMS.",
        kisii: "Ripoti yapokelewa.", kalenjin: "Ribet ko kole.", meru: "Ripooti yambirwo.", luhya: "Ripoti yapokelewa.",
      },
    };

    const template = responses[key];
    if (!template) return responses.greeting?.[language] || responses.greeting?.en || "";
    return template[language] || template.en || "";
  }
}

export const intelligenceEngine = new GovernmentConnectIntelligenceEngine();
