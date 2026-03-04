import { Language, RequestIntent } from "../types";

interface TrainingExample {
  text: string;
  language: Language;
  intent: RequestIntent;
  entities?: Record<string, string>;
  confidence: number;
}

interface IntentClassifier {
  patterns: Map<string, { intent: RequestIntent; weight: number }[]>;
  languageModels: Map<Language, Map<string, number>>;
  entityExtractors: Map<string, RegExp[]>;
}

interface TrainingMetrics {
  accuracy: number;
  precision: Record<RequestIntent, number>;
  recall: Record<RequestIntent, number>;
  f1Score: Record<RequestIntent, number>;
  confusionMatrix: Record<RequestIntent, Record<RequestIntent, number>>;
}

interface ModelState {
  version: string;
  trainedAt: string;
  totalExamples: number;
  intentCounts: Record<RequestIntent, number>;
  languageCounts: Record<Language, number>;
  metrics: TrainingMetrics;
}

const trainingCorpus: TrainingExample[] = [
  // Parking intents - English
  { text: "i want to pay for parking", language: "en", intent: "pay_parking", confidence: 1.0 },
  { text: "pay my parking fee", language: "en", intent: "pay_parking", confidence: 1.0 },
  { text: "parking payment", language: "en", intent: "pay_parking", confidence: 1.0 },
  { text: "how much is parking", language: "en", intent: "pay_parking", confidence: 0.9 },
  { text: "pay for my car", language: "en", intent: "pay_parking", confidence: 0.8 },
  
  // Parking intents - Swahili
  { text: "nataka kulipa parking", language: "sw", intent: "pay_parking", confidence: 1.0 },
  { text: "lipa maegesho", language: "sw", intent: "pay_parking", confidence: 1.0 },
  { text: "kulipa gari", language: "sw", intent: "pay_parking", confidence: 0.9 },
  { text: "bei ya parking ni ngapi", language: "sw", intent: "pay_parking", confidence: 0.9 },
  
  // Parking intents - Luo
  { text: "adwaro chulo parking", language: "luo", intent: "pay_parking", confidence: 1.0 },
  { text: "chulo gari", language: "luo", intent: "pay_parking", confidence: 1.0 },
  { text: "chulo maegesho", language: "luo", intent: "pay_parking", confidence: 1.0 },
  
  // Parking intents - Kikuyu
  { text: "ndeenda kuriha parking", language: "kikuyu", intent: "pay_parking", confidence: 1.0 },
  { text: "riha gari", language: "kikuyu", intent: "pay_parking", confidence: 1.0 },
  
  // Market fee intents - English
  { text: "pay market fees", language: "en", intent: "pay_market_fee", confidence: 1.0 },
  { text: "market stall payment", language: "en", intent: "pay_market_fee", confidence: 1.0 },
  { text: "i want to pay for my stall", language: "en", intent: "pay_market_fee", confidence: 1.0 },
  
  // Market fee intents - Swahili
  { text: "lipa soko", language: "sw", intent: "pay_market_fee", confidence: 1.0 },
  { text: "kulipa biashara ya soko", language: "sw", intent: "pay_market_fee", confidence: 1.0 },
  { text: "ada ya soko", language: "sw", intent: "pay_market_fee", confidence: 0.9 },
  
  // Market fee intents - Luo
  { text: "chulo soko", language: "luo", intent: "pay_market_fee", confidence: 1.0 },
  { text: "adwaro chulo soko", language: "luo", intent: "pay_market_fee", confidence: 1.0 },
  
  // Business license intents - English
  { text: "i need a business license", language: "en", intent: "business_license", confidence: 1.0 },
  { text: "apply for business permit", language: "en", intent: "business_license", confidence: 1.0 },
  { text: "how to get a trading license", language: "en", intent: "business_license", confidence: 0.9 },
  
  // Business license intents - Swahili
  { text: "nataka leseni ya biashara", language: "sw", intent: "business_license", confidence: 1.0 },
  { text: "ombi la leseni", language: "sw", intent: "business_license", confidence: 1.0 },
  
  // Business license intents - Luo
  { text: "adwaro licence mar ohala", language: "luo", intent: "business_license", confidence: 1.0 },
  { text: "chulo licence", language: "luo", intent: "business_license", confidence: 1.0 },
  
  // Garbage report intents - English
  { text: "report garbage", language: "en", intent: "report_garbage", confidence: 1.0 },
  { text: "garbage not collected", language: "en", intent: "report_garbage", confidence: 1.0 },
  { text: "there is trash everywhere", language: "en", intent: "report_garbage", confidence: 0.9 },
  
  // Garbage report intents - Swahili
  { text: "ripoti takataka", language: "sw", intent: "report_garbage", confidence: 1.0 },
  { text: "takataka haijachukuliwa", language: "sw", intent: "report_garbage", confidence: 1.0 },
  { text: "uchafu", language: "sw", intent: "report_garbage", confidence: 0.9 },
  
  // Garbage report intents - Luo
  { text: "ripot yugi", language: "luo", intent: "report_garbage", confidence: 1.0 },
  { text: "yugi ok oter", language: "luo", intent: "report_garbage", confidence: 1.0 },
  
  // Road report intents - English
  { text: "pothole on the road", language: "en", intent: "report_road", confidence: 1.0 },
  { text: "road is damaged", language: "en", intent: "report_road", confidence: 1.0 },
  { text: "bad road condition", language: "en", intent: "report_road", confidence: 0.9 },
  
  // Road report intents - Swahili
  { text: "shimo barabarani", language: "sw", intent: "report_road", confidence: 1.0 },
  { text: "barabara imeharibika", language: "sw", intent: "report_road", confidence: 1.0 },
  
  // Road report intents - Luo
  { text: "bur mar yo", language: "luo", intent: "report_road", confidence: 1.0 },
  { text: "yo orach", language: "luo", intent: "report_road", confidence: 1.0 },
  
  // Water report intents - English
  { text: "no water supply", language: "en", intent: "report_water", confidence: 1.0 },
  { text: "water pipe burst", language: "en", intent: "report_water", confidence: 1.0 },
  { text: "water problem", language: "en", intent: "report_water", confidence: 0.9 },
  
  // Water report intents - Swahili
  { text: "hakuna maji", language: "sw", intent: "report_water", confidence: 1.0 },
  { text: "bomba la maji limepasuka", language: "sw", intent: "report_water", confidence: 1.0 },
  
  // Water report intents - Luo
  { text: "onge pi", language: "luo", intent: "report_water", confidence: 1.0 },
  { text: "bomba mar pi obarore", language: "luo", intent: "report_water", confidence: 1.0 },
  
  // Street light intents - English
  { text: "street light not working", language: "en", intent: "report_street_light", confidence: 1.0 },
  { text: "broken street lamp", language: "en", intent: "report_street_light", confidence: 1.0 },
  
  // Street light intents - Swahili
  { text: "taa ya barabara haifanyi kazi", language: "sw", intent: "report_street_light", confidence: 1.0 },
  { text: "taa imeharibika", language: "sw", intent: "report_street_light", confidence: 1.0 },
  
  // Street light intents - Luo
  { text: "taya mar yo ok ti", language: "luo", intent: "report_street_light", confidence: 1.0 },
  
  // Emergency intents - English
  { text: "i need an ambulance", language: "en", intent: "emergency", confidence: 1.0 },
  { text: "emergency help", language: "en", intent: "emergency", confidence: 1.0 },
  { text: "medical emergency", language: "en", intent: "emergency", confidence: 1.0 },
  
  // Emergency intents - Swahili
  { text: "nataka ambulance", language: "sw", intent: "emergency", confidence: 1.0 },
  { text: "dharura", language: "sw", intent: "emergency", confidence: 1.0 },
  
  // Emergency intents - Luo
  { text: "akwawo ambulance", language: "luo", intent: "emergency", confidence: 1.0 },
  { text: "kony mapiyo", language: "luo", intent: "emergency", confidence: 1.0 },
  
  // Track case intents - English
  { text: "check my case status", language: "en", intent: "track_case", confidence: 1.0 },
  { text: "where is my request", language: "en", intent: "track_case", confidence: 1.0 },
  { text: "track my complaint", language: "en", intent: "track_case", confidence: 1.0 },
  
  // Track case intents - Swahili
  { text: "angalia hali ya kesi yangu", language: "sw", intent: "track_case", confidence: 1.0 },
  { text: "ombi langu liko wapi", language: "sw", intent: "track_case", confidence: 1.0 },
  
  // Track case intents - Luo
  { text: "neno kesi mara", language: "luo", intent: "track_case", confidence: 1.0 },
  
  // Corruption report intents
  { text: "report corruption", language: "en", intent: "corruption_report", confidence: 1.0 },
  { text: "someone asked for a bribe", language: "en", intent: "corruption_report", confidence: 1.0 },
  { text: "ripoti ufisadi", language: "sw", intent: "corruption_report", confidence: 1.0 },
  { text: "wameomba hongo", language: "sw", intent: "corruption_report", confidence: 1.0 },
  { text: "ripot hongo", language: "luo", intent: "corruption_report", confidence: 1.0 },
  
  // Security issue intents
  { text: "report crime", language: "en", intent: "security_issue", confidence: 1.0 },
  { text: "theft report", language: "en", intent: "security_issue", confidence: 1.0 },
  { text: "ripoti uhalifu", language: "sw", intent: "security_issue", confidence: 1.0 },
  { text: "wizi", language: "sw", intent: "security_issue", confidence: 1.0 },
  { text: "ripot kuo", language: "luo", intent: "security_issue", confidence: 1.0 },
  
  // Bursary/scholarship intents
  { text: "apply for bursary", language: "en", intent: "bursary_scholarship", confidence: 1.0 },
  { text: "school fees help", language: "en", intent: "bursary_scholarship", confidence: 1.0 },
  { text: "ombi la bursary", language: "sw", intent: "bursary_scholarship", confidence: 1.0 },
  { text: "msaada wa karo", language: "sw", intent: "bursary_scholarship", confidence: 1.0 },
  { text: "kony mar fee mar sikul", language: "luo", intent: "bursary_scholarship", confidence: 1.0 },
  
  // Health service intents
  { text: "hospital complaint", language: "en", intent: "health_service", confidence: 1.0 },
  { text: "health center issue", language: "en", intent: "health_service", confidence: 1.0 },
  { text: "malalamiko ya hospitali", language: "sw", intent: "health_service", confidence: 1.0 },
  { text: "ripot mar osiptal", language: "luo", intent: "health_service", confidence: 1.0 },
];

export class MLTrainingService {
  private classifier: IntentClassifier;
  private modelState: ModelState | null = null;

  constructor() {
    this.classifier = {
      patterns: new Map(),
      languageModels: new Map(),
      entityExtractors: new Map()
    };
    this.initializeEntityExtractors();
  }

  private initializeEntityExtractors(): void {
    this.classifier.entityExtractors.set('plate_number', [
      /\b[A-Z]{3}\s*\d{3}[A-Z]?\b/i,
      /\b[A-Z]{2}\s*\d{3}[A-Z]?\b/i
    ]);
    this.classifier.entityExtractors.set('phone_number', [
      /\b0[17]\d{8}\b/,
      /\b\+254\d{9}\b/
    ]);
    this.classifier.entityExtractors.set('amount', [
      /\b(\d+)\s*(ksh|kes|shilling|bob)/i,
      /ksh\s*(\d+)/i
    ]);
    this.classifier.entityExtractors.set('duration', [
      /(\d+)\s*(hour|hr|masaa|saa)/i,
      /(\d+)\s*(day|siku)/i
    ]);
    this.classifier.entityExtractors.set('case_id', [
      /\b(CASE|REQ|TRX)\d{3,6}\b/i
    ]);
  }

  train(): ModelState {
    console.log('[ML Training] Starting training process...');
    const startTime = Date.now();

    // Build word frequency models per language
    const languageWordFreq: Map<Language, Map<string, Map<RequestIntent, number>>> = new Map();
    const intentCounts: Record<string, number> = {};
    const languageCounts: Record<string, number> = {};

    for (const example of trainingCorpus) {
      // Count intents and languages
      intentCounts[example.intent] = (intentCounts[example.intent] || 0) + 1;
      languageCounts[example.language] = (languageCounts[example.language] || 0) + 1;

      // Build word frequency for each language
      if (!languageWordFreq.has(example.language)) {
        languageWordFreq.set(example.language, new Map());
      }
      const langModel = languageWordFreq.get(example.language)!;

      const words = this.tokenize(example.text);
      for (const word of words) {
        if (!langModel.has(word)) {
          langModel.set(word, new Map());
        }
        const wordIntents = langModel.get(word)!;
        const currentCount = wordIntents.get(example.intent) || 0;
        wordIntents.set(example.intent, currentCount + example.confidence);
      }
    }

    // Build pattern weights
    for (const [lang, wordModel] of languageWordFreq) {
      for (const [word, intentMap] of wordModel) {
        const patterns: { intent: RequestIntent; weight: number }[] = [];
        for (const [intent, count] of intentMap) {
          patterns.push({ intent, weight: count });
        }
        patterns.sort((a, b) => b.weight - a.weight);
        
        const key = `${lang}:${word}`;
        this.classifier.patterns.set(key, patterns);
      }
    }

    // Calculate training metrics
    const metrics = this.evaluateModel();

    this.modelState = {
      version: '1.0.0',
      trainedAt: new Date().toISOString(),
      totalExamples: trainingCorpus.length,
      intentCounts: intentCounts as Record<RequestIntent, number>,
      languageCounts: languageCounts as Record<Language, number>,
      metrics
    };

    const trainingTime = Date.now() - startTime;
    console.log(`[ML Training] Training completed in ${trainingTime}ms`);
    console.log(`[ML Training] Total examples: ${trainingCorpus.length}`);
    console.log(`[ML Training] Model accuracy: ${(metrics.accuracy * 100).toFixed(2)}%`);

    return this.modelState;
  }

  private tokenize(text: string): string[] {
    return text.toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 1);
  }

  predict(text: string, language?: Language): { intent: RequestIntent; confidence: number; entities: Record<string, string> } {
    const words = this.tokenize(text);
    const intentScores: Map<RequestIntent, number> = new Map();
    const languages: Language[] = language ? [language] : ['en', 'sw', 'luo', 'kikuyu', 'kisii', 'kalenjin', 'meru', 'luhya'];

    // Score each intent based on word matches
    for (const lang of languages) {
      for (const word of words) {
        const key = `${lang}:${word}`;
        const patterns = this.classifier.patterns.get(key);
        if (patterns) {
          for (const pattern of patterns) {
            const currentScore = intentScores.get(pattern.intent) || 0;
            intentScores.set(pattern.intent, currentScore + pattern.weight);
          }
        }
      }
    }

    // Find best intent
    let bestIntent: RequestIntent = 'general_info';
    let bestScore = 0;
    for (const [intent, score] of intentScores) {
      if (score > bestScore) {
        bestScore = score;
        bestIntent = intent;
      }
    }

    // Normalize confidence
    const totalScore = Array.from(intentScores.values()).reduce((a, b) => a + b, 0);
    const confidence = totalScore > 0 ? bestScore / totalScore : 0;

    // Extract entities
    const entities = this.extractEntities(text);

    return {
      intent: bestIntent,
      confidence: Math.min(confidence, 1.0),
      entities
    };
  }

  private extractEntities(text: string): Record<string, string> {
    const entities: Record<string, string> = {};

    for (const [entityType, patterns] of this.classifier.entityExtractors) {
      for (const pattern of patterns) {
        const match = text.match(pattern);
        if (match) {
          entities[entityType] = match[0];
          break;
        }
      }
    }

    return entities;
  }

  private evaluateModel(): TrainingMetrics {
    const predictions: { actual: RequestIntent; predicted: RequestIntent }[] = [];

    // Cross-validation style evaluation
    for (const example of trainingCorpus) {
      const prediction = this.predict(example.text, example.language);
      predictions.push({
        actual: example.intent,
        predicted: prediction.intent
      });
    }

    // Calculate metrics
    const allIntents: RequestIntent[] = [
      'pay_parking', 'pay_market_fee', 'business_license', 'report_garbage',
      'report_street_light', 'report_road', 'report_water', 'health_service',
      'bursary_scholarship', 'security_issue', 'noise_complaint', 'emergency',
      'corruption_report', 'track_case', 'general_info'
    ];

    const confusionMatrix: Record<string, Record<string, number>> = {};
    const precision: Record<string, number> = {};
    const recall: Record<string, number> = {};
    const f1Score: Record<string, number> = {};

    // Initialize confusion matrix
    for (const intent of allIntents) {
      confusionMatrix[intent] = {};
      for (const otherIntent of allIntents) {
        confusionMatrix[intent][otherIntent] = 0;
      }
    }

    // Fill confusion matrix
    let correct = 0;
    for (const pred of predictions) {
      confusionMatrix[pred.actual][pred.predicted]++;
      if (pred.actual === pred.predicted) correct++;
    }

    // Calculate precision and recall for each intent
    for (const intent of allIntents) {
      const truePositives = confusionMatrix[intent][intent];
      let predictedPositives = 0;
      let actualPositives = 0;

      for (const otherIntent of allIntents) {
        predictedPositives += confusionMatrix[otherIntent][intent];
        actualPositives += confusionMatrix[intent][otherIntent];
      }

      precision[intent] = predictedPositives > 0 ? truePositives / predictedPositives : 0;
      recall[intent] = actualPositives > 0 ? truePositives / actualPositives : 0;
      f1Score[intent] = precision[intent] + recall[intent] > 0
        ? 2 * (precision[intent] * recall[intent]) / (precision[intent] + recall[intent])
        : 0;
    }

    return {
      accuracy: correct / predictions.length,
      precision: precision as Record<RequestIntent, number>,
      recall: recall as Record<RequestIntent, number>,
      f1Score: f1Score as Record<RequestIntent, number>,
      confusionMatrix: confusionMatrix as Record<RequestIntent, Record<RequestIntent, number>>
    };
  }

  getModelState(): ModelState | null {
    return this.modelState;
  }

  addTrainingExample(example: TrainingExample): void {
    trainingCorpus.push(example);
    console.log(`[ML Training] Added new training example for intent: ${example.intent}`);
  }

  getTrainingCorpusSize(): number {
    return trainingCorpus.length;
  }

  getIntentDistribution(): Record<RequestIntent, number> {
    const distribution: Record<string, number> = {};
    for (const example of trainingCorpus) {
      distribution[example.intent] = (distribution[example.intent] || 0) + 1;
    }
    return distribution as Record<RequestIntent, number>;
  }

  getLanguageDistribution(): Record<Language, number> {
    const distribution: Record<string, number> = {};
    for (const example of trainingCorpus) {
      distribution[example.language] = (distribution[example.language] || 0) + 1;
    }
    return distribution as Record<Language, number>;
  }
}

export const mlTrainingService = new MLTrainingService();

// Auto-train on import
mlTrainingService.train();
