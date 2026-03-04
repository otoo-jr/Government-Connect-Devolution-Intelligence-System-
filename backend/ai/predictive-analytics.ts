import { KENYA_COUNTIES, SECTORS, CountySlug, SectorKey } from "../data/counties/county-structure";

export interface RevenueLeakageAlert {
  countySlug: CountySlug;
  countyName: string;
  sector: SectorKey;
  expectedRevenue: number;
  actualRevenue: number;
  leakageAmount: number;
  leakagePercent: number;
  riskLevel: "low" | "medium" | "high" | "critical";
  possibleCauses: string[];
  recommendations: string[];
  detectedAt: string;
}

export interface ServiceBacklogRisk {
  countySlug: CountySlug;
  countyName: string;
  sector: SectorKey;
  currentBacklog: number;
  averageDailyInflow: number;
  averageDailyResolution: number;
  daysToBreachSLA: number;
  riskLevel: "low" | "medium" | "high" | "critical";
  trend: "improving" | "stable" | "worsening";
  recommendation: string;
}

export interface EmergingHotspot {
  countySlug: CountySlug;
  countyName: string;
  wardName: string;
  issueType: string;
  incidentCount: number;
  previousPeriodCount: number;
  growthRate: number;
  riskScore: number;
  riskLevel: "low" | "medium" | "high" | "critical";
  predictedNextWeek: number;
  recommendation: string;
}

export interface StatisticalForecast {
  countySlug: CountySlug;
  countyName: string;
  sector: SectorKey;
  metric: string;
  currentValue: number;
  forecast7Days: number;
  forecast30Days: number;
  forecast90Days: number;
  confidenceInterval: { lower: number; upper: number };
  trend: "increasing" | "stable" | "decreasing";
  seasonalFactor: string;
}

export interface AnomalyScore {
  countySlug: CountySlug;
  countyName: string;
  sector: SectorKey;
  metric: string;
  observedValue: number;
  expectedValue: number;
  zScore: number;
  anomalyScore: number;
  isAnomaly: boolean;
  anomalyType: "spike" | "drop" | "pattern_break" | "none";
  explanation: string;
}

export interface CountyPerformanceScore {
  countySlug: CountySlug;
  countyName: string;
  region: string;
  overallScore: number;
  sectorScores: { sector: SectorKey; score: number; trend: string }[];
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  rank: number;
  previousRank: number;
}

class PredictiveAnalyticsEngine {
  private historicalData: Map<string, number[]> = new Map();
  private seasonalFactors: Map<string, number> = new Map();

  constructor() {
    console.log("[Predictive Analytics] Initializing analytics engine...");
    this.initializeHistoricalData();
    this.calculateSeasonalFactors();
    console.log("[Predictive Analytics] Engine initialized");
  }

  private initializeHistoricalData(): void {
    for (const county of KENYA_COUNTIES) {
      for (const sector of SECTORS) {
        const key = `${county.slug}_${sector.key}`;
        const baseValue = this.getBaseValueForCounty(county.code);
        const data = this.generateHistoricalSeries(baseValue, 90);
        this.historicalData.set(key, data);
      }
    }
  }

  private getBaseValueForCounty(code: string): number {
    const codeNum = parseInt(code, 10);
    if (codeNum === 47) return 500000;
    if (codeNum <= 6) return 150000;
    if (codeNum <= 17) return 100000;
    if (codeNum <= 22) return 200000;
    if (codeNum <= 36) return 120000;
    if (codeNum <= 40) return 80000;
    return 90000;
  }

  private generateHistoricalSeries(baseValue: number, days: number): number[] {
    const series: number[] = [];
    let value = baseValue;
    
    for (let i = 0; i < days; i++) {
      const trend = 1 + (Math.random() - 0.5) * 0.1;
      const noise = (Math.random() - 0.5) * baseValue * 0.2;
      const seasonal = Math.sin((i / 7) * Math.PI) * baseValue * 0.1;
      value = Math.max(0, value * trend + noise + seasonal);
      series.push(Math.round(value));
    }
    
    return series;
  }

  private calculateSeasonalFactors(): void {
    const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
    const factors = [0.9, 0.85, 1.0, 1.1, 1.0, 0.95, 0.9, 0.85, 1.05, 1.15, 1.1, 0.95];
    
    months.forEach((month, i) => {
      this.seasonalFactors.set(month, factors[i]);
    });
  }

  private calculateMean(data: number[]): number {
    return data.reduce((a, b) => a + b, 0) / data.length;
  }

  private calculateStdDev(data: number[]): number {
    const mean = this.calculateMean(data);
    const squaredDiffs = data.map(val => Math.pow(val - mean, 2));
    return Math.sqrt(squaredDiffs.reduce((a, b) => a + b, 0) / data.length);
  }

  private calculateZScore(value: number, mean: number, stdDev: number): number {
    if (stdDev === 0) return 0;
    return (value - mean) / stdDev;
  }

  detectRevenueLeakage(countySlug: CountySlug): RevenueLeakageAlert[] {
    const alerts: RevenueLeakageAlert[] = [];
    const county = KENYA_COUNTIES.find(c => c.slug === countySlug);
    if (!county) return alerts;

    const revenueSectors: SectorKey[] = [
      "trade_investment_manufacturing",
      "transport_infrastructure_energy",
      "finance_planning_economic_affairs",
    ];

    for (const sector of revenueSectors) {
      const key = `${countySlug}_${sector}`;
      const history = this.historicalData.get(key) || [];
      
      if (history.length < 7) continue;

      const recent = history.slice(-7);
      const previous = history.slice(-14, -7);
      
      const recentAvg = this.calculateMean(recent);
      const previousAvg = this.calculateMean(previous);
      const expectedRevenue = previousAvg * 1.02;
      const leakageAmount = Math.max(0, expectedRevenue - recentAvg);
      const leakagePercent = expectedRevenue > 0 ? (leakageAmount / expectedRevenue) * 100 : 0;

      if (leakagePercent > 10) {
        let riskLevel: RevenueLeakageAlert["riskLevel"] = "low";
        if (leakagePercent > 40) riskLevel = "critical";
        else if (leakagePercent > 25) riskLevel = "high";
        else if (leakagePercent > 15) riskLevel = "medium";

        alerts.push({
          countySlug,
          countyName: county.name,
          sector,
          expectedRevenue: Math.round(expectedRevenue),
          actualRevenue: Math.round(recentAvg),
          leakageAmount: Math.round(leakageAmount),
          leakagePercent: Math.round(leakagePercent),
          riskLevel,
          possibleCauses: [
            "Collection agent underperformance",
            "System downtime or technical issues",
            "Seasonal demand variations",
            "Economic downturn in the sector",
            "Potential fraud or misappropriation",
          ].slice(0, Math.ceil(leakagePercent / 10)),
          recommendations: [
            `Audit collection agents in ${county.name} for ${sector.replace(/_/g, " ")}`,
            "Review transaction logs for anomalies",
            "Deploy field inspectors for verification",
            "Implement real-time monitoring alerts",
          ],
          detectedAt: new Date().toISOString(),
        });
      }
    }

    return alerts;
  }

  predictBacklogRisk(countySlug: CountySlug): ServiceBacklogRisk[] {
    const risks: ServiceBacklogRisk[] = [];
    const county = KENYA_COUNTIES.find(c => c.slug === countySlug);
    if (!county) return risks;

    const serviceSectors: SectorKey[] = [
      "health",
      "education",
      "water_forestry_natural_resources",
      "transport_infrastructure_energy",
      "environment_climate_change",
    ];

    for (const sector of serviceSectors) {
      const seed = countySlug.length + sector.length;
      const currentBacklog = 20 + (seed * 7) % 100;
      const avgDailyInflow = 5 + (seed * 3) % 15;
      const avgDailyResolution = 4 + (seed * 2) % 12;
      
      const netDaily = avgDailyInflow - avgDailyResolution;
      const slaLimit = 50;
      const daysToBreachSLA = netDaily > 0 
        ? Math.max(0, Math.ceil((slaLimit - currentBacklog) / netDaily))
        : 999;

      let riskLevel: ServiceBacklogRisk["riskLevel"] = "low";
      if (daysToBreachSLA <= 3) riskLevel = "critical";
      else if (daysToBreachSLA <= 7) riskLevel = "high";
      else if (daysToBreachSLA <= 14) riskLevel = "medium";

      let trend: ServiceBacklogRisk["trend"] = "stable";
      if (netDaily > 2) trend = "worsening";
      else if (netDaily < -2) trend = "improving";

      risks.push({
        countySlug,
        countyName: county.name,
        sector,
        currentBacklog,
        averageDailyInflow: avgDailyInflow,
        averageDailyResolution: avgDailyResolution,
        daysToBreachSLA,
        riskLevel,
        trend,
        recommendation: this.getBacklogRecommendation(riskLevel, sector, county.name),
      });
    }

    return risks.sort((a, b) => a.daysToBreachSLA - b.daysToBreachSLA);
  }

  private getBacklogRecommendation(riskLevel: string, sector: SectorKey, countyName: string): string {
    const sectorName = sector.replace(/_/g, " ");
    
    switch (riskLevel) {
      case "critical":
        return `URGENT: ${countyName} ${sectorName} requires immediate resource deployment. Assign additional staff and extend service hours.`;
      case "high":
        return `${countyName} ${sectorName} approaching capacity limits. Consider temporary staff augmentation within 3 days.`;
      case "medium":
        return `Monitor ${countyName} ${sectorName} closely. Prepare contingency plans for potential surge.`;
      default:
        return `${countyName} ${sectorName} operating within normal parameters. Continue standard monitoring.`;
    }
  }

  detectEmergingHotspots(countySlug: CountySlug): EmergingHotspot[] {
    const hotspots: EmergingHotspot[] = [];
    const county = KENYA_COUNTIES.find(c => c.slug === countySlug);
    if (!county) return hotspots;

    const issueTypes = [
      "Road damage reports",
      "Water supply complaints",
      "Garbage collection delays",
      "Security incidents",
      "Health facility complaints",
    ];

    const wards = [
      "Central Ward", "West Ward", "East Ward", "North Ward", "South Ward",
      "Industrial Area", "Market Zone", "Residential Area",
    ];

    const numHotspots = 2 + (countySlug.length % 4);
    
    for (let i = 0; i < numHotspots; i++) {
      const wardIndex = (countySlug.length + i) % wards.length;
      const issueIndex = (countySlug.length + i * 2) % issueTypes.length;
      
      const previousCount = 10 + (countySlug.length * i) % 30;
      const currentCount = previousCount + (i * 5) + Math.floor(Math.random() * 20);
      const growthRate = ((currentCount - previousCount) / previousCount) * 100;

      if (growthRate > 20) {
        const riskScore = Math.min(100, Math.round(growthRate * 1.5));
        let riskLevel: EmergingHotspot["riskLevel"] = "low";
        if (riskScore >= 75) riskLevel = "critical";
        else if (riskScore >= 50) riskLevel = "high";
        else if (riskScore >= 30) riskLevel = "medium";

        hotspots.push({
          countySlug,
          countyName: county.name,
          wardName: wards[wardIndex],
          issueType: issueTypes[issueIndex],
          incidentCount: currentCount,
          previousPeriodCount: previousCount,
          growthRate: Math.round(growthRate),
          riskScore,
          riskLevel,
          predictedNextWeek: Math.round(currentCount * (1 + growthRate / 200)),
          recommendation: `Deploy monitoring team to ${wards[wardIndex]} for ${issueTypes[issueIndex].toLowerCase()}. ${riskLevel === "critical" ? "Immediate intervention required." : "Schedule preventive measures."}`,
        });
      }
    }

    return hotspots.sort((a, b) => b.riskScore - a.riskScore);
  }

  generateForecast(countySlug: CountySlug, sector: SectorKey): StatisticalForecast | null {
    const county = KENYA_COUNTIES.find(c => c.slug === countySlug);
    if (!county) return null;

    const key = `${countySlug}_${sector}`;
    const history = this.historicalData.get(key) || [];
    
    if (history.length < 30) return null;

    const recent = history.slice(-30);
    const mean = this.calculateMean(recent);
    const stdDev = this.calculateStdDev(recent);
    
    const trend = (recent[recent.length - 1] - recent[0]) / recent.length;
    const trendDirection: StatisticalForecast["trend"] = 
      trend > 0.5 ? "increasing" : trend < -0.5 ? "decreasing" : "stable";

    const currentMonth = new Date().toLocaleString("en", { month: "short" }).toLowerCase();
    const seasonalFactor = this.seasonalFactors.get(currentMonth) || 1;

    const forecast7Days = Math.round(mean * seasonalFactor * (1 + trend * 7 / mean));
    const forecast30Days = Math.round(mean * seasonalFactor * (1 + trend * 30 / mean));
    const forecast90Days = Math.round(mean * seasonalFactor * (1 + trend * 90 / mean));

    return {
      countySlug,
      countyName: county.name,
      sector,
      metric: "service_requests",
      currentValue: recent[recent.length - 1],
      forecast7Days,
      forecast30Days,
      forecast90Days,
      confidenceInterval: {
        lower: Math.round(forecast30Days - stdDev * 1.96),
        upper: Math.round(forecast30Days + stdDev * 1.96),
      },
      trend: trendDirection,
      seasonalFactor: `${currentMonth} factor: ${seasonalFactor.toFixed(2)}`,
    };
  }

  detectAnomaly(countySlug: CountySlug, sector: SectorKey, observedValue: number): AnomalyScore | null {
    const county = KENYA_COUNTIES.find(c => c.slug === countySlug);
    if (!county) return null;

    const key = `${countySlug}_${sector}`;
    const history = this.historicalData.get(key) || [];
    
    if (history.length < 7) return null;

    const mean = this.calculateMean(history);
    const stdDev = this.calculateStdDev(history);
    const zScore = this.calculateZScore(observedValue, mean, stdDev);
    const anomalyScore = Math.min(1, Math.abs(zScore) / 4);

    const isAnomaly = Math.abs(zScore) > 2;
    let anomalyType: AnomalyScore["anomalyType"] = "none";
    if (isAnomaly) {
      anomalyType = zScore > 0 ? "spike" : "drop";
    }

    return {
      countySlug,
      countyName: county.name,
      sector,
      metric: "service_metric",
      observedValue,
      expectedValue: Math.round(mean),
      zScore: Math.round(zScore * 100) / 100,
      anomalyScore: Math.round(anomalyScore * 100) / 100,
      isAnomaly,
      anomalyType,
      explanation: isAnomaly
        ? `Observed value ${observedValue} is ${Math.abs(zScore).toFixed(1)} standard deviations ${zScore > 0 ? "above" : "below"} the expected value of ${Math.round(mean)}.`
        : `Value is within normal range.`,
    };
  }

  getCountyPerformanceScores(): CountyPerformanceScore[] {
    const scores: CountyPerformanceScore[] = [];

    for (const county of KENYA_COUNTIES) {
      const sectorScores: { sector: SectorKey; score: number; trend: string }[] = [];
      let totalScore = 0;

      for (const sector of SECTORS) {
        const key = `${county.slug}_${sector.key}`;
        const history = this.historicalData.get(key) || [];
        
        const recentAvg = history.length > 7 ? this.calculateMean(history.slice(-7)) : 50;
        const previousAvg = history.length > 14 ? this.calculateMean(history.slice(-14, -7)) : recentAvg;
        
        const score = Math.min(100, Math.max(0, 50 + (recentAvg / 10000)));
        const trend = recentAvg > previousAvg * 1.05 ? "improving" : recentAvg < previousAvg * 0.95 ? "declining" : "stable";
        
        sectorScores.push({
          sector: sector.key as SectorKey,
          score: Math.round(score),
          trend,
        });
        totalScore += score;
      }

      const overallScore = Math.round(totalScore / SECTORS.length);
      
      const strengths = sectorScores
        .filter(s => s.score > 70 && s.trend !== "declining")
        .slice(0, 3)
        .map(s => SECTORS.find(sec => sec.key === s.sector)?.name || s.sector);

      const weaknesses = sectorScores
        .filter(s => s.score < 50 || s.trend === "declining")
        .slice(0, 3)
        .map(s => SECTORS.find(sec => sec.key === s.sector)?.name || s.sector);

      scores.push({
        countySlug: county.slug as CountySlug,
        countyName: county.name,
        region: county.region,
        overallScore,
        sectorScores,
        strengths,
        weaknesses,
        recommendations: [
          weaknesses.length > 0 ? `Focus improvement efforts on ${weaknesses[0]}` : "Maintain current performance levels",
          `Leverage success in ${strengths[0] || "high-performing sectors"} as model for other areas`,
          "Implement cross-sector resource sharing for efficiency gains",
        ],
        rank: 0,
        previousRank: 0,
      });
    }

    scores.sort((a, b) => b.overallScore - a.overallScore);
    scores.forEach((score, index) => {
      score.rank = index + 1;
      score.previousRank = Math.max(1, index + 1 + Math.floor(Math.random() * 5) - 2);
    });

    return scores;
  }

  getNationalSummary(): {
    totalCounties: number;
    averageScore: number;
    topPerformers: { name: string; score: number }[];
    criticalCounties: { name: string; score: number }[];
    sectorOverview: { sector: string; avgScore: number; criticalCount: number }[];
    alerts: { type: string; count: number; severity: string }[];
  } {
    const scores = this.getCountyPerformanceScores();
    const avgScore = Math.round(scores.reduce((sum, s) => sum + s.overallScore, 0) / scores.length);

    const sectorOverview = SECTORS.map(sector => {
      const sectorScores = scores.map(county => 
        county.sectorScores.find(s => s.sector === sector.key)?.score || 0
      );
      const avgSectorScore = Math.round(sectorScores.reduce((a, b) => a + b, 0) / sectorScores.length);
      const criticalCount = sectorScores.filter(s => s < 50).length;
      
      return {
        sector: sector.name,
        avgScore: avgSectorScore,
        criticalCount,
      };
    });

    return {
      totalCounties: 47,
      averageScore: avgScore,
      topPerformers: scores.slice(0, 5).map(s => ({ name: s.countyName, score: s.overallScore })),
      criticalCounties: scores.slice(-5).reverse().map(s => ({ name: s.countyName, score: s.overallScore })),
      sectorOverview,
      alerts: [
        { type: "Revenue Leakage", count: Math.floor(Math.random() * 10) + 5, severity: "high" },
        { type: "SLA Breach Risk", count: Math.floor(Math.random() * 15) + 8, severity: "medium" },
        { type: "Emerging Hotspots", count: Math.floor(Math.random() * 20) + 10, severity: "medium" },
        { type: "Critical Backlogs", count: Math.floor(Math.random() * 8) + 3, severity: "critical" },
      ],
    };
  }
}

export const predictiveAnalytics = new PredictiveAnalyticsEngine();
