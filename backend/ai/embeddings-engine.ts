import { Language } from "../types";
import { KENYA_COUNTIES, SECTORS, CountySlug, SectorKey } from "../data/counties/county-structure";

export interface EmbeddingVector {
  id: string;
  text: string;
  language: Language;
  vector: number[];
  metadata: {
    county?: CountySlug;
    sector?: SectorKey;
    documentType?: string;
    source?: string;
    timestamp?: string;
  };
}

export interface SimilarityResult {
  id: string;
  text: string;
  score: number;
  metadata: EmbeddingVector["metadata"];
}

export interface VectorSearchOptions {
  topK?: number;
  threshold?: number;
  filterCounty?: CountySlug;
  filterSector?: SectorKey;
  filterLanguage?: Language;
}

export interface MultilingualEmbedding {
  text: string;
  language: Language;
  embedding: number[];
  normalizedEmbedding: number[];
}

const EMBEDDING_DIMENSION = 128;

const LANGUAGE_PREFIXES: Record<Language, string[]> = {
  en: ["the", "a", "an", "is", "are", "was", "were", "be", "been", "being", "have", "has", "had", "do", "does", "did", "will", "would", "could", "should", "may", "might", "must", "shall", "can", "need", "dare", "ought", "used", "to"],
  sw: ["na", "ya", "wa", "kwa", "ni", "za", "cha", "la", "vya", "pa", "ku", "katika", "hii", "hiyo", "ile", "hizi", "hizo", "zile", "yake", "wake", "wao", "yao", "zao", "vyao"],
  luo: ["mar", "gi", "ni", "e", "ne", "ka", "to", "bende", "kendo", "kata", "kuom", "kod", "kaka", "nikech", "kamano", "en", "gin", "wan", "un", "an"],
  kikuyu: ["na", "wa", "ya", "cia", "ria", "kia", "gia", "cia", "ma", "ni", "no", "na", "o", "nĩ", "rĩ", "gũ", "kũ", "mũ", "nĩ"],
  kisii: ["na", "ya", "chia", "ria", "bia", "ka", "ke", "ki", "ko", "ku", "mo", "ne", "ni", "no", "o", "ta"],
  kalenjin: ["ne", "ak", "ko", "che", "ko", "ki", "kiy", "kap", "kit", "koi", "kur", "let", "mi", "mie", "ng'o"],
  meru: ["na", "ya", "kia", "ria", "gia", "cia", "ma", "ni", "no", "o", "nĩ", "rĩ", "gũ", "kũ", "mũ"],
  luhya: ["na", "wa", "ya", "cha", "la", "va", "ka", "ke", "ki", "ko", "ku", "mu", "ne", "ni", "no"],
};

const SECTOR_KEYWORDS: Record<SectorKey, string[]> = {
  education: ["school", "education", "student", "teacher", "bursary", "scholarship", "ecde", "university", "college", "shule", "elimu", "mwanafunzi", "sikul", "somo", "thukuru"],
  health: ["hospital", "clinic", "doctor", "nurse", "medicine", "health", "ambulance", "maternal", "hospitali", "daktari", "dawa", "afya", "osiptal", "thieth", "ugima"],
  agriculture_and_cooperatives: ["farm", "agriculture", "crop", "livestock", "cooperative", "fertilizer", "seed", "kilimo", "mkulima", "mazao", "pwodho", "jamii", "urimi"],
  gender_youth_sports_culture_social: ["youth", "sports", "culture", "gender", "social", "vijana", "michezo", "utamaduni", "rawera", "tugo", "anying'a"],
  land_housing_urban_development: ["land", "housing", "urban", "planning", "title", "ardhi", "nyumba", "miji", "lowo", "ot", "mji"],
  trade_investment_manufacturing: ["trade", "business", "market", "license", "investment", "biashara", "soko", "leseni", "ohala", "chiro", "wira"],
  transport_infrastructure_energy: ["road", "transport", "electricity", "energy", "bridge", "barabara", "usafiri", "stima", "yo", "bao", "njira"],
  water_forestry_natural_resources: ["water", "forest", "borehole", "river", "maji", "msitu", "kisima", "pi", "bungu", "mai"],
  environment_climate_change: ["environment", "waste", "garbage", "climate", "pollution", "mazingira", "taka", "hali ya hewa", "yugi", "chwech"],
  finance_planning_economic_affairs: ["budget", "finance", "revenue", "tax", "planning", "bajeti", "fedha", "mapato", "pesa", "mbeca"],
  blue_economy: ["fish", "marine", "ocean", "fishing", "samaki", "bahari", "uvuvi", "rech", "nam"],
  legal_constitutional_affairs: ["legal", "law", "court", "constitution", "sheria", "mahakama", "katiba", "chik", "mbeche"],
  human_resource_public_service: ["staff", "employment", "public service", "recruitment", "wafanyakazi", "ajira", "huduma", "jotich", "wira"],
  tourism: ["tourism", "hotel", "wildlife", "park", "utalii", "hoteli", "wanyama", "park", "aluru"],
};

class MultilingualEmbeddingsEngine {
  private vocabularyIndex: Map<string, number> = new Map();
  private inverseDocumentFrequency: Map<string, number> = new Map();
  private documentCount = 0;
  private embeddingCache: Map<string, number[]> = new Map();
  private vectorStore: EmbeddingVector[] = [];

  constructor() {
    console.log("[Embeddings Engine] Initializing multilingual embeddings engine...");
    this.initializeVocabulary();
    this.loadKnowledgeBase();
    console.log(`[Embeddings Engine] Initialized with ${this.vocabularyIndex.size} vocabulary terms`);
  }

  private initializeVocabulary(): void {
    let index = 0;
    
    for (const [, prefixes] of Object.entries(LANGUAGE_PREFIXES)) {
      for (const prefix of prefixes) {
        if (!this.vocabularyIndex.has(prefix)) {
          this.vocabularyIndex.set(prefix, index++);
        }
      }
    }

    for (const [, keywords] of Object.entries(SECTOR_KEYWORDS)) {
      for (const keyword of keywords) {
        if (!this.vocabularyIndex.has(keyword.toLowerCase())) {
          this.vocabularyIndex.set(keyword.toLowerCase(), index++);
        }
      }
    }

    for (const county of KENYA_COUNTIES) {
      const name = county.name.toLowerCase();
      if (!this.vocabularyIndex.has(name)) {
        this.vocabularyIndex.set(name, index++);
      }
      if (!this.vocabularyIndex.has(county.slug)) {
        this.vocabularyIndex.set(county.slug, index++);
      }
    }

    for (const sector of SECTORS) {
      if (!this.vocabularyIndex.has(sector.key)) {
        this.vocabularyIndex.set(sector.key, index++);
      }
    }

    const commonTerms = [
      "report", "generate", "summary", "analysis", "data", "statistics", "performance",
      "budget", "revenue", "expenditure", "allocation", "project", "status", "progress",
      "ripoti", "muhtasari", "uchambuzi", "takwimu", "utendaji", "bajeti", "mapato",
      "matumizi", "mgawo", "mradi", "hali", "maendeleo", "tathmini", "ufanisi",
      "help", "saidia", "msaada", "information", "habari", "taarifa", "question", "swali",
      "problem", "tatizo", "issue", "suala", "request", "ombi", "complaint", "malalamiko",
    ];

    for (const term of commonTerms) {
      if (!this.vocabularyIndex.has(term)) {
        this.vocabularyIndex.set(term, index++);
      }
    }
  }

  private loadKnowledgeBase(): void {
    for (const county of KENYA_COUNTIES) {
      for (const sector of SECTORS) {
        const docId = `${county.slug}_${sector.key}`;
        const text = `${county.name} ${sector.name} ${sector.description}`;
        
        const embedding: EmbeddingVector = {
          id: docId,
          text,
          language: "en",
          vector: this.generateEmbedding(text, "en"),
          metadata: {
            county: county.slug as CountySlug,
            sector: sector.key as SectorKey,
            documentType: "sector_overview",
            source: "knowledge_base",
            timestamp: new Date().toISOString(),
          },
        };
        
        this.vectorStore.push(embedding);
        this.documentCount++;
      }
    }

    console.log(`[Embeddings Engine] Loaded ${this.vectorStore.length} knowledge base vectors`);
  }

  private tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, " ")
      .split(/\s+/)
      .filter(token => token.length > 1);
  }

  private generateEmbedding(text: string, language: Language): number[] {
    const cacheKey = `${language}:${text}`;
    if (this.embeddingCache.has(cacheKey)) {
      return this.embeddingCache.get(cacheKey)!;
    }

    const tokens = this.tokenize(text);
    const vector = new Array(EMBEDDING_DIMENSION).fill(0);

    for (const token of tokens) {
      const vocabIndex = this.vocabularyIndex.get(token);
      if (vocabIndex !== undefined) {
        const hashIndex = vocabIndex % EMBEDDING_DIMENSION;
        vector[hashIndex] += 1;

        const idf = this.inverseDocumentFrequency.get(token) || 1;
        vector[hashIndex] *= idf;
      }

      const hash1 = this.hashString(token) % EMBEDDING_DIMENSION;
      const hash2 = this.hashString(token + "_2") % EMBEDDING_DIMENSION;
      vector[hash1] += 0.5;
      vector[hash2] += 0.3;
    }

    const langPrefixes = LANGUAGE_PREFIXES[language] || [];
    let langBoost = 0;
    for (const token of tokens) {
      if (langPrefixes.includes(token)) {
        langBoost += 0.1;
      }
    }
    
    const langIndex = Object.keys(LANGUAGE_PREFIXES).indexOf(language);
    if (langIndex >= 0) {
      vector[langIndex] += langBoost;
    }

    const normalized = this.normalizeVector(vector);
    this.embeddingCache.set(cacheKey, normalized);
    
    return normalized;
  }

  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  }

  private normalizeVector(vector: number[]): number[] {
    const magnitude = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
    if (magnitude === 0) return vector;
    return vector.map(val => val / magnitude);
  }

  private cosineSimilarity(vec1: number[], vec2: number[]): number {
    let dotProduct = 0;
    for (let i = 0; i < vec1.length; i++) {
      dotProduct += vec1[i] * vec2[i];
    }
    return dotProduct;
  }

  embed(text: string, language: Language): MultilingualEmbedding {
    const embedding = this.generateEmbedding(text, language);
    return {
      text,
      language,
      embedding,
      normalizedEmbedding: embedding,
    };
  }

  search(query: string, language: Language, options: VectorSearchOptions = {}): SimilarityResult[] {
    const { topK = 10, threshold = 0.1, filterCounty, filterSector, filterLanguage } = options;
    
    const queryEmbedding = this.generateEmbedding(query, language);
    const results: SimilarityResult[] = [];

    for (const doc of this.vectorStore) {
      if (filterCounty && doc.metadata.county !== filterCounty) continue;
      if (filterSector && doc.metadata.sector !== filterSector) continue;
      if (filterLanguage && doc.language !== filterLanguage) continue;

      const score = this.cosineSimilarity(queryEmbedding, doc.vector);
      
      if (score >= threshold) {
        results.push({
          id: doc.id,
          text: doc.text,
          score,
          metadata: doc.metadata,
        });
      }
    }

    return results
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  addDocument(text: string, language: Language, metadata: EmbeddingVector["metadata"]): string {
    const id = `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const embedding: EmbeddingVector = {
      id,
      text,
      language,
      vector: this.generateEmbedding(text, language),
      metadata,
    };
    
    this.vectorStore.push(embedding);
    this.documentCount++;
    
    console.log(`[Embeddings Engine] Added document ${id} to vector store`);
    return id;
  }

  detectLanguage(text: string): { language: Language; confidence: number } {
    const tokens = this.tokenize(text);
    const langScores: Record<Language, number> = {
      en: 0, sw: 0, luo: 0, kikuyu: 0, kisii: 0, kalenjin: 0, meru: 0, luhya: 0,
    };

    for (const token of tokens) {
      for (const [lang, prefixes] of Object.entries(LANGUAGE_PREFIXES)) {
        if (prefixes.includes(token)) {
          langScores[lang as Language] += 1;
        }
      }
    }

    let maxLang: Language = "en";
    let maxScore = 0;
    let totalScore = 0;

    for (const [lang, score] of Object.entries(langScores)) {
      totalScore += score;
      if (score > maxScore) {
        maxScore = score;
        maxLang = lang as Language;
      }
    }

    const confidence = totalScore > 0 ? maxScore / totalScore : 0.5;
    return { language: maxLang, confidence };
  }

  detectSector(text: string): { sector: SectorKey | null; confidence: number } {
    const tokens = this.tokenize(text);
    const sectorScores: Record<string, number> = {};

    for (const [sector, keywords] of Object.entries(SECTOR_KEYWORDS)) {
      sectorScores[sector] = 0;
      for (const token of tokens) {
        for (const keyword of keywords) {
          if (token === keyword.toLowerCase() || token.includes(keyword.toLowerCase())) {
            sectorScores[sector] += 1;
          }
        }
      }
    }

    let maxSector: SectorKey | null = null;
    let maxScore = 0;
    let totalScore = 0;

    for (const [sector, score] of Object.entries(sectorScores)) {
      totalScore += score;
      if (score > maxScore) {
        maxScore = score;
        maxSector = sector as SectorKey;
      }
    }

    const confidence = totalScore > 0 ? maxScore / totalScore : 0;
    return { sector: maxScore > 0 ? maxSector : null, confidence };
  }

  detectCounty(text: string): { county: CountySlug | null; confidence: number } {
    const lowerText = text.toLowerCase();
    
    for (const county of KENYA_COUNTIES) {
      if (lowerText.includes(county.name.toLowerCase()) || lowerText.includes(county.slug)) {
        return { county: county.slug as CountySlug, confidence: 1.0 };
      }
    }

    return { county: null, confidence: 0 };
  }

  getVectorStoreSize(): number {
    return this.vectorStore.length;
  }

  getVocabularySize(): number {
    return this.vocabularyIndex.size;
  }
}

export const embeddingsEngine = new MultilingualEmbeddingsEngine();
