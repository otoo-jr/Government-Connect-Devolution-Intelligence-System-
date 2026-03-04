import { Language, AIAction } from "../types";

interface ResponseContext {
  issue?: string;
  location?: string;
  department?: string;
  status?: string;
  details?: string;
  info?: string;
  amount?: number;
  fee?: number;
  county?: string;
  sector?: string;
  caseNumber?: string;
  userName?: string;
  serviceName?: string;
  processingTime?: string;
  documents?: string[];
  contact?: string;
}

const CONVERSATIONAL_RESPONSES: Record<Language, {
  greetings: string[];
  acknowledgments: string[];
  transitions: string[];
  closings: string[];
  empathy: string[];
  encouragement: string[];
  financialIntro: string[];
}> = {
  en: {
    greetings: [
      "Hello! Welcome to Government Connect.",
      "Hi there! I'm here to help you with county services.",
      "Good day! How may I assist you today?",
      "Welcome! I'm your Government Connect assistant.",
    ],
    acknowledgments: [
      "I understand what you need.",
      "Got it, let me help you with that.",
      "Absolutely, I can assist you with this.",
      "Sure thing, I'm on it.",
    ],
    transitions: [
      "Here's what I found for you:",
      "Based on your request, here's the information:",
      "Let me break this down for you:",
      "Here are the details you need:",
    ],
    closings: [
      "Is there anything else I can help you with?",
      "Feel free to ask if you need more assistance.",
      "Let me know if you have any other questions.",
      "I'm here if you need anything else.",
    ],
    empathy: [
      "I understand this can be frustrating.",
      "I appreciate your patience.",
      "I know how important this is to you.",
      "Thank you for bringing this to our attention.",
    ],
    encouragement: [
      "We're working to resolve this as quickly as possible.",
      "Your feedback helps us improve our services.",
      "Together, we can make our county better.",
      "Your voice matters in improving public services.",
    ],
    financialIntro: [
      "Regarding the costs and fees:",
      "Here's the financial breakdown:",
      "Let me explain the payment details:",
      "About the fees involved:",
    ],
  },
  sw: {
    greetings: [
      "Habari! Karibu Government Connect.",
      "Jambo! Niko hapa kukusaidia na huduma za kaunti.",
      "Habari za leo! Naweza kukusaidia vipi?",
      "Karibu sana! Mimi ni msaidizi wako wa Government Connect.",
    ],
    acknowledgments: [
      "Nimeelewa unachohitaji.",
      "Sawa, acha nikuonyeshe.",
      "Bila shaka, nitakusaidia na hilo.",
      "Hakuna wasiwasi, nitashughulikia.",
    ],
    transitions: [
      "Hizi ndizo taarifa nilizozipata:",
      "Kulingana na ombi lako, hii ndiyo habari:",
      "Acha nikueleze kwa undani:",
      "Hizi ndizo taarifa unazohitaji:",
    ],
    closings: [
      "Je, kuna kitu kingine naweza kukusaidia?",
      "Usisite kuuliza ikiwa unahitaji msaada zaidi.",
      "Nijulishe kama una maswali mengine.",
      "Niko hapa ikiwa unahitaji chochote kingine.",
    ],
    empathy: [
      "Ninaelewa hii inaweza kukatisha tamaa.",
      "Nashukuru uvumilivu wako.",
      "Najua hii ni muhimu kwako.",
      "Asante kwa kutuambia kuhusu hili.",
    ],
    encouragement: [
      "Tunafanya kazi kutatua hili haraka iwezekanavyo.",
      "Maoni yako yanasaidia kuboresha huduma zetu.",
      "Pamoja, tunaweza kuboresha kaunti yetu.",
      "Sauti yako ni muhimu katika kuboresha huduma za umma.",
    ],
    financialIntro: [
      "Kuhusu gharama na ada:",
      "Hii ndio muhtasari wa fedha:",
      "Acha nieleze maelezo ya malipo:",
      "Kuhusu ada zinazohusika:",
    ],
  },
  luo: {
    greetings: [
      "Oyawore! Karibu Government Connect.",
      "Misawa! An ka mondo akonyi gi weche mag kaunti.",
      "Nade kawuono! Anyalo konyi nade?",
      "Karibu ahinya! An e jakonyi mar Government Connect.",
    ],
    acknowledgments: [
      "Asewinjo gima idwaro.",
      "Sawa, we akonyi gi mano.",
      "Ee, anyalo konyi gi mano.",
      "Onge wach, abiro timo.",
    ],
    transitions: [
      "Ma e gima aseyudo:",
      "Kaluwore gi kwayoni, ma e weche:",
      "We anyisi maber:",
      "Ma e weche midwaro ng'eyo:",
    ],
    closings: [
      "Be nitie gima chielo manyalo konyi godo?",
      "Penj ka idwaro kony momedore.",
      "Nyisa ka in gi penjo moko.",
      "An ka ka idwaro gimoro amora.",
    ],
    empathy: [
      "Awinjo ni mano nyalo chandi.",
      "Erokamano kuom hori.",
      "Ang'eyo ni mano duong' ahinya ni in.",
      "Erokamano kuom nyisowa kuom wachni.",
    ],
    encouragement: [
      "Watiyo matek mondo walosi wachni piyo.",
      "Wechegi miwacho konyowa loso tichwa.",
      "Kaachiel, wanyalo miyo kaunti wabedo maber.",
      "Wechegi miwacho gin madongo e loso tich sirkal.",
    ],
    financialIntro: [
      "Kuom weche mag pesa:",
      "Ma e kaka pesa ochungore:",
      "We alerni weche mag chudo:",
      "Kuom gowi midwaro chulo:",
    ],
  },
  kikuyu: {
    greetings: [
      "Wega muno! Karibu Government Connect.",
      "Nĩ atĩa! Ndi haha gũkũteithia na wĩra wa kaunti.",
      "Uhoro waku! No ngũteithie atĩa ũmũthĩ?",
      "Karibu muno! Nĩ ndĩ mũteithia waku wa Government Connect.",
    ],
    acknowledgments: [
      "Nĩndamenya ũrĩa ũkwenda.",
      "Nĩ wega, reke ngũteithie na ũcio.",
      "Ĩĩ, no ngũteithie na ũcio.",
      "Tiga wĩ ũhoro, nĩngwĩka.",
    ],
    transitions: [
      "Ũũ nĩ ũrĩa ndakuona:",
      "Kũringana na kwĩhoya gwaku, ũũ nĩ ũhoro:",
      "Reke ngũkwĩra wega:",
      "Ũũ nĩ ũhoro ũkwenda:",
    ],
    closings: [
      "Nĩ kũrĩ kĩndu kĩngĩ no ngũteithie nakĩo?",
      "Ndũkatigĩre kũũria ũngĩkwenda ũteithio ũngĩ.",
      "Njĩre ũngĩkorwo na mauũrio mangĩ.",
      "Ndĩ haha ũngĩkwenda kĩndu kĩngĩ.",
    ],
    empathy: [
      "Nĩndamenya ũcio no ũkũnyiihĩrie.",
      "Nĩ ngũcokeria ngaatho nĩ kũhorera.",
      "Nĩnjũĩ ũcio nĩ mũhĩmu mũno kũrĩ we.",
      "Nĩ wega mũno gũtũhĩtũkĩria ũhoro ũyũ.",
    ],
    encouragement: [
      "Tũrĩ gũtumĩra wĩra gũtheria ũũ haraka.",
      "Mawĩra maku nĩ matũteithagĩria gũcooka wĩra witũ.",
      "Hamwe, tũngĩhota gũtũma kaunti ĩitũ ĩtuĩke njega.",
      "Mũgambo waku nĩ wa bata mũno.",
    ],
    financialIntro: [
      "Ũhoro wa mbeca:",
      "Ũũ nĩ ũrĩa mbeca cĩrĩ:",
      "Reke ngũkwĩra ũhoro wa kũriha:",
      "Ũhoro wa fees:",
    ],
  },
  kisii: {
    greetings: [
      "Mbwayaya! Karibu Government Connect.",
      "Mbuya! Ane ndi aha gokonya na oboroche bwa kaunti.",
      "Rioba! Nare gokonya ase?",
      "Karibu mono! Ane ne omokonyi oyo Government Connect.",
    ],
    acknowledgments: [
      "Nkomire erio onoreka.",
      "Bono, rega ngokonye na erio.",
      "Ee, nare gokonya na erio.",
      "Taigwe, nkokora.",
    ],
    transitions: [
      "Erio ne erio nkomire:",
      "Korengana na erikio riao, erio ne amatwaro:",
      "Rega nkobooria bono:",
      "Erio ne amatwaro onoreka:",
    ],
    closings: [
      "Ase gokwo eshindu shinge nare gokonya nasho?",
      "Toraigoka kobooria onkoreka oboteithio boge.",
      "Nyamba onkoreka amaswali amange.",
      "Ndi aha onkoreka eshindu shinge.",
    ],
    empathy: [
      "Nkomire erio rinare rikoosia.",
      "Ngokoera nkorengwa ase korera.",
      "Nkomanya erio ne rike mono kore.",
      "Gokoera mono ase kotwaroreria erio ere.",
    ],
    encouragement: [
      "Torikorera mono gothuura erio bwango.",
      "Amatwaro ao akotera gothuura oboroche bwito.",
      "Amwe, torare gothuura kaunti ito.",
      "Omwamo oyo ne oke mono.",
    ],
    financialIntro: [
      "Ase amatwaro ama etura:",
      "Erio ne ekiagera chia etura:",
      "Rega ngoboorie amatwaro ama gokerera:",
      "Ase amatwaro ama fees:",
    ],
  },
  kalenjin: {
    greetings: [
      "Chamge! Karibu Government Connect.",
      "Sait! Amache konyit ak boisiet nebo kaunti.",
      "Kongoi! Amache konyun ata?",
      "Karibu missing! Ane konetisiet nebo Government Connect.",
    ],
    acknowledgments: [
      "Kamache ngotutiet neo.",
      "Sawa, rega akonyun ak yon.",
      "Ee, amache konyun ak yon.",
      "Ma kwong'it, akora.",
    ],
    transitions: [
      "Yon ne ngotutik kanyoche:",
      "Kogas peny neo, yon ne ngotutik:",
      "Rega anenun kogas:",
      "Yon ne ngotutik imache:",
    ],
    closings: [
      "Yon kigwong tugul imache akonyun?",
      "Ma kager kobet ungot imache konyit age.",
      "Nyorun kot yon kigwong maswali age.",
      "Ane kayai ungot imache tugul age.",
    ],
    empathy: [
      "Kamache konetisiek yon inegu kasarian.",
      "Kong'alal amun horet neo.",
      "Kamanda yon ne yae missing kore.",
      "Kong'alal amun koboru yon.",
    ],
    encouragement: [
      "Kiboisiongu missing kothuuro yon haraka.",
      "Ngotutik chou kikonech kethuuro boisiet chitok.",
      "Amwae, kimuche kethuuro kaunti chitok.",
      "Ngotutik chou ne yae missing.",
    ],
    financialIntro: [
      "Kogas ngotutik nebo shilingik:",
      "Yon ne tuguk nebo shilingik:",
      "Rega anenun ngotutik nebo kokel:",
      "Kogas ngotutik nebo fees:",
    ],
  },
  meru: {
    greetings: [
      "Wega muno! Karibu Government Connect.",
      "Murio! Ndi haha gũkũteithia na wĩra wa kaunti.",
      "Uhoro waku! No nguteithie atia ũmũnthi?",
      "Karibu muno! Nĩ ndĩ mũteithia waku wa Government Connect.",
    ],
    acknowledgments: [
      "Nĩndamenya ũrĩa ũkwenda.",
      "Nĩ wega, reka nguteithie na ũcio.",
      "Ee, no nguteithie na ũcio.",
      "Tigwa wĩ ũhoro, nĩngwĩka.",
    ],
    transitions: [
      "Ũũ nĩ ũrĩa ndakuona:",
      "Kũringana na kwĩhoya gwaku, ũũ nĩ ũhoro:",
      "Reka ngũkwĩra wega:",
      "Ũũ nĩ ũhoro ũkwenda:",
    ],
    closings: [
      "Nĩ kũrĩ kĩndu kĩngĩ no nguteithie nakĩo?",
      "Ndũkatigĩre kũũria ũngĩkwenda ũteithio ũngĩ.",
      "Njĩre ũngĩkorwo na mauũrio mangĩ.",
      "Ndĩ haha ũngĩkwenda kĩndu kĩngĩ.",
    ],
    empathy: [
      "Nĩndamenya ũcio no ũkũnyihĩrie.",
      "Nĩ ngũcokeria ngaatho nĩ kũhorera.",
      "Nĩnjũĩ ũcio nĩ mũhĩmu mũno kũrĩ we.",
      "Nĩ wega mũno gũtũhĩtũkĩria ũhoro ũyũ.",
    ],
    encouragement: [
      "Tũrĩ gũtumĩra wĩra gũtheria ũũ haraka.",
      "Mawĩra maku nĩ matũteithagĩria gũcooka wĩra witũ.",
      "Hamwe, tũngĩhota gũtũma kaunti ĩitũ ĩtuĩke njega.",
      "Mũgambo waku nĩ wa bata mũno.",
    ],
    financialIntro: [
      "Ũhoro wa mbeca:",
      "Ũũ nĩ ũrĩa mbeca jĩrĩ:",
      "Reka ngũkwĩra ũhoro wa kũriha:",
      "Ũhoro wa fees:",
    ],
  },
  luhya: {
    greetings: [
      "Mwayaya! Karibu Government Connect.",
      "Mbuya! Nindi aha okhukhonya na omulimu kwa kaunti.",
      "Shiena! Ndare okhukhonyia shina?",
      "Karibu mono! Ane ne omukhonyi wao wa Government Connect.",
    ],
    acknowledgments: [
      "Ndimanyire shino oyanza.",
      "Bono, rekha ndikhonye na eshio.",
      "Ee, ndare okhukhonyia na eshio.",
      "Taikhwe, ndakhora.",
    ],
    transitions: [
      "Eshino ne eshino ndabona:",
      "Okhurengana na elirio liao, eshino ne amatwaro:",
      "Rekha ndiboorie bono:",
      "Eshino ne amatwaro oyanza:",
    ],
    closings: [
      "Ase okhuli eshindu shinge ndare okhukhonyia nashio?",
      "Toraigokha okhuboria okoreka obukoni buge.",
      "Nyambia okoreka amaswali amange.",
      "Ndi aha okoreka eshindu shinge.",
    ],
    empathy: [
      "Ndimanyire eshio rinare rikoosia.",
      "Ndikoera ndirenga ase okhukherera.",
      "Ndimanya eshio ne rike mono kore.",
      "Okhoera mono ase okhutwalorera eshio ere.",
    ],
    encouragement: [
      "Turikorera mono okhumalira eshio bwangu.",
      "Amatwaro ao akhotera okhumalira obulimu bwefwe.",
      "Pamwe, turare okhumalira kaunti yefwe.",
      "Omwamo oyo ne oke mono.",
    ],
    financialIntro: [
      "Ase amatwaro ama eshisalo:",
      "Eshino ne ekiagera chia eshisalo:",
      "Rekha ndiboorie amatwaro ama okhulipa:",
      "Ase amatwaro ama fees:",
    ],
  },
};

const SERVICE_RESPONSES: Record<Language, Record<string, string>> = {
  en: {
    parking_info: "Parking fees in {{county}} vary by zone:\n\n• CBD Zone A: KES 200/hour (max KES 500/day)\n• Zone B: KES 150/hour (max KES 400/day)\n• Zone C: KES 100/hour (max KES 300/day)\n\nPayment Methods:\n• M-Pesa Paybill: 123456\n• Government Connect App\n• Pay at parking meters\n\nYour vehicle will be registered and you'll receive an SMS confirmation.",
    
    market_fees: "Market stall fees in {{county}}:\n\n• Daily stall: KES 50-200 depending on market\n• Weekly permit: KES 300-1,000\n• Monthly permit: KES 1,000-3,500\n\nTo pay:\n1. Visit the county revenue office\n2. Use M-Pesa Paybill: 123456\n3. Or pay through Government Connect\n\nYou'll receive a receipt which serves as your permit.",
    
    business_license: "Business license requirements in {{county}}:\n\n📋 Required Documents:\n• Copy of National ID\n• KRA PIN Certificate\n• Passport photos (2)\n• Lease agreement or title deed\n• Health certificate (for food businesses)\n\n💰 Fees range from KES 5,000 to KES 50,000 depending on business type and size.\n\n⏱️ Processing time: 3-14 working days\n\n📍 Apply at: County Revenue Office or online via Government Connect",
    
    bursary: "County bursary application process:\n\n📋 Requirements:\n• Student admission letter\n• Copy of parent/guardian ID\n• Fee structure from school\n• Death certificate (if orphan)\n• Proof of income or hardship\n\n💰 Amounts: KES 10,000 - 50,000 depending on need and level\n\n⏱️ Application period: Usually January-March and July-September\n\n📍 Submit at: Ward Administrator's office or County Education Office",
    
    health_services: "Available county health services:\n\n🏥 Level 4 & 5 Hospitals:\n• Outpatient services: KES 50-200\n• Inpatient (per day): KES 500-2,000\n• Maternity: KES 2,000-5,000\n• Laboratory tests: KES 100-1,500\n\n💉 Free Services:\n• Immunization\n• Antenatal care\n• TB treatment\n• HIV/AIDS services\n\n📍 Find nearest facility via Government Connect or call 1199",
    
    water_connection: "New water connection process:\n\n📋 Requirements:\n• Copy of National ID\n• Title deed or lease agreement\n• Approved building plan\n• Recent utility bill from property\n\n💰 Fees:\n• Application: KES 500\n• Connection fee: KES 5,000-15,000\n• Meter deposit: KES 3,000\n\n⏱️ Processing: 14-30 working days\n\n📍 Apply at: County Water Office",
    
    land_rates: "Land rates and property taxes:\n\n💰 Annual rates are calculated based on:\n• Unimproved site value (USV)\n• Property location and zone\n• Land use category\n\nPayment:\n• Due by June 30th each year\n• 10% penalty for late payment\n• Pay via M-Pesa, bank, or county office\n\n📋 To check your rates: Visit the county lands office with your title deed number",
  },
  sw: {
    parking_info: "Ada za maegesho katika {{county}} zinatofautiana kulingana na eneo:\n\n• Eneo A la CBD: KES 200/saa (max KES 500/siku)\n• Eneo B: KES 150/saa (max KES 400/siku)\n• Eneo C: KES 100/saa (max KES 300/siku)\n\nNjia za Malipo:\n• M-Pesa Paybill: 123456\n• Programu ya Government Connect\n• Lipa kwa mashine ya maegesho\n\nGari lako litasajiliwa na utapata SMS ya uthibitisho.",
    
    market_fees: "Ada za vibanda vya soko katika {{county}}:\n\n• Kibanda cha siku: KES 50-200 kulingana na soko\n• Kibali cha wiki: KES 300-1,000\n• Kibali cha mwezi: KES 1,000-3,500\n\nKulipa:\n1. Tembelea ofisi ya mapato ya kaunti\n2. Tumia M-Pesa Paybill: 123456\n3. Au lipa kupitia Government Connect\n\nUtapata risiti ambayo inatumika kama kibali chako.",
    
    business_license: "Mahitaji ya leseni ya biashara katika {{county}}:\n\n📋 Nyaraka Zinazohitajika:\n• Nakala ya Kitambulisho cha Kitaifa\n• Cheti cha KRA PIN\n• Picha za pasipoti (2)\n• Mkataba wa kukodi au hati miliki\n• Cheti cha afya (kwa biashara za chakula)\n\n💰 Ada zinaanzia KES 5,000 hadi KES 50,000 kulingana na aina na ukubwa wa biashara.\n\n⏱️ Muda wa usindikaji: Siku 3-14 za kazi\n\n📍 Omba kwa: Ofisi ya Mapato ya Kaunti au mtandaoni kupitia Government Connect",
    
    bursary: "Mchakato wa maombi ya bursary ya kaunti:\n\n📋 Mahitaji:\n• Barua ya kukubalika shuleni\n• Nakala ya kitambulisho cha mzazi/mlezi\n• Muundo wa ada kutoka shule\n• Cheti cha kifo (kwa yatima)\n• Uthibitisho wa mapato au ugumu\n\n💰 Kiasi: KES 10,000 - 50,000 kulingana na uhitaji na kiwango\n\n⏱️ Kipindi cha maombi: Kawaida Januari-Machi na Julai-Septemba\n\n📍 Wasilisha kwa: Ofisi ya Msimamizi wa Kata au Ofisi ya Elimu ya Kaunti",
  },
  luo: {
    parking_info: "Gowi mar park e {{county}} opogore kaluwore gi kar:\n\n• Kar A mar CBD: KES 200/saa (moloyo KES 500/ndalo)\n• Kar B: KES 150/saa (moloyo KES 400/ndalo)\n• Kar C: KES 100/saa (moloyo KES 300/ndalo)\n\nYore mag Chudo:\n• M-Pesa Paybill: 123456\n• App mar Government Connect\n• Chul e mashine mar park\n\nGari mari ibiro ndik kendo ibiro yudo SMS mar lero.",
    
    market_fees: "Gowi mar siro e {{county}}:\n\n• Siro mar ndalo: KES 50-200 kaluwore gi chiro\n• Oboke mar juma: KES 300-1,000\n• Oboke mar dwe: KES 1,000-3,500\n\nMondo Ichul:\n1. Dhi e ofis mar mapato mar kaunti\n2. Ti gi M-Pesa Paybill: 123456\n3. Kata ichul kuom Government Connect\n\nIbiro yudo risiti matiyo kaka obokeni.",
    
    business_license: "Dwaro mag leseni mar ohala e {{county}}:\n\n📋 Gik Midwaro:\n• Kopi mar ID mar Kenya\n• Sertifiket mar KRA PIN\n• Picha mag pasipot (2)\n• Oruok mar ot kata hati\n• Sertifiket mar ngima (kuom ohala mag chiemo)\n\n💰 Gowi chakore KES 5,000 nyaka KES 50,000 kaluwore gi kit ohala kod duong'e.\n\n⏱️ Kinde mar timo: Ndalo 3-14 mag tich\n\n📍 Kwa kwa: Ofis mar Mapato mar Kaunti kata e intanet kuom Government Connect",
    
    bursary: "Kaka ikwayo bursary mar kaunti:\n\n📋 Gik Midwaro:\n• Barua mar rwako e sikul\n• Kopi mar ID mar janyuol/jarit\n• Kit gowi mar sikul\n• Sertifiket mar tho (ka en nyathi kiye)\n• Nyiso ni ionge gi mwandu\n\n💰 Okang: KES 10,000 - 50,000 kaluwore gi dwaro kod rang\n\n⏱️ Kinde mar kwayo: Pile Januari-Mach gi Julai-Septemba\n\n📍 Ket kwa: Ofis mar Jatend Ward kata Ofis mar Somo mar Kaunti",
  },
  kikuyu: {
    parking_info: "Fees cia parking rĩ {{county}} nĩ ciathambanĩte na mũhĩrĩga:\n\n• Mũhĩrĩga A wa CBD: KES 200/ithaa (kaĩrĩ KES 500/mũthenya)\n• Mũhĩrĩga B: KES 150/ithaa (kaĩrĩ KES 400/mũthenya)\n• Mũhĩrĩga C: KES 100/ithaa (kaĩrĩ KES 300/mũthenya)\n\nNjĩra cia Kũriha:\n• M-Pesa Paybill: 123456\n• App ya Government Connect\n• Riha kũrĩ mashine cia parking\n\nNgari yaku nĩĩkwandĩkwo na ũkaũhĩrwo SMS ya kũmenyithia.",
    
    market_fees: "Fees cia nduumo rĩ {{county}}:\n\n• Nduumo ya mũthenya: KES 50-200 mathĩĩna na nduumo\n• Rũtha rwa kĩumia: KES 300-1,000\n• Rũtha rwa mweri: KES 1,000-3,500\n\nGũkũriha:\n1. Thĩĩ ofisi ya mapato ya kaunti\n2. Tumĩra M-Pesa Paybill: 123456\n3. Kana riha kuuma Government Connect\n\nŨgũkũhĩrwo risiti ĩrĩa ĩtumĩkaga ta rũtha rwaku.",
  },
  kisii: {
    parking_info: "Amatwaro ama parking ase {{county}} aiganire korengana na ekiagera:\n\n• Ekiagera A chia CBD: KES 200/esaa (max KES 500/rituko)\n• Ekiagera B: KES 150/esaa (max KES 400/rituko)\n• Ekiagera C: KES 100/esaa (max KES 300/rituko)\n\nEnyore chia Gokerera:\n• M-Pesa Paybill: 123456\n• App ya Government Connect\n• Kerera ase emashine chia parking\n\nMotokaa yao eandikwe konyarwo SMS ya kobooria.",
  },
  kalenjin: {
    parking_info: "Fees nebo parking ko {{county}} kiboisi kogas kit:\n\n• Kit A nebo CBD: KES 200/sait (max KES 500/betut)\n• Kit B: KES 150/sait (max KES 400/betut)\n• Kit C: KES 100/sait (max KES 300/betut)\n\nOrenik nebo Kokel:\n• M-Pesa Paybill: 123456\n• App nebo Government Connect\n• Kel age mashini nebo parking\n\nMotokaar neo kitesit ak ingorun SMS nebo konet.",
  },
  meru: {
    parking_info: "Fees cia parking rĩ {{county}} nĩ ciathambanĩte na mũhĩrĩga:\n\n• Mũhĩrĩga A wa CBD: KES 200/ithaa (kaĩrĩ KES 500/mũnthi)\n• Mũhĩrĩga B: KES 150/ithaa (kaĩrĩ KES 400/mũnthi)\n• Mũhĩrĩga C: KES 100/ithaa (kaĩrĩ KES 300/mũnthi)\n\nNjĩra jia Kũriha:\n• M-Pesa Paybill: 123456\n• App ya Government Connect\n• Riha kũrĩ mashine jia parking",
  },
  luhya: {
    parking_info: "Amatwaro ama parking ase {{county}} aiganire korengana na ekiagera:\n\n• Ekiagera A chia CBD: KES 200/esaa (max KES 500/olunaku)\n• Ekiagera B: KES 150/esaa (max KES 400/olunaku)\n• Ekiagera C: KES 100/esaa (max KES 300/olunaku)\n\nEnyore chia Okhulipa:\n• M-Pesa Paybill: 123456\n• App ya Government Connect\n• Lipa ase emashine chia parking",
  },
};

export function generateResponse(
  language: Language,
  action: AIAction,
  context: ResponseContext,
): string {
  const responses = CONVERSATIONAL_RESPONSES[language] || CONVERSATIONAL_RESPONSES.en;
  
  const greeting = responses.greetings[Math.floor(Math.random() * responses.greetings.length)];
  const closing = responses.closings[Math.floor(Math.random() * responses.closings.length)];
  
  let response = "";
  
  switch (action) {
    case "create_request":
      response = buildCreateRequestResponse(language, context, responses);
      break;
    case "get_request_status":
      response = buildStatusResponse(language, context, responses);
      break;
    case "general_answer":
      response = buildGeneralResponse(language, context, responses);
      break;
    case "escalate":
      response = buildEscalateResponse(language, context, responses);
      break;
    case "ask_for_info":
      response = buildAskInfoResponse(language, context, responses);
      break;
    default:
      response = `${greeting}\n\n${context.info || ""}\n\n${closing}`;
  }
  
  return response;
}

function buildCreateRequestResponse(
  language: Language,
  context: ResponseContext,
  responses: typeof CONVERSATIONAL_RESPONSES.en
): string {
  const templates: Record<Language, string> = {
    en: `✅ **Request Successfully Submitted**

${responses.acknowledgments[0]}

📋 **Request Details:**
• Issue: {{ISSUE}}
• Location: {{LOCATION}}
• Department: {{DEPARTMENT}}
• Case Number: {{CASE_ID}}
• Priority: Normal

**What happens next:**
1. Your case has been assigned to the {{DEPARTMENT}} department
2. You will receive SMS updates on progress
3. Expected resolution time: 3-7 working days

💡 **Track your case** anytime by saying "Track case {{CASE_ID}}" or visiting the Government Connect app.

${responses.closings[0]}`,

    sw: `✅ **Ombi Limepokelewa Kikamilifu**

${responses.acknowledgments[0]}

📋 **Maelezo ya Ombi:**
• Tatizo: {{ISSUE}}
• Mahali: {{LOCATION}}
• Idara: {{DEPARTMENT}}
• Nambari ya Kesi: {{CASE_ID}}
• Kipaumbele: Kawaida

**Kinachofuata:**
1. Kesi yako imetumwa kwa idara ya {{DEPARTMENT}}
2. Utapata SMS za maendeleo
3. Muda wa kutatuliwa: Siku 3-7 za kazi

💡 **Fuatilia kesi yako** wakati wowote kwa kusema "Fuatilia kesi {{CASE_ID}}" au tembelea programu ya Government Connect.

${responses.closings[0]}`,

    luo: `✅ **Kwayo Oseyudi Maber**

${responses.acknowledgments[0]}

📋 **Weche mag Kwayo:**
• Chandruok: {{ISSUE}}
• Kama: {{LOCATION}}
• Ofis: {{DEPARTMENT}}
• Namba mar Kesi: {{CASE_ID}}
• Duong': Pile

**Gima luwo:**
1. Kesi mari oseor ne ofis mar {{DEPARTMENT}}
2. Ibiro yudo SMS mag weche manyien
3. Kinde mar loso: Ndalo 3-7 mag tich

💡 **Luw kesi mari** saa asaya kuom wacho "Luw kesi {{CASE_ID}}" kata idhi e app mar Government Connect.

${responses.closings[0]}`,

    kikuyu: `✅ **Kwĩhoya Nĩ Gwatĩkĩrĩkwo Wega**

${responses.acknowledgments[0]}

📋 **Ũhoro wa Kwĩhoya:**
• Thĩĩna: {{ISSUE}}
• Handũ: {{LOCATION}}
• Ofisi: {{DEPARTMENT}}
• Namba ya Kesi: {{CASE_ID}}
• Ũkĩrĩru: Wa Kawaida

**Kĩrĩa gĩgũkũũka:**
1. Kesi yaku nĩ yatumanĩtwo kũrĩ ofisi ya {{DEPARTMENT}}
2. Ũgũkũhĩrwo SMS cia maũndũ manene
3. Ihinda rĩa gũtheria: Mĩthenya 3-7 ya wĩra

💡 **Rora kesi yaku** hĩndĩ o na hĩndĩ na kwĩra "Rora kesi {{CASE_ID}}" kana ũthiĩ kũrĩ app ya Government Connect.

${responses.closings[0]}`,

    kisii: `✅ **Erikio Riakererwe Bono**

${responses.acknowledgments[0]}

📋 **Amatwaro ama Erikio:**
• Oborogi: {{ISSUE}}
• Ekiagera: {{LOCATION}}
• Ofisi: {{DEPARTMENT}}
• Namba ya Kesi: {{CASE_ID}}

${responses.closings[0]}`,

    kalenjin: `✅ **Peny Kakikwer Bono**

${responses.acknowledgments[0]}

📋 **Ngotutik nebo Peny:**
• Chemisiet: {{ISSUE}}
• Kit: {{LOCATION}}
• Ofisi: {{DEPARTMENT}}
• Namba nebo Kesi: {{CASE_ID}}

${responses.closings[0]}`,

    meru: `✅ **Kwĩhoya Nĩ Gwatĩkĩrĩkwo Wega**

${responses.acknowledgments[0]}

📋 **Ũhoro wa Kwĩhoya:**
• Thĩĩna: {{ISSUE}}
• Handũ: {{LOCATION}}
• Ofisi: {{DEPARTMENT}}
• Namba ya Kesi: {{CASE_ID}}

${responses.closings[0]}`,

    luhya: `✅ **Elirio Liakererwe Bono**

${responses.acknowledgments[0]}

📋 **Amatwaro ama Elirio:**
• Obulayi: {{ISSUE}}
• Ekiagera: {{LOCATION}}
• Ofisi: {{DEPARTMENT}}
• Namba ya Kesi: {{CASE_ID}}

${responses.closings[0]}`,
  };

  let template = templates[language] || templates.en;
  template = template.replace(/\{\{ISSUE\}\}/g, context.issue || "your request");
  template = template.replace(/\{\{LOCATION\}\}/g, context.location || "your area");
  template = template.replace(/\{\{DEPARTMENT\}\}/g, context.department || "the relevant");
  template = template.replace(/\{\{CASE_ID\}\}/g, context.caseNumber || "GC-XXXX-XXXX");
  
  return template;
}

function buildStatusResponse(
  language: Language,
  context: ResponseContext,
  responses: typeof CONVERSATIONAL_RESPONSES.en
): string {
  const templates: Record<Language, string> = {
    en: `📋 **Case Status Update**

${responses.acknowledgments[0]}

🔍 **Case: {{CASE_ID}}**
• Status: {{STATUS}}
• Department: {{DEPARTMENT}}
• Last Updated: Today

**Progress Details:**
{{DETAILS}}

💡 You will receive an SMS when there's a status change.

${responses.closings[0]}`,

    sw: `📋 **Hali ya Kesi**

${responses.acknowledgments[0]}

🔍 **Kesi: {{CASE_ID}}**
• Hali: {{STATUS}}
• Idara: {{DEPARTMENT}}
• Ilisasishwa Mwisho: Leo

**Maelezo ya Maendeleo:**
{{DETAILS}}

💡 Utapata SMS wakati hali ikibadilika.

${responses.closings[0]}`,

    luo: `📋 **Wach mar Kesi**

${responses.acknowledgments[0]}

🔍 **Kesi: {{CASE_ID}}**
• Chal: {{STATUS}}
• Ofis: {{DEPARTMENT}}
• Noloki Chien: Kawuono

**Weche mag Dhi Nyime:**
{{DETAILS}}

💡 Ibiro yudo SMS ka chal olokore.

${responses.closings[0]}`,

    kikuyu: `📋 **Ũhoro wa Kesi**

${responses.acknowledgments[0]}

🔍 **Kesi: {{CASE_ID}}**
• Hali: {{STATUS}}
• Ofisi: {{DEPARTMENT}}
• Yacokerwo: Ũmũthĩ

**Maũndũ ma Gũthiĩ na Mbere:**
{{DETAILS}}

${responses.closings[0]}`,

    kisii: "📋 **Oboroche bwa Kesi**\n\n{{CASE_ID}}: {{STATUS}}\n{{DETAILS}}",
    kalenjin: "📋 **Ngotutik nebo Kesi**\n\n{{CASE_ID}}: {{STATUS}}\n{{DETAILS}}",
    meru: "📋 **Ũhoro wa Kesi**\n\n{{CASE_ID}}: {{STATUS}}\n{{DETAILS}}",
    luhya: "📋 **Obulayi bwa Kesi**\n\n{{CASE_ID}}: {{STATUS}}\n{{DETAILS}}",
  };

  let template = templates[language] || templates.en;
  template = template.replace(/\{\{CASE_ID\}\}/g, context.caseNumber || "N/A");
  template = template.replace(/\{\{STATUS\}\}/g, context.status || "being processed");
  template = template.replace(/\{\{DEPARTMENT\}\}/g, context.department || "Assigned Department");
  template = template.replace(/\{\{DETAILS\}\}/g, context.details || "Your case is being reviewed by our team.");
  
  return template;
}

function buildGeneralResponse(
  language: Language,
  context: ResponseContext,
  responses: typeof CONVERSATIONAL_RESPONSES.en
): string {
  const greeting = responses.greetings[Math.floor(Math.random() * responses.greetings.length)];
  const closing = responses.closings[Math.floor(Math.random() * responses.closings.length)];
  
  if (context.info) {
    return `${greeting}\n\n${context.info}\n\n${closing}`;
  }
  
  const generalInfo: Record<Language, string> = {
    en: `${greeting}

I'm your Government Connect AI assistant. I can help you with:

📍 **County Services:**
• Pay parking fees, market fees, land rates
• Apply for business licenses and permits
• Track bursary and scholarship applications

📢 **Report Issues:**
• Road damage and potholes
• Water supply problems
• Garbage collection issues
• Street light outages
• Security concerns

📊 **Get Information:**
• County reports and performance
• Service fees and requirements
• Office locations and contacts

💬 Just tell me what you need in any language - English, Kiswahili, Dholuo, Gĩkũyũ, or any other Kenyan language!

${closing}`,

    sw: `${greeting}

Mimi ni msaidizi wa AI wa Government Connect. Ninaweza kukusaidia na:

📍 **Huduma za Kaunti:**
• Lipa ada za maegesho, soko, kodi ya ardhi
• Omba leseni na vibali vya biashara
• Fuatilia maombi ya bursary na ufadhili

📢 **Ripoti Matatizo:**
• Uharibifu wa barabara na mashimo
• Matatizo ya usambazaji wa maji
• Matatizo ya ukusanyaji takataka
• Taa za barabarani zilizozimika
• Wasiwasi wa usalama

📊 **Pata Taarifa:**
• Ripoti za kaunti na utendaji
• Ada na mahitaji ya huduma
• Maeneo ya ofisi na mawasiliano

💬 Niambie tu unachohitaji kwa lugha yoyote - Kiingereza, Kiswahili, Dholuo, Gĩkũyũ, au lugha nyingine yoyote ya Kenya!

${closing}`,

    luo: `${greeting}

An e jakonyi mar AI mar Government Connect. Anyalo konyi gi:

📍 **Tich mag Kaunti:**
• Chul gowi mag park, chiro, osuru mar lowo
• Kwa leseni gi oboke mag ohala
• Luw kwayo mag bursary gi scholarship

📢 **Ripot Chandruok:**
• Kethruok mar yore gi buche
• Chandruok mag pi
• Chandruok mag takataka
• Taya mag ndara mosemoko
• Weche mag rit

📊 **Yud Weche:**
• Ripode mag kaunti gi kaka gitiyo
• Gowi gi gik midwaro
• Kama ofise nitie gi yo mar tudruok

💬 Nyisa mana gima idwaro e dhok moro amora - Kingereza, Kiswahili, Dholuo, Gĩkũyũ, kata dhok moro amora mar Kenya!

${closing}`,

    kikuyu: `${greeting}

Nĩ ndĩ mũteithia wa AI wa Government Connect. No ngũteithie na:

📍 **Wĩra wa Kaunti:**
• Riha fees cia parking, nduumo, osuru
• Hoya leseni na rũtha rwa biashara
• Rora kwĩhoya kwa bursary na scholarship

📢 **Riporta Mathĩĩna:**
• Kũhuthuka kwa njĩra na marima
• Mathĩĩna ma maĩ
• Mathĩĩna ma cukura
• Taa cia njĩra iria ciahomire

${closing}`,

    kisii: `${greeting}\n\nAne ne omokonyi oyo AI Government Connect.\n\n${closing}`,
    kalenjin: `${greeting}\n\nAne konetisiet nebo AI Government Connect.\n\n${closing}`,
    meru: `${greeting}\n\nNĩ ndĩ mũteithia wa AI wa Government Connect.\n\n${closing}`,
    luhya: `${greeting}\n\nAne ne omukhonyi oyo AI Government Connect.\n\n${closing}`,
  };
  
  return generalInfo[language] || generalInfo.en;
}

function buildEscalateResponse(
  language: Language,
  context: ResponseContext,
  responses: typeof CONVERSATIONAL_RESPONSES.en
): string {
  const templates: Record<Language, string> = {
    en: `🚨 **URGENT - Case Escalated**

${responses.empathy[0]}

Your {{ISSUE}} has been marked as HIGH PRIORITY and escalated to the {{DEPARTMENT}} emergency response team.

📋 **Case Number:** {{CASE_ID}}
⚡ **Priority:** URGENT
🏢 **Assigned to:** {{DEPARTMENT}} Emergency Team

**What's happening now:**
• Emergency response team has been notified
• A supervisor is reviewing your case
• You will receive a call or SMS within 30 minutes

📞 **Emergency Contacts:**
• County Emergency: 999
• Police: 999 or 112
• Ambulance: 999

Stay safe. Help is on the way.`,

    sw: `🚨 **DHARURA - Kesi Imepandishwa**

${responses.empathy[0]}

{{ISSUE}} yako imewekwa kama KIPAUMBELE CHA JUU na kuelekezwa kwa timu ya dharura ya {{DEPARTMENT}}.

📋 **Nambari ya Kesi:** {{CASE_ID}}
⚡ **Kipaumbele:** DHARURA
🏢 **Imekabidhiwa:** Timu ya Dharura ya {{DEPARTMENT}}

**Kinachoendelea sasa:**
• Timu ya dharura imearifu
• Msimamizi anakagua kesi yako
• Utapata simu au SMS ndani ya dakika 30

📞 **Mawasiliano ya Dharura:**
• Dharura ya Kaunti: 999
• Polisi: 999 au 112
• Ambulensi: 999

Kaa salama. Msaada unakuja.`,

    luo: `🚨 **HEKO - Kesi Oseidhi Malo**

${responses.empathy[0]}

{{ISSUE}} mari oseketi kaka DUONG' MALICH kendo oseor ne timu mag heko mar {{DEPARTMENT}}.

📋 **Namba mar Kesi:** {{CASE_ID}}
⚡ **Duong':** HEKO
🏢 **Osechiw ne:** Timu mar Heko mar {{DEPARTMENT}}

**Gima timore sani:**
• Timu mar heko osenyis
• Jatelo neno kesi mari
• Ibiro yudo simu kata SMS e dakika 30

📞 **Namba mag Heko:**
• Heko mar Kaunti: 999
• Polisi: 999 kata 112
• Ambulance: 999

Bed gi kwe. Kony biro.`,

    kikuyu: `🚨 **DHARURA - Kesi Nĩ Yakĩtwo**

{{ISSUE}} yaku nĩ ĩekĩtwo ŨKĨRĨRU WA IGŨRŨ na nĩ ĩtumanĩtwo kũrĩ timu ya dharura ya {{DEPARTMENT}}.

📋 **Namba ya Kesi:** {{CASE_ID}}
⚡ **Ũkĩrĩru:** DHARURA

Ikara na thayu. Ũteithio ũroka.`,

    kisii: `🚨 **DHARURA**\n\n{{ISSUE}} - {{CASE_ID}}\n\nOboteithio boroka.`,
    kalenjin: `🚨 **DHARURA**\n\n{{ISSUE}} - {{CASE_ID}}\n\nKonyit nebo.`,
    meru: `🚨 **DHARURA**\n\n{{ISSUE}} - {{CASE_ID}}\n\nŨteithio ũroka.`,
    luhya: `🚨 **DHARURA**\n\n{{ISSUE}} - {{CASE_ID}}\n\nObukoni boroka.`,
  };

  let template = templates[language] || templates.en;
  template = template.replace(/\{\{ISSUE\}\}/g, context.issue || "your emergency");
  template = template.replace(/\{\{DEPARTMENT\}\}/g, context.department || "Emergency Response");
  template = template.replace(/\{\{CASE_ID\}\}/g, context.caseNumber || "GC-XXXX-XXXX");
  
  return template;
}

function buildAskInfoResponse(
  language: Language,
  context: ResponseContext,
  responses: typeof CONVERSATIONAL_RESPONSES.en
): string {
  return context.info || responses.transitions[0];
}

export function getServiceInfo(language: Language, serviceType: string, county?: string): string {
  const services = SERVICE_RESPONSES[language] || SERVICE_RESPONSES.en;
  let response = services[serviceType] || services.parking_info;
  
  if (county) {
    response = response.replace(/\{\{county\}\}/g, county);
  } else {
    response = response.replace(/\{\{county\}\}/g, "your county");
  }
  
  return response;
}

export function getFinancialResponse(language: Language, queryType: string, context: ResponseContext): string {
  const responses = CONVERSATIONAL_RESPONSES[language] || CONVERSATIONAL_RESPONSES.en;
  const intro = responses.financialIntro[Math.floor(Math.random() * responses.financialIntro.length)];
  const closing = responses.closings[Math.floor(Math.random() * responses.closings.length)];
  
  const financialDetails: Record<Language, Record<string, string>> = {
    en: {
      parking: `${intro}

**Parking Fees:**
• CBD Zone A: KES 200/hour (Daily max: KES 500)
• Zone B: KES 150/hour (Daily max: KES 400)
• Zone C: KES 100/hour (Daily max: KES 300)

**Payment Methods:**
• M-Pesa Paybill: 123456
• Government Connect App
• Parking Meters

${closing}`,
      general: `${intro}

County government services have various fees depending on the service type. Common fees include:

• Parking: KES 100-200/hour
• Business License: KES 5,000-50,000/year
• Market Stall: KES 50-200/day
• Land Rates: Based on property value
• Building Permits: KES 10,000-100,000

For specific fee inquiries, please tell me which service you need.

${closing}`,
    },
    sw: {
      parking: `${intro}

**Ada za Maegesho:**
• Eneo A la CBD: KES 200/saa (Max ya siku: KES 500)
• Eneo B: KES 150/saa (Max ya siku: KES 400)
• Eneo C: KES 100/saa (Max ya siku: KES 300)

**Njia za Malipo:**
• M-Pesa Paybill: 123456
• Programu ya Government Connect
• Mashine za Maegesho

${closing}`,
      general: `${intro}

Huduma za serikali ya kaunti zina ada mbalimbali kulingana na aina ya huduma.

${closing}`,
    },
    luo: {
      parking: `${intro}

**Gowi mag Park:**
• Kar A mar CBD: KES 200/saa (Max mar ndalo: KES 500)
• Kar B: KES 150/saa (Max mar ndalo: KES 400)
• Kar C: KES 100/saa (Max mar ndalo: KES 300)

**Yore mag Chudo:**
• M-Pesa Paybill: 123456
• App mar Government Connect

${closing}`,
      general: `${intro}

Tich mag sirkal mar kaunti nigi gowi mopogore kaluwore gi kit tich.

${closing}`,
    },
    kikuyu: {
      parking: `${intro}

**Fees cia Parking:**
• Mũhĩrĩga A wa CBD: KES 200/ithaa
• Mũhĩrĩga B: KES 150/ithaa
• Mũhĩrĩga C: KES 100/ithaa

${closing}`,
      general: `${intro}\n\nWĩra wa thirikari wa kaunti ũrĩ na fees nyingĩ.\n\n${closing}`,
    },
    kisii: { parking: `${intro}\n\nAmatwaro ama parking...\n\n${closing}`, general: `${intro}\n\n${closing}` },
    kalenjin: { parking: `${intro}\n\nFees nebo parking...\n\n${closing}`, general: `${intro}\n\n${closing}` },
    meru: { parking: `${intro}\n\nFees jia parking...\n\n${closing}`, general: `${intro}\n\n${closing}` },
    luhya: { parking: `${intro}\n\nAmatwaro ama parking...\n\n${closing}`, general: `${intro}\n\n${closing}` },
  };
  
  const langResponses = financialDetails[language] || financialDetails.en;
  return langResponses[queryType] || langResponses.general;
}
