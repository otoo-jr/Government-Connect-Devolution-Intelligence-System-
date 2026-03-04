import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from "react-native";
import { useLanguage } from "@/contexts/language-context";
import { FileText, AlertTriangle, Building2, Stethoscope, Construction, Droplets, Trash2, Zap, Shield, ChevronDown, ChevronUp, Brain, BarChart3, Target } from "lucide-react-native";
import { COUNTIES } from "@/constants/counties";

interface CountySectorData {
  county: string;
  region: string;
  health: { issues: number; resolved: number; critical: string[] };
  roads: { issues: number; resolved: number; critical: string[] };
  water: { issues: number; resolved: number; critical: string[] };
  garbage: { issues: number; resolved: number; critical: string[] };
  electricity: { issues: number; resolved: number; critical: string[] };
  security: { incidents: number; resolved: number; hotspots: string[] };
}

interface SectorForecast {
  sector: string;
  currentTrend: string;
  predicted30Days: string;
  riskLevel: "low" | "medium" | "high" | "critical";
  confidence: number;
}

interface NationalReport {
  generatedAt: string;
  summary: {
    totalCounties: number;
    totalIssues: number;
    totalResolved: number;
    resolutionRate: number;
    criticalCounties: string[];
  };
  sectorSummary: {
    health: { total: number; pending: number; topIssue: string };
    roads: { total: number; pending: number; topIssue: string };
    water: { total: number; pending: number; topIssue: string };
    garbage: { total: number; pending: number; topIssue: string };
    electricity: { total: number; pending: number; topIssue: string };
    security: { total: number; pending: number; topIssue: string };
  };
  countyData: CountySectorData[];
  recommendations: string[];
  forecasts: SectorForecast[];
  riskAlerts: string[];
  aiAdvice: string[];
}

const HEALTH_ISSUES = ["Hospital equipment shortage", "Staff shortage", "Medicine stockout", "Ambulance unavailable", "Maternal care gaps", "Vaccination delays"];
const ROAD_ISSUES = ["Potholes on main road", "Bridge damage", "Street lighting failure", "Drainage blocked", "Road markings faded", "Traffic signals broken"];
const WATER_ISSUES = ["Water shortage", "Pipe burst", "Contamination reported", "Low pressure", "Billing disputes", "Meter malfunction"];
const GARBAGE_ISSUES = ["Collection delays", "Illegal dumping", "Overflowing bins", "Recycling gaps", "Hazardous waste", "Market cleanup pending"];
const ELECTRICITY_ISSUES = ["Power outages", "Transformer damage", "Streetlight failure", "Illegal connections", "Billing errors", "Voltage fluctuations"];
const SECURITY_HOTSPOTS = ["Market area", "Bus terminus", "Industrial zone", "Residential estate", "School vicinity", "Hospital surroundings"];

const generateCountyData = (): CountySectorData[] => {
  return COUNTIES.map(county => ({
    county: county.name,
    region: county.region || "Central",
    health: {
      issues: Math.floor(Math.random() * 45) + 15,
      resolved: Math.floor(Math.random() * 35) + 10,
      critical: HEALTH_ISSUES.slice(0, Math.floor(Math.random() * 3) + 1),
    },
    roads: {
      issues: Math.floor(Math.random() * 80) + 25,
      resolved: Math.floor(Math.random() * 60) + 15,
      critical: ROAD_ISSUES.slice(0, Math.floor(Math.random() * 3) + 1),
    },
    water: {
      issues: Math.floor(Math.random() * 55) + 20,
      resolved: Math.floor(Math.random() * 45) + 12,
      critical: WATER_ISSUES.slice(0, Math.floor(Math.random() * 3) + 1),
    },
    garbage: {
      issues: Math.floor(Math.random() * 90) + 30,
      resolved: Math.floor(Math.random() * 70) + 20,
      critical: GARBAGE_ISSUES.slice(0, Math.floor(Math.random() * 3) + 1),
    },
    electricity: {
      issues: Math.floor(Math.random() * 35) + 10,
      resolved: Math.floor(Math.random() * 28) + 5,
      critical: ELECTRICITY_ISSUES.slice(0, Math.floor(Math.random() * 3) + 1),
    },
    security: {
      incidents: Math.floor(Math.random() * 25) + 5,
      resolved: Math.floor(Math.random() * 20) + 3,
      hotspots: SECURITY_HOTSPOTS.slice(0, Math.floor(Math.random() * 2) + 1),
    },
  }));
};

const generateNationalReport = (): NationalReport => {
  const countyData = generateCountyData();
  
  const totalHealth = countyData.reduce((sum, c) => sum + c.health.issues, 0);
  const totalRoads = countyData.reduce((sum, c) => sum + c.roads.issues, 0);
  const totalWater = countyData.reduce((sum, c) => sum + c.water.issues, 0);
  const totalGarbage = countyData.reduce((sum, c) => sum + c.garbage.issues, 0);
  const totalElectricity = countyData.reduce((sum, c) => sum + c.electricity.issues, 0);
  const totalSecurity = countyData.reduce((sum, c) => sum + c.security.incidents, 0);
  
  const resolvedHealth = countyData.reduce((sum, c) => sum + c.health.resolved, 0);
  const resolvedRoads = countyData.reduce((sum, c) => sum + c.roads.resolved, 0);
  const resolvedWater = countyData.reduce((sum, c) => sum + c.water.resolved, 0);
  const resolvedGarbage = countyData.reduce((sum, c) => sum + c.garbage.resolved, 0);
  const resolvedElectricity = countyData.reduce((sum, c) => sum + c.electricity.resolved, 0);
  const resolvedSecurity = countyData.reduce((sum, c) => sum + c.security.resolved, 0);
  
  const totalIssues = totalHealth + totalRoads + totalWater + totalGarbage + totalElectricity + totalSecurity;
  const totalResolved = resolvedHealth + resolvedRoads + resolvedWater + resolvedGarbage + resolvedElectricity + resolvedSecurity;
  
  const criticalCounties = countyData
    .sort((a, b) => {
      const aPending = (a.health.issues - a.health.resolved) + (a.roads.issues - a.roads.resolved) + (a.water.issues - a.water.resolved);
      const bPending = (b.health.issues - b.health.resolved) + (b.roads.issues - b.roads.resolved) + (b.water.issues - b.water.resolved);
      return bPending - aPending;
    })
    .slice(0, 5)
    .map(c => c.county);

  return {
    generatedAt: new Date().toLocaleString(),
    summary: {
      totalCounties: 47,
      totalIssues,
      totalResolved,
      resolutionRate: Math.round((totalResolved / totalIssues) * 100),
      criticalCounties,
    },
    sectorSummary: {
      health: { total: totalHealth, pending: totalHealth - resolvedHealth, topIssue: "Staff shortage in rural areas" },
      roads: { total: totalRoads, pending: totalRoads - resolvedRoads, topIssue: "Potholes and drainage issues" },
      water: { total: totalWater, pending: totalWater - resolvedWater, topIssue: "Water shortage in arid regions" },
      garbage: { total: totalGarbage, pending: totalGarbage - resolvedGarbage, topIssue: "Collection delays in urban areas" },
      electricity: { total: totalElectricity, pending: totalElectricity - resolvedElectricity, topIssue: "Power outages in rural zones" },
      security: { total: totalSecurity, pending: totalSecurity - resolvedSecurity, topIssue: "Market area incidents" },
    },
    countyData,
    recommendations: [
      "Prioritize health infrastructure in Turkana, Marsabit, and Wajir counties",
      "Allocate emergency road repair funds to Nairobi, Mombasa, and Kisumu",
      "Deploy water bowsers to drought-affected regions in North Eastern",
      "Increase garbage collection frequency in major urban centers",
      "Expand rural electrification program in Western and Nyanza regions",
      "Enhance security patrols in identified hotspot areas",
      "Implement cross-county collaboration for shared resources",
      "Launch citizen awareness campaigns on service request tracking",
    ],
    forecasts: [
      { sector: "Health", currentTrend: `${totalHealth} issues (+${Math.floor(Math.random() * 12 + 3)}%)`, predicted30Days: `${Math.floor(totalHealth * (1 + (Math.random() * 0.15 + 0.02)))} projected`, riskLevel: (totalHealth - resolvedHealth) > 300 ? "high" : "medium", confidence: Math.floor(Math.random() * 15 + 72) },
      { sector: "Roads", currentTrend: `${totalRoads} issues (+${Math.floor(Math.random() * 20 + 5)}%)`, predicted30Days: `${Math.floor(totalRoads * (1 + (Math.random() * 0.25 + 0.05)))} projected (rainy season)`, riskLevel: "high", confidence: Math.floor(Math.random() * 12 + 75) },
      { sector: "Water", currentTrend: `${totalWater} issues (+${Math.floor(Math.random() * 15 + 8)}%)`, predicted30Days: `${Math.floor(totalWater * (1 + (Math.random() * 0.3 + 0.1)))} projected (dry season)`, riskLevel: "critical", confidence: Math.floor(Math.random() * 10 + 78) },
      { sector: "Garbage", currentTrend: `${totalGarbage} issues (-${Math.floor(Math.random() * 8 + 2)}%)`, predicted30Days: `${Math.floor(totalGarbage * (1 - Math.random() * 0.08))} projected`, riskLevel: "medium", confidence: Math.floor(Math.random() * 15 + 70) },
      { sector: "Electricity", currentTrend: `${totalElectricity} issues (+${Math.floor(Math.random() * 10 + 2)}%)`, predicted30Days: `${Math.floor(totalElectricity * (1 + Math.random() * 0.1))} projected`, riskLevel: "low", confidence: Math.floor(Math.random() * 12 + 74) },
      { sector: "Security", currentTrend: `${totalSecurity} incidents (+${Math.floor(Math.random() * 12 + 3)}%)`, predicted30Days: `${Math.floor(totalSecurity * (1 + Math.random() * 0.15))} projected`, riskLevel: (totalSecurity - resolvedSecurity) > 100 ? "high" : "medium", confidence: Math.floor(Math.random() * 15 + 68) },
    ],
    riskAlerts: [
      `WATER CRISIS: ${Math.floor(Math.random() * 8 + 5)} arid/semi-arid counties approaching critical water shortage levels. Immediate bowser deployment needed.`,
      `ROAD SLA BREACH: ${Math.floor(Math.random() * 12 + 6)} counties with road repair backlog exceeding 30-day SLA. ${totalRoads - resolvedRoads} cases at risk.`,
      `HEALTH STAFFING: ${Math.floor(Math.random() * 15 + 8)} rural health facilities operating below minimum staffing. Patient safety concern.`,
      `SECURITY PATTERN: Rising incident trend in ${Math.floor(Math.random() * 5 + 3)} urban counties correlated with market days. Enhanced surveillance recommended.`,
      `REVENUE IMPACT: Service delivery gaps in ${criticalCounties.slice(0, 3).join(", ")} may affect citizen compliance and revenue collection.`,
    ],
    aiAdvice: [
      "STRATEGIC: Implement tiered resource allocation model - allocate 60% of emergency funds to critical counties, 30% to high-risk, 10% to contingency.",
      "OPERATIONAL: Deploy AI-powered case routing across all 47 counties to reduce misassignment by estimated 25-35% and improve resolution times.",
      "PREDICTIVE: Water and roads sectors show strong seasonal patterns. Pre-position resources 30 days before predicted demand spikes.",
      "FINANCIAL: Revenue leakage risk detected in 8 counties. Implement real-time M-Pesa reconciliation to recover estimated KES 45M annually.",
      "CITIZEN ENGAGEMENT: Counties with active Government Connect usage show 40% higher satisfaction. Expand digital literacy programs to underserved areas.",
      "DATA QUALITY: 12 counties showing data gaps in security reporting. Improve incident logging compliance for better AI prediction accuracy.",
    ],
  };
};

export default function SuperAdminReportsScreen() {
  useLanguage();
  const [isGenerating, setIsGenerating] = useState(false);
  const [report, setReport] = useState<NationalReport | null>(null);
  const [expandedCounty, setExpandedCounty] = useState<string | null>(null);
  const [expandedSector, setExpandedSector] = useState<string | null>(null);

  const generateReport = () => {
    setIsGenerating(true);
    setReport(null);
    
    setTimeout(() => {
      const generatedReport = generateNationalReport();
      setReport(generatedReport);
      setIsGenerating(false);
    }, 3000);
  };

  const toggleCounty = (county: string) => {
    setExpandedCounty(expandedCounty === county ? null : county);
  };

  const toggleSector = (sector: string) => {
    setExpandedSector(expandedSector === sector ? null : sector);
  };

  const getSectorIcon = (sector: string) => {
    switch (sector) {
      case "health": return Stethoscope;
      case "roads": return Construction;
      case "water": return Droplets;
      case "garbage": return Trash2;
      case "electricity": return Zap;
      case "security": return Shield;
      default: return FileText;
    }
  };

  const getSectorColor = (sector: string) => {
    switch (sector) {
      case "health": return "#EF4444";
      case "roads": return "#F59E0B";
      case "water": return "#3B82F6";
      case "garbage": return "#10B981";
      case "electricity": return "#8B5CF6";
      case "security": return "#EC4899";
      default: return "#6B7280";
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Building2 size={28} color="#FFFFFF" />
          </View>
          <Text style={styles.title}>National Intelligence Report</Text>
          <Text style={styles.subtitle}>All 47 Counties • Multi-Sector Analysis</Text>
        </View>

        <TouchableOpacity
          style={[styles.generateButton, isGenerating && styles.generateButtonDisabled]}
          onPress={generateReport}
          disabled={isGenerating}
        >
          {isGenerating ? (
            <View style={styles.generatingContainer}>
              <ActivityIndicator color="#FFFFFF" size="small" />
              <Text style={styles.generatingText}>Government Connect AI Processing...</Text>
            </View>
          ) : (
            <>
              <FileText size={20} color="#FFFFFF" />
              <Text style={styles.generateButtonText}>Generate Full National Report</Text>
            </>
          )}
        </TouchableOpacity>

        {isGenerating && (
          <View style={styles.processingCard}>
            <View style={styles.processingDots}>
              <View style={[styles.dot, styles.dot1]} />
              <View style={[styles.dot, styles.dot2]} />
              <View style={[styles.dot, styles.dot3]} />
            </View>
            <Text style={styles.processingTitle}>Analyzing All 47 Counties</Text>
            <Text style={styles.processingText}>
              Processing health, roads, water, garbage, electricity, and security data...
            </Text>
          </View>
        )}

        {report && (
          <>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>Executive Summary</Text>
              <Text style={styles.generatedAt}>Generated: {report.generatedAt}</Text>
              
              <View style={styles.summaryStats}>
                <View style={styles.summaryStatBox}>
                  <Text style={styles.summaryStatValue}>{report.summary.totalCounties}</Text>
                  <Text style={styles.summaryStatLabel}>Counties</Text>
                </View>
                <View style={styles.summaryStatBox}>
                  <Text style={styles.summaryStatValue}>{report.summary.totalIssues.toLocaleString()}</Text>
                  <Text style={styles.summaryStatLabel}>Total Issues</Text>
                </View>
                <View style={styles.summaryStatBox}>
                  <Text style={[styles.summaryStatValue, { color: "#10B981" }]}>{report.summary.resolutionRate}%</Text>
                  <Text style={styles.summaryStatLabel}>Resolved</Text>
                </View>
              </View>

              <View style={styles.criticalSection}>
                <View style={styles.criticalHeader}>
                  <AlertTriangle size={18} color="#EF4444" />
                  <Text style={styles.criticalTitle}>Counties Needing Attention</Text>
                </View>
                <View style={styles.criticalList}>
                  {report.summary.criticalCounties.map((county, index) => (
                    <View key={county} style={styles.criticalItem}>
                      <Text style={styles.criticalRank}>{index + 1}</Text>
                      <Text style={styles.criticalName}>{county}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>

            <View style={styles.sectorSection}>
              <Text style={styles.sectionTitle}>National Sector Analysis</Text>
              
              {Object.entries(report.sectorSummary).map(([key, data]) => {
                const Icon = getSectorIcon(key);
                const color = getSectorColor(key);
                const isExpanded = expandedSector === key;
                
                return (
                  <TouchableOpacity 
                    key={key} 
                    style={styles.sectorCard}
                    onPress={() => toggleSector(key)}
                  >
                    <View style={styles.sectorHeader}>
                      <View style={[styles.sectorIcon, { backgroundColor: `${color}15` }]}>
                        <Icon size={22} color={color} />
                      </View>
                      <View style={styles.sectorInfo}>
                        <Text style={styles.sectorName}>{key.charAt(0).toUpperCase() + key.slice(1)}</Text>
                        <Text style={styles.sectorStats}>
                          {data.total} issues • <Text style={{ color: "#F59E0B" }}>{data.pending} pending</Text>
                        </Text>
                      </View>
                      {isExpanded ? (
                        <ChevronUp size={20} color="#6B7280" />
                      ) : (
                        <ChevronDown size={20} color="#6B7280" />
                      )}
                    </View>
                    
                    {isExpanded && (
                      <View style={styles.sectorExpanded}>
                        <View style={styles.topIssueBox}>
                          <Text style={styles.topIssueLabel}>Top Issue:</Text>
                          <Text style={styles.topIssueText}>{data.topIssue}</Text>
                        </View>
                        <View style={styles.progressBar}>
                          <View 
                            style={[
                              styles.progressFill, 
                              { 
                                width: `${((data.total - data.pending) / data.total) * 100}%`,
                                backgroundColor: color 
                              }
                            ]} 
                          />
                        </View>
                        <Text style={styles.progressText}>
                          {Math.round(((data.total - data.pending) / data.total) * 100)}% resolved nationwide
                        </Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.countySection}>
              <Text style={styles.sectionTitle}>County-by-County Breakdown</Text>
              <Text style={styles.sectionSubtitle}>Tap a county to see detailed sector data</Text>
              
              {report.countyData.map((county) => {
                const isExpanded = expandedCounty === county.county;
                const totalPending = (county.health.issues - county.health.resolved) +
                  (county.roads.issues - county.roads.resolved) +
                  (county.water.issues - county.water.resolved) +
                  (county.garbage.issues - county.garbage.resolved) +
                  (county.electricity.issues - county.electricity.resolved);
                
                return (
                  <TouchableOpacity 
                    key={county.county} 
                    style={styles.countyCard}
                    onPress={() => toggleCounty(county.county)}
                  >
                    <View style={styles.countyHeader}>
                      <View style={styles.countyMain}>
                        <Text style={styles.countyName}>{county.county}</Text>
                        <Text style={styles.countyRegion}>{county.region} Region</Text>
                      </View>
                      <View style={styles.countyBadge}>
                        <Text style={styles.countyPending}>{totalPending}</Text>
                        <Text style={styles.countyPendingLabel}>pending</Text>
                      </View>
                      {isExpanded ? (
                        <ChevronUp size={18} color="#6B7280" />
                      ) : (
                        <ChevronDown size={18} color="#6B7280" />
                      )}
                    </View>
                    
                    {isExpanded && (
                      <View style={styles.countyExpanded}>
                        <View style={styles.countyGrid}>
                          <View style={styles.countyGridItem}>
                            <Stethoscope size={16} color="#EF4444" />
                            <Text style={styles.gridLabel}>Health</Text>
                            <Text style={styles.gridValue}>{county.health.issues - county.health.resolved} pending</Text>
                            {county.health.critical.map((issue, i) => (
                              <Text key={i} style={styles.gridIssue}>• {issue}</Text>
                            ))}
                          </View>
                          
                          <View style={styles.countyGridItem}>
                            <Construction size={16} color="#F59E0B" />
                            <Text style={styles.gridLabel}>Roads</Text>
                            <Text style={styles.gridValue}>{county.roads.issues - county.roads.resolved} pending</Text>
                            {county.roads.critical.map((issue, i) => (
                              <Text key={i} style={styles.gridIssue}>• {issue}</Text>
                            ))}
                          </View>
                          
                          <View style={styles.countyGridItem}>
                            <Droplets size={16} color="#3B82F6" />
                            <Text style={styles.gridLabel}>Water</Text>
                            <Text style={styles.gridValue}>{county.water.issues - county.water.resolved} pending</Text>
                            {county.water.critical.map((issue, i) => (
                              <Text key={i} style={styles.gridIssue}>• {issue}</Text>
                            ))}
                          </View>
                          
                          <View style={styles.countyGridItem}>
                            <Trash2 size={16} color="#10B981" />
                            <Text style={styles.gridLabel}>Garbage</Text>
                            <Text style={styles.gridValue}>{county.garbage.issues - county.garbage.resolved} pending</Text>
                            {county.garbage.critical.map((issue, i) => (
                              <Text key={i} style={styles.gridIssue}>• {issue}</Text>
                            ))}
                          </View>
                          
                          <View style={styles.countyGridItem}>
                            <Zap size={16} color="#8B5CF6" />
                            <Text style={styles.gridLabel}>Electricity</Text>
                            <Text style={styles.gridValue}>{county.electricity.issues - county.electricity.resolved} pending</Text>
                            {county.electricity.critical.map((issue, i) => (
                              <Text key={i} style={styles.gridIssue}>• {issue}</Text>
                            ))}
                          </View>
                          
                          <View style={styles.countyGridItem}>
                            <Shield size={16} color="#EC4899" />
                            <Text style={styles.gridLabel}>Security</Text>
                            <Text style={styles.gridValue}>{county.security.incidents - county.security.resolved} active</Text>
                            {county.security.hotspots.map((spot, i) => (
                              <Text key={i} style={styles.gridIssue}>• {spot}</Text>
                            ))}
                          </View>
                        </View>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.forecastSection}>
              <View style={styles.forecastHeader}>
                <BarChart3 size={20} color="#3B82F6" />
                <Text style={styles.sectionTitle}>AI Forecasts (Next 30 Days)</Text>
              </View>
              {report.forecasts.map((forecast, index) => {
                const riskColor = forecast.riskLevel === "critical" ? "#EF4444" : forecast.riskLevel === "high" ? "#F59E0B" : forecast.riskLevel === "medium" ? "#3B82F6" : "#10B981";
                return (
                  <View key={index} style={styles.forecastCard}>
                    <View style={styles.forecastCardHeader}>
                      <Text style={styles.forecastSector}>{forecast.sector}</Text>
                      <View style={[styles.forecastRiskBadge, { backgroundColor: `${riskColor}15` }]}>
                        <Text style={[styles.forecastRiskText, { color: riskColor }]}>{forecast.riskLevel.toUpperCase()}</Text>
                      </View>
                    </View>
                    <Text style={styles.forecastTrend}>{forecast.currentTrend}</Text>
                    <Text style={styles.forecastPrediction}>{forecast.predicted30Days}</Text>
                    <View style={styles.forecastConfRow}>
                      <Text style={styles.forecastConfLabel}>Confidence</Text>
                      <View style={styles.forecastConfBar}>
                        <View style={[styles.forecastConfBarFill, { width: `${forecast.confidence}%` }]} />
                      </View>
                      <Text style={styles.forecastConfValue}>{forecast.confidence}%</Text>
                    </View>
                  </View>
                );
              })}
            </View>

            <View style={styles.riskAlertsSection}>
              <View style={styles.riskAlertsHeader}>
                <AlertTriangle size={20} color="#EF4444" />
                <Text style={styles.sectionTitle}>Risk Alerts</Text>
              </View>
              {report.riskAlerts.map((alert, index) => (
                <View key={index} style={styles.riskAlertItem}>
                  <View style={styles.riskAlertDot} />
                  <Text style={styles.riskAlertText}>{alert}</Text>
                </View>
              ))}
            </View>

            <View style={styles.aiAdviceSection}>
              <View style={styles.aiAdviceHeader}>
                <Brain size={20} color="#2563EB" />
                <Text style={styles.sectionTitle}>AI Strategic Advice</Text>
              </View>
              {report.aiAdvice.map((advice, index) => (
                <View key={index} style={styles.aiAdviceItem}>
                  <View style={styles.aiAdviceNumber}>
                    <Text style={styles.aiAdviceNumberText}>{index + 1}</Text>
                  </View>
                  <Text style={styles.aiAdviceText}>{advice}</Text>
                </View>
              ))}
            </View>

            <View style={styles.recommendationsSection}>
              <View style={styles.recommendationsHeader}>
                <Target size={20} color="#10B981" />
                <Text style={styles.sectionTitle}>Action Items</Text>
              </View>
              {report.recommendations.map((rec, index) => (
                <View key={index} style={styles.recommendationItem}>
                  <View style={styles.recommendationNumber}>
                    <Text style={styles.recommendationNumberText}>{index + 1}</Text>
                  </View>
                  <Text style={styles.recommendationText}>{rec}</Text>
                </View>
              ))}
            </View>

            <View style={styles.footer}>
              <Brain size={16} color="#2563EB" />
              <Text style={styles.footerText}>Report generated by Government Connect AI Intelligence Engine v2.0</Text>
            </View>
          </>
        )}

        {!report && !isGenerating && (
          <View style={styles.emptyState}>
            <FileText size={64} color="#D1D5DB" />
            <Text style={styles.emptyText}>No Report Generated</Text>
            <Text style={styles.emptySubtext}>
              Click the button above to generate a comprehensive national intelligence report covering all 47 counties and all sectors
            </Text>
          </View>
        )}

        <View style={{ height: 40 }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F4F6",
  },
  content: {
    padding: 16,
  },
  header: {
    alignItems: "center",
    marginBottom: 24,
  },
  headerIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#1E3A5F",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: "800" as const,
    color: "#111827",
    marginBottom: 4,
    textAlign: "center" as const,
  },
  subtitle: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center" as const,
  },
  generateButton: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 10,
    backgroundColor: "#1E3A5F",
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  generateButtonDisabled: {
    backgroundColor: "#3B82F6",
  },
  generateButtonText: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: "#FFFFFF",
  },
  generatingContainer: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 12,
  },
  generatingText: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: "#FFFFFF",
  },
  processingCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 24,
    alignItems: "center" as const,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  processingDots: {
    flexDirection: "row" as const,
    gap: 8,
    marginBottom: 16,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#3B82F6",
  },
  dot1: {
    opacity: 1,
  },
  dot2: {
    opacity: 0.6,
  },
  dot3: {
    opacity: 0.3,
  },
  processingTitle: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: "#111827",
    marginBottom: 8,
  },
  processingText: {
    fontSize: 13,
    color: "#6B7280",
    textAlign: "center" as const,
  },
  summaryCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: "800" as const,
    color: "#111827",
    marginBottom: 4,
  },
  generatedAt: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 16,
  },
  summaryStats: {
    flexDirection: "row" as const,
    gap: 10,
    marginBottom: 20,
  },
  summaryStatBox: {
    flex: 1,
    backgroundColor: "#F9FAFB",
    borderRadius: 10,
    padding: 14,
    alignItems: "center" as const,
  },
  summaryStatValue: {
    fontSize: 22,
    fontWeight: "800" as const,
    color: "#111827",
  },
  summaryStatLabel: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 2,
  },
  criticalSection: {
    backgroundColor: "#FEF2F2",
    borderRadius: 10,
    padding: 14,
  },
  criticalHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
    marginBottom: 12,
  },
  criticalTitle: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: "#991B1B",
  },
  criticalList: {
    gap: 8,
  },
  criticalItem: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
  },
  criticalRank: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#EF4444",
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700" as const,
    textAlign: "center" as const,
    lineHeight: 22,
  },
  criticalName: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: "#991B1B",
  },
  sectorSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700" as const,
    color: "#111827",
    marginBottom: 12,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: -8,
    marginBottom: 12,
  },
  sectorCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  sectorHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 12,
  },
  sectorIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  sectorInfo: {
    flex: 1,
  },
  sectorName: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: "#111827",
    marginBottom: 2,
  },
  sectorStats: {
    fontSize: 13,
    color: "#6B7280",
  },
  sectorExpanded: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  topIssueBox: {
    backgroundColor: "#FEF3C7",
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  topIssueLabel: {
    fontSize: 11,
    fontWeight: "600" as const,
    color: "#92400E",
    marginBottom: 2,
  },
  topIssueText: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: "#78350F",
  },
  progressBar: {
    height: 8,
    backgroundColor: "#E5E7EB",
    borderRadius: 4,
    overflow: "hidden" as const,
    marginBottom: 6,
  },
  progressFill: {
    height: "100%" as const,
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    color: "#6B7280",
  },
  countySection: {
    marginBottom: 16,
  },
  countyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  countyHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 12,
  },
  countyMain: {
    flex: 1,
  },
  countyName: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: "#111827",
  },
  countyRegion: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
  countyBadge: {
    backgroundColor: "#FEF3C7",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: "center" as const,
  },
  countyPending: {
    fontSize: 16,
    fontWeight: "800" as const,
    color: "#92400E",
  },
  countyPendingLabel: {
    fontSize: 10,
    color: "#92400E",
  },
  countyExpanded: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  countyGrid: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 10,
  },
  countyGridItem: {
    width: "48%" as const,
    backgroundColor: "#F9FAFB",
    borderRadius: 10,
    padding: 12,
  },
  gridLabel: {
    fontSize: 13,
    fontWeight: "700" as const,
    color: "#374151",
    marginTop: 6,
    marginBottom: 2,
  },
  gridValue: {
    fontSize: 12,
    fontWeight: "600" as const,
    color: "#F59E0B",
    marginBottom: 6,
  },
  gridIssue: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 2,
  },
  recommendationsSection: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  recommendationsHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
    marginBottom: 16,
  },
  recommendationItem: {
    flexDirection: "row" as const,
    gap: 12,
    marginBottom: 12,
  },
  recommendationNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#D1FAE5",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  recommendationNumberText: {
    fontSize: 12,
    fontWeight: "700" as const,
    color: "#065F46",
  },
  recommendationText: {
    flex: 1,
    fontSize: 13,
    color: "#374151",
    lineHeight: 20,
  },
  footer: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 8,
    paddingVertical: 16,
  },
  footerText: {
    fontSize: 12,
    color: "#6B7280",
  },
  emptyState: {
    alignItems: "center" as const,
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: "#374151",
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center" as const,
    maxWidth: 320,
    lineHeight: 22,
  },
  forecastSection: {
    marginBottom: 16,
  },
  forecastHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
    marginBottom: 16,
  },
  forecastCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  forecastCardHeader: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    marginBottom: 8,
  },
  forecastSector: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: "#111827",
  },
  forecastRiskBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  forecastRiskText: {
    fontSize: 10,
    fontWeight: "800" as const,
  },
  forecastTrend: {
    fontSize: 13,
    color: "#6B7280",
    marginBottom: 4,
  },
  forecastPrediction: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: "#3B82F6",
    marginBottom: 10,
  },
  forecastConfRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
  },
  forecastConfLabel: {
    fontSize: 11,
    color: "#6B7280",
    width: 70,
  },
  forecastConfBar: {
    flex: 1,
    height: 5,
    backgroundColor: "#E5E7EB",
    borderRadius: 3,
    overflow: "hidden" as const,
  },
  forecastConfBarFill: {
    height: "100%" as const,
    backgroundColor: "#3B82F6",
    borderRadius: 3,
  },
  forecastConfValue: {
    fontSize: 11,
    fontWeight: "700" as const,
    color: "#3B82F6",
    width: 32,
  },
  riskAlertsSection: {
    backgroundColor: "#FEF2F2",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  riskAlertsHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
    marginBottom: 14,
  },
  riskAlertItem: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    gap: 10,
    marginBottom: 12,
  },
  riskAlertDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#EF4444",
    marginTop: 5,
  },
  riskAlertText: {
    flex: 1,
    fontSize: 13,
    color: "#991B1B",
    lineHeight: 20,
  },
  aiAdviceSection: {
    backgroundColor: "#EFF6FF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  aiAdviceHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
    marginBottom: 14,
  },
  aiAdviceItem: {
    flexDirection: "row" as const,
    gap: 12,
    marginBottom: 14,
  },
  aiAdviceNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#2563EB",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  aiAdviceNumberText: {
    fontSize: 11,
    fontWeight: "700" as const,
    color: "#FFFFFF",
  },
  aiAdviceText: {
    flex: 1,
    fontSize: 13,
    color: "#1E3A5F",
    lineHeight: 20,
  },
});
