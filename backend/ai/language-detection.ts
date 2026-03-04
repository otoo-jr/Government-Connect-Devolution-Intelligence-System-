import { Language } from "../types";

const LANGUAGE_PATTERNS: Record<Language, { words: RegExp[]; phrases: RegExp[]; weight: number }> = {
  en: {
    words: [
      /\b(the|and|for|with|from|have|been|this|that|what|when|where|how|can|will|would|could|should)\b/gi,
      /\b(report|complaint|issue|problem|help|please|want|need|pay|payment|money|fees|service)\b/gi,
      /\b(parking|garbage|road|water|health|license|business|county|government)\b/gi,
      /\b(hello|hi|hey|good|morning|afternoon|evening|thanks|thank|you|yes|no|okay)\b/gi,
      /\b(how|much|cost|price|fee|amount|total|balance|budget|revenue|income|expense)\b/gi,
    ],
    phrases: [
      /how much/gi, /i want/gi, /i need/gi, /can you/gi, /please help/gi,
      /tell me/gi, /show me/gi, /what is/gi, /where is/gi, /how do/gi,
    ],
    weight: 1.0,
  },
  sw: {
    words: [
      /\b(na|ya|wa|kwa|ni|la|nini|wapi|lini|pia|sana|kabisa|poa|sawa|vipi)\b/gi,
      /\b(nataka|naomba|ripoti|taka|shida|tatizo|saidia|tafadhali|ningependa|ninahitaji)\b/gi,
      /\b(tumepokea|kuhusu|eneo|idara|ombi|nambari|lipa|kulipa|malipo|pesa|fedha)\b/gi,
      /\b(habari|jambo|mambo|vipi|nini|gani|iko|uko|niko|yako|yangu|yetu)\b/gi,
      /\b(barabara|maji|takataka|usalama|afya|hospitali|shule|soko|biashara)\b/gi,
      /\b(serikali|kaunti|kata|mkazi|raia|huduma|msaada|jibu|swali)\b/gi,
      /\b(bei|gharama|kiasi|jumla|mapato|matumizi|bajeti|hesabu)\b/gi,
      /\b(leo|kesho|jana|wiki|mwezi|mwaka|sasa|baadaye|mapema)\b/gi,
    ],
    phrases: [
      /habari yako/gi, /mambo vipi/gi, /je unaweza/gi, /tafadhali saidia/gi,
      /nataka kulipa/gi, /ni kiasi gani/gi, /bei ni ngapi/gi, /iko wapi/gi,
      /nambari ya/gi, /ombi langu/gi, /shida yangu/gi, /msaada wako/gi,
    ],
    weight: 1.2,
  },
  luo: {
    words: [
      /\b(kod|gi|kuom|ma|ne|to|nang'o|kanye|karang'o|kare|bende|kendo)\b/gi,
      /\b(adwaro|akwawo|akonyo|nyaka|ok|en|an|wan|gin|un|gini)\b/gi,
      /\b(chulo|pesa|mar|mondo|timo|ripoto|chandruok|kony|dwoko|penjo)\b/gi,
      /\b(misawa|oyawore|ber|maber|rach|maduong|matin|ng'eny|manok)\b/gi,
      /\b(paka|takataka|wang|pi|yore|barabara|osiptal|sikul|chiro)\b/gi,
      /\b(sirkal|kaunti|gweng|jopiny|jokony|tich|weche|wach)\b/gi,
      /\b(nene|kawuono|kiny|jumbe|dwe|higa|sani|bang'e|kapok)\b/gi,
      /\b(nade|nadi|ang'o|mane|ere|kure|maber|rach|malong'o)\b/gi,
      /\b(erokamano|ero|kamano|oyawore|oriti|mos|kwe|kuom)\b/gi,
    ],
    phrases: [
      /oyawore ahinya/gi, /nade kawuono/gi, /adwaro ng'eyo/gi, /kony an/gi,
      /adwaro chulo/gi, /en pesa adi/gi, /ting' nade/gi, /ni kanye/gi,
      /namba mar/gi, /kwayo mara/gi, /chandruok mara/gi, /kony mari/gi,
      /ang'o maber/gi, /ere gima/gi, /nade gini/gi, /mondo atim/gi,
      /kaka atiyo/gi, /nyisa nade/gi, /ler na/gi, /dwoko mara/gi,
    ],
    weight: 1.5,
  },
  kikuyu: {
    words: [
      /\b(na|wa|ni|kwa|cia|ria|ndai|kuri|nii|ndi|twi|mwi|o)\b/gi,
      /\b(ndeenda|ndagutoria|nderekera|teithagia|uhoro|thaai|ngai)\b/gi,
      /\b(kuriha|mbeeca|parking|kuriporta|mathina|wira|githomo)\b/gi,
      /\b(wega|niega|ega|atia|wendete|gwika|uga|guthii|guka)\b/gi,
      /\b(barabara|mai|cukura|taka|utheri|thibitari|cukuru|nduumo)\b/gi,
      /\b(thirikari|kaunti|gichagi|andu|uteithio|maciaro|uhoro)\b/gi,
      /\b(umuthi|ruciu|ira|kiumia|mweri|mwaka|riu|thutha)\b/gi,
      /\b(niatia|atiriri|ni|no|ee|aca|uu|tiga|reke)\b/gi,
    ],
    phrases: [
      /wega muno/gi, /ni atia/gi, /ndeenda kumenya/gi, /ndeithia/gi,
      /ndeenda kuriha/gi, /ni mbeeca cigana/gi, /ni ku/gi,
      /namba ya/gi, /kwoya gwakwa/gi, /mathina makwa/gi, /uteithio waku/gi,
    ],
    weight: 1.4,
  },
  kisii: {
    words: [
      /\b(na|ne|ase|gose|buna|chigose|kare|riana|nari|ere|ine)\b/gi,
      /\b(nkenda|enyamba|mokonori|omogaka|omogano|omokungu|omonto)\b/gi,
      /\b(gokerera|etura|korisia|oborogi|kobooria|rituko|ekero)\b/gi,
      /\b(mbuya|mbwayaya|rioba|eke|onoenda|kora|gaki|bono)\b/gi,
      /\b(eture|amache|ebisarara|oroba|oboroche|esukuru|echiro)\b/gi,
      /\b(erikari|kaunti|egesaku|abanto|oboteithio|amatwaro)\b/gi,
      /\b(rero|richana|nyareka|emoti|omweri|omwaka|inka|nyuma)\b/gi,
    ],
    phrases: [
      /mbwayaya mono/gi, /ni eke/gi, /nkenda komanya/gi, /nyamba/gi,
      /nkenda gokerera/gi, /ne etura riega/gi, /ni nkoro/gi,
      /namba yao/gi, /erikio riane/gi, /oborogi bwane/gi,
    ],
    weight: 1.4,
  },
  kalenjin: {
    words: [
      /\b(ak|ko|ne|en|ago|ake|kinyo|amun|kakiage|an|che|si)\b/gi,
      /\b(chamge|kongoi|kole|asore|nebo|tai|anyun|mache|konech)\b/gi,
      /\b(konyei|serebis|fees|ribet|chemisiek|kasit|kipsengwet)\b/gi,
      /\b(kong'alal|sait|murenik|taman|inase|mising|kipsang'any)\b/gi,
      /\b(parking|muren|meet|pik|oret|kosobto|sukul|tiptolet)\b/gi,
      /\b(serikali|kaunti|kokwet|bik|konyit|tuguk|ngotutik)\b/gi,
      /\b(raini|betut|kenyisiek|arawet|kenyit|nemi|nenyon)\b/gi,
    ],
    phrases: [
      /chamge missing/gi, /ne ata/gi, /amache komanda/gi, /kony an/gi,
      /amache kokel/gi, /ne shilingik ata/gi, /tai kuno/gi,
      /namba nebo/gi, /peny nebo/gi, /chemisiek chu/gi,
    ],
    weight: 1.4,
  },
  meru: {
    words: [
      /\b(na|ni|kwa|ria|untu|antu|guku|aria|muntu|ndi|twi)\b/gi,
      /\b(ndenda|nguthaitia|utethio|undu|thayii|mbia|gwika)\b/gi,
      /\b(kuriha|mbeca|kuriporta|mathina|wira|githomo|murimi)\b/gi,
      /\b(wega|niega|atia|wendete|gwika|uga|guthii|guka)\b/gi,
      /\b(njira|mai|cukura|taka|utheri|ibitari|sukuru|nduumo)\b/gi,
      /\b(thirikari|kaunti|giita|andu|utethio|matwaro|uhoro)\b/gi,
      /\b(umunthi|rucio|ira|mbeere|mweri|mwaka|rinjui|thutha)\b/gi,
    ],
    phrases: [
      /wega muno/gi, /ni atia/gi, /ndenda kumenya/gi, /ndethia/gi,
      /ndenda kuriha/gi, /ni mbeca jigana/gi, /ni ku/gi,
    ],
    weight: 1.4,
  },
  luhya: {
    words: [
      /\b(na|khu|we|lia|omwana|eshikulu|khulonda|okhulonda|mbu)\b/gi,
      /\b(nindi|nasaba|liria|eyanga|eshindu|owuoyo|khwikala)\b/gi,
      /\b(khulipa|eshisalo|khuriportia|obulayi|khubooria|mulimo)\b/gi,
      /\b(mwayaya|shiena|shieni|oyanza|wendera|okora|yaha)\b/gi,
      /\b(shikulu|amakha|omalako|obulafu|lusibitali|shikuli)\b/gi,
      /\b(serikhali|kaunti|eshisali|abantu|obukoni|amakhuwa)\b/gi,
      /\b(luno|mulalo|nyuma|emwesi|omwakha|bulayi|shivulilo)\b/gi,
    ],
    phrases: [
      /mwayaya mono/gi, /ni shina/gi, /nindi okhwimanya/gi, /nyamba/gi,
      /nindi khulipa/gi, /ni shilingi shinga/gi, /ni wapi/gi,
    ],
    weight: 1.4,
  },
};

const COMMON_GREETINGS: Record<Language, string[]> = {
  en: ["hello", "hi", "hey", "good morning", "good afternoon", "good evening", "greetings"],
  sw: ["habari", "jambo", "mambo", "sasa", "vipi", "poa", "salama", "shikamoo", "hujambo"],
  luo: ["oyawore", "misawa", "nade", "idhi nade", "ber", "ang'o", "amosi"],
  kikuyu: ["wega", "niega", "wi mwega", "uhoro waku", "niki atia", "niatia"],
  kisii: ["mbwayaya", "mbuya", "rioba", "ogoseria", "ase moraa"],
  kalenjin: ["chamge", "sait", "kongoi", "chamgei", "serian"],
  meru: ["wega", "niega", "muuga", "uhoro", "murio"],
  luhya: ["mwayaya", "mbuya", "wuoyo", "shiena", "oliekhwo"],
};

const FINANCIAL_TERMS: Record<Language, string[]> = {
  en: ["money", "pay", "payment", "fee", "fees", "cost", "price", "amount", "budget", "revenue", "income", "expense", "balance", "account", "cash", "mpesa", "bank", "loan", "debt", "owe"],
  sw: ["pesa", "fedha", "lipa", "kulipa", "malipo", "bei", "gharama", "kiasi", "bajeti", "mapato", "matumizi", "salio", "akaunti", "mkopo", "deni"],
  luo: ["pesa", "chulo", "chul", "nene", "ting", "nyingi", "obedhi", "gowi", "holo", "kuong'o"],
  kikuyu: ["mbeeca", "mbeca", "riha", "kuriha", "marihi", "thogora", "muigano", "gukopa", "ngui"],
  kisii: ["etura", "kerera", "gokerera", "amatwaro", "obori", "ekesa"],
  kalenjin: ["shilingik", "kele", "kokel", "chepkonga", "kipsirik", "ngototik"],
  meru: ["mbeca", "mbia", "riha", "kuriha", "thogora", "mukopo"],
  luhya: ["eshisalo", "lipa", "khulipa", "amasalo", "emali", "obukhasi"],
};

export function detectLanguage(text: string, preferredLanguage?: Language): Language {
  const normalizedText = text.toLowerCase().trim();
  const scores: Record<Language, number> = { en: 0, sw: 0, luo: 0, kikuyu: 0, kisii: 0, kalenjin: 0, meru: 0, luhya: 0 };

  for (const [lang, patterns] of Object.entries(LANGUAGE_PATTERNS)) {
    const language = lang as Language;
    
    for (const pattern of patterns.words) {
      const matches = normalizedText.match(pattern);
      if (matches) {
        scores[language] += matches.length * patterns.weight;
      }
    }
    
    for (const pattern of patterns.phrases) {
      const matches = normalizedText.match(pattern);
      if (matches) {
        scores[language] += matches.length * patterns.weight * 2;
      }
    }
  }

  for (const [lang, greetings] of Object.entries(COMMON_GREETINGS)) {
    for (const greeting of greetings) {
      if (normalizedText.includes(greeting.toLowerCase())) {
        scores[lang as Language] += 3;
      }
    }
  }

  for (const [lang, terms] of Object.entries(FINANCIAL_TERMS)) {
    for (const term of terms) {
      if (normalizedText.includes(term.toLowerCase())) {
        scores[lang as Language] += 2;
      }
    }
  }

  let maxScore = 0;
  let detectedLang: Language = preferredLanguage || "en";

  for (const [lang, score] of Object.entries(scores)) {
    if (score > maxScore) {
      maxScore = score;
      detectedLang = lang as Language;
    }
  }

  if (maxScore < 2 && preferredLanguage) {
    return preferredLanguage;
  }

  console.log(`[LanguageDetection] Detected: ${detectedLang} (score: ${maxScore}) for text: "${normalizedText.substring(0, 50)}..."`);
  return detectedLang;
}

export function getLanguageName(code: Language): string {
  const names: Record<Language, string> = {
    en: "English",
    sw: "Kiswahili",
    luo: "Dholuo",
    kikuyu: "Gĩkũyũ",
    kisii: "Ekegusii",
    kalenjin: "Kalenjin",
    meru: "Kimeru",
    luhya: "Luhya",
  };
  return names[code] || "English";
}

export function isFinancialQuery(text: string, language: Language): boolean {
  const normalizedText = text.toLowerCase();
  const terms = FINANCIAL_TERMS[language] || FINANCIAL_TERMS.en;
  return terms.some(term => normalizedText.includes(term.toLowerCase()));
}

export function getGreeting(language: Language): string {
  const greetings = COMMON_GREETINGS[language];
  if (greetings && greetings.length > 0) {
    return greetings[0];
  }
  return "Hello";
}
