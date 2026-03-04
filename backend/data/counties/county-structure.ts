export const KENYA_COUNTIES = [
  { code: "001", name: "Mombasa", slug: "mombasa", region: "Coast" },
  { code: "002", name: "Kwale", slug: "kwale", region: "Coast" },
  { code: "003", name: "Kilifi", slug: "kilifi", region: "Coast" },
  { code: "004", name: "Tana River", slug: "tana_river", region: "Coast" },
  { code: "005", name: "Lamu", slug: "lamu", region: "Coast" },
  { code: "006", name: "Taita Taveta", slug: "taita_taveta", region: "Coast" },
  { code: "007", name: "Garissa", slug: "garissa", region: "North Eastern" },
  { code: "008", name: "Wajir", slug: "wajir", region: "North Eastern" },
  { code: "009", name: "Mandera", slug: "mandera", region: "North Eastern" },
  { code: "010", name: "Marsabit", slug: "marsabit", region: "Eastern" },
  { code: "011", name: "Isiolo", slug: "isiolo", region: "Eastern" },
  { code: "012", name: "Meru", slug: "meru", region: "Eastern" },
  { code: "013", name: "Tharaka Nithi", slug: "tharaka_nithi", region: "Eastern" },
  { code: "014", name: "Embu", slug: "embu", region: "Eastern" },
  { code: "015", name: "Kitui", slug: "kitui", region: "Eastern" },
  { code: "016", name: "Machakos", slug: "machakos", region: "Eastern" },
  { code: "017", name: "Makueni", slug: "makueni", region: "Eastern" },
  { code: "018", name: "Nyandarua", slug: "nyandarua", region: "Central" },
  { code: "019", name: "Nyeri", slug: "nyeri", region: "Central" },
  { code: "020", name: "Kirinyaga", slug: "kirinyaga", region: "Central" },
  { code: "021", name: "Murang'a", slug: "muranga", region: "Central" },
  { code: "022", name: "Kiambu", slug: "kiambu", region: "Central" },
  { code: "023", name: "Turkana", slug: "turkana", region: "Rift Valley" },
  { code: "024", name: "West Pokot", slug: "west_pokot", region: "Rift Valley" },
  { code: "025", name: "Samburu", slug: "samburu", region: "Rift Valley" },
  { code: "026", name: "Trans Nzoia", slug: "trans_nzoia", region: "Rift Valley" },
  { code: "027", name: "Uasin Gishu", slug: "uasin_gishu", region: "Rift Valley" },
  { code: "028", name: "Elgeyo Marakwet", slug: "elgeyo_marakwet", region: "Rift Valley" },
  { code: "029", name: "Nandi", slug: "nandi", region: "Rift Valley" },
  { code: "030", name: "Baringo", slug: "baringo", region: "Rift Valley" },
  { code: "031", name: "Laikipia", slug: "laikipia", region: "Rift Valley" },
  { code: "032", name: "Nakuru", slug: "nakuru", region: "Rift Valley" },
  { code: "033", name: "Narok", slug: "narok", region: "Rift Valley" },
  { code: "034", name: "Kajiado", slug: "kajiado", region: "Rift Valley" },
  { code: "035", name: "Kericho", slug: "kericho", region: "Rift Valley" },
  { code: "036", name: "Bomet", slug: "bomet", region: "Rift Valley" },
  { code: "037", name: "Kakamega", slug: "kakamega", region: "Western" },
  { code: "038", name: "Vihiga", slug: "vihiga", region: "Western" },
  { code: "039", name: "Bungoma", slug: "bungoma", region: "Western" },
  { code: "040", name: "Busia", slug: "busia", region: "Western" },
  { code: "041", name: "Siaya", slug: "siaya", region: "Nyanza" },
  { code: "042", name: "Kisumu", slug: "kisumu", region: "Nyanza" },
  { code: "043", name: "Homa Bay", slug: "homa_bay", region: "Nyanza" },
  { code: "044", name: "Migori", slug: "migori", region: "Nyanza" },
  { code: "045", name: "Kisii", slug: "kisii", region: "Nyanza" },
  { code: "046", name: "Nyamira", slug: "nyamira", region: "Nyanza" },
  { code: "047", name: "Nairobi", slug: "nairobi", region: "Nairobi" },
] as const;

export const SECTORS = [
  { key: "education", name: "Education", description: "Schools, ECDE, bursaries, scholarships" },
  { key: "health", name: "Health", description: "Hospitals, clinics, maternal care, ambulance services" },
  { key: "agriculture_and_cooperatives", name: "Agriculture & Cooperatives", description: "Farming, livestock, cooperatives, extension services" },
  { key: "gender_youth_sports_culture_social", name: "Gender, Youth, Sports, Culture & Social Services", description: "Youth programs, sports facilities, cultural events, social welfare" },
  { key: "land_housing_urban_development", name: "Land, Housing & Urban Development", description: "Land administration, housing, urban planning" },
  { key: "trade_investment_manufacturing", name: "Trade, Investment & Manufacturing", description: "Business licenses, markets, industrial development" },
  { key: "transport_infrastructure_energy", name: "Transport, Infrastructure & Energy", description: "Roads, bridges, street lights, energy projects" },
  { key: "water_forestry_natural_resources", name: "Water, Forestry & Natural Resources", description: "Water supply, boreholes, forestry, resource management" },
  { key: "environment_climate_change", name: "Environment & Climate Change", description: "Waste management, environmental protection, climate initiatives" },
  { key: "finance_planning_economic_affairs", name: "Finance, Planning & Economic Affairs", description: "Budgets, revenue, economic planning" },
  { key: "blue_economy", name: "Blue Economy", description: "Fisheries, marine resources, coastal development" },
  { key: "legal_constitutional_affairs", name: "Legal & Constitutional Affairs", description: "Legal services, compliance, governance" },
  { key: "human_resource_public_service", name: "Human Resource & Public Service", description: "Staff management, public service delivery" },
  { key: "tourism", name: "Tourism", description: "Tourism promotion, hospitality, heritage sites" },
] as const;

export const DATA_SUBFOLDERS = [
  { key: "raw_data", name: "Raw Data", description: "Unprocessed source data" },
  { key: "cleaned_data", name: "Cleaned Data", description: "Processed and validated data" },
  { key: "metadata", name: "Metadata", description: "Data dictionaries and schema definitions" },
  { key: "documents", name: "Documents", description: "Reports, policies, and supporting documents" },
  { key: "analytics", name: "Analytics", description: "Analysis outputs, dashboards, and insights" },
] as const;

export type CountyCode = typeof KENYA_COUNTIES[number]["code"];
export type CountySlug = typeof KENYA_COUNTIES[number]["slug"];
export type SectorKey = typeof SECTORS[number]["key"];
export type DataSubfolderKey = typeof DATA_SUBFOLDERS[number]["key"];

export interface CountyDataPath {
  county: CountySlug;
  sector: SectorKey;
  subfolder: DataSubfolderKey;
}

export function getDataPath(path: CountyDataPath): string {
  return `counties/${path.county}/${path.sector}/${path.subfolder}`;
}

export function getAllDataPaths(): string[] {
  const paths: string[] = [];
  for (const county of KENYA_COUNTIES) {
    for (const sector of SECTORS) {
      for (const subfolder of DATA_SUBFOLDERS) {
        paths.push(`counties/${county.slug}/${sector.key}/${subfolder.key}`);
      }
    }
  }
  return paths;
}

export function getCountyByCode(code: string) {
  return KENYA_COUNTIES.find(c => c.code === code);
}

export function getCountyBySlug(slug: string) {
  return KENYA_COUNTIES.find(c => c.slug === slug);
}

export function getSectorByKey(key: string) {
  return SECTORS.find(s => s.key === key);
}

export function getCountiesByRegion(region: string) {
  return KENYA_COUNTIES.filter(c => c.region === region);
}

export const REGIONS = ["Coast", "North Eastern", "Eastern", "Central", "Rift Valley", "Western", "Nyanza", "Nairobi"] as const;
export type Region = typeof REGIONS[number];
