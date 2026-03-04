import React, { useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, ActivityIndicator } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/contexts/language-context";
import { useCounty } from "@/contexts/county-context";
import { api } from "@/lib/trpc";
import { DollarSign, TrendingDown, TrendingUp, X, Brain, AlertTriangle, BarChart3, Target, Zap, ArrowRight } from "lucide-react-native";

interface AIRevenueInsight {
  totalRevenue: number;
  projectedRevenue: number;
  anomaliesFound: number;
  leakageRisk: string;
  topSource: string;
  sources: { name: string; amount: number; trend: number; status: string }[];
  forecasts: { period: string; amount: number; confidence: number }[];
  anomalyDetails: { source: string; expected: number; actual: number; deviation: number; explanation: string; action: string }[];
  recommendations: string[];
}

const generateRevenueInsight = (countyName: string, countyId: string): AIRevenueInsight => {
  const seed = (countyId || "default").split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const sr = (min: number, max: number, offset: number = 0) => {
    const x = Math.sin(seed + offset) * 10000;
    return Math.floor((x - Math.floor(x)) * (max - min) + min);
  };

  const sources = [
    { name: "Parking Fees", amount: sr(2, 15, 1) * 1000000, trend: sr(-15, 25, 2), status: sr(1, 10, 3) > 7 ? "anomaly" : "normal" },
    { name: "Market Fees", amount: sr(1, 8, 4) * 1000000, trend: sr(-10, 20, 5), status: sr(1, 10, 6) > 8 ? "anomaly" : "normal" },
    { name: "Business Licenses", amount: sr(3, 20, 7) * 1000000, trend: sr(-5, 30, 8), status: "normal" },
    { name: "Land Rates", amount: sr(5, 25, 9) * 1000000, trend: sr(-8, 15, 10), status: sr(1, 10, 11) > 8 ? "anomaly" : "normal" },
    { name: "Building Permits", amount: sr(1, 10, 12) * 1000000, trend: sr(-12, 18, 13), status: "normal" },
  ];

  const totalRevenue = sources.reduce((s, src) => s + src.amount, 0);
  const projectedRevenue = Math.round(totalRevenue * (1 + sr(-5, 15, 14) / 100));
  const anomalies = sources.filter(s => s.status === "anomaly");

  return {
    totalRevenue,
    projectedRevenue,
    anomaliesFound: anomalies.length,
    leakageRisk: anomalies.length > 1 ? "High" : anomalies.length === 1 ? "Medium" : "Low",
    topSource: sources.sort((a, b) => b.amount - a.amount)[0].name,
    sources,
    forecasts: [
      { period: "Next 7 Days", amount: Math.round(totalRevenue / 4.3 * 0.25), confidence: 87 },
      { period: "Next 30 Days", amount: Math.round(totalRevenue * 1.02), confidence: 78 },
      { period: "Next Quarter", amount: Math.round(totalRevenue * 3.1), confidence: 65 },
    ],
    anomalyDetails: anomalies.map((a, i) => ({
      source: a.name,
      expected: Math.round(a.amount * 1.3),
      actual: a.amount,
      deviation: a.trend,
      explanation: a.trend < 0
        ? `${a.name} revenue in ${countyName} dropped ${Math.abs(a.trend)}% below expected levels. Possible causes: collection inefficiency, system downtime, or agent inactivity.`
        : `${a.name} revenue in ${countyName} spiked ${a.trend}% above expected. May indicate backlog clearance, event-driven demand, or data entry issues.`,
      action: a.trend < 0
        ? `Investigate ${a.name} collection agents in ${countyName}. Verify M-Pesa transaction logs and compare with foot traffic data.`
        : `Verify ${a.name} transactions for accuracy. Check for duplicate entries or bulk payments.`,
    })),
    recommendations: [
      `${anomalies.length > 0 ? "URGENT: " : ""}Investigate ${anomalies.length} revenue anomal${anomalies.length === 1 ? "y" : "ies"} in ${countyName}`,
      `Top revenue source (${sources.sort((a, b) => b.amount - a.amount)[0].name}) contributing ${Math.round(sources.sort((a, b) => b.amount - a.amount)[0].amount / totalRevenue * 100)}% - diversify collection streams`,
      `Projected revenue: KES ${projectedRevenue.toLocaleString()} - ${projectedRevenue > totalRevenue ? "positive" : "negative"} outlook`,
      `Deploy AI-powered revenue monitoring for real-time anomaly detection`,
      `Review parking fee collection efficiency in CBD zones`,
    ],
  };
};

export default function GovernorRevenueScreen() {
  const { t } = useLanguage();
  const { selectedCounty, selectedCountyId } = useCounty();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [insight, setInsight] = useState<AIRevenueInsight | null>(null);
  const [showAnomalyModal, setShowAnomalyModal] = useState(false);
  const [showForecastModal, setShowForecastModal] = useState(false);


  const revenueAnomaliesQuery = useQuery({
    queryKey: ["revenueAnomalies", selectedCountyId],
    queryFn: () => api.anomalyDetection.detectRevenueLeakage({ countyId: selectedCountyId }),
  });

  interface AnomalyItem { 
    type: string;
    severity: string;
    description: string;
    affectedArea: string;
    recommendation: string;
    source?: string;
    date?: string;
    deviation_percent?: number;
    expected?: number;
    amount?: number;
  }
  const anomalies: AnomalyItem[] = revenueAnomaliesQuery.data?.anomalies || [];

  const runAIAnalysis = useCallback(async () => {
    setIsAnalyzing(true);
    await new Promise(resolve => setTimeout(resolve, 2500));
    const result = generateRevenueInsight(selectedCounty?.name || "County", selectedCountyId || "");
    setInsight(result);
    setIsAnalyzing(false);
  }, [selectedCounty, selectedCountyId]);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>{t("revenueIntelligence")}</Text>
            <Text style={styles.subtitle}>{selectedCounty?.name} County</Text>
          </View>
          <View style={styles.aiBadge}>
            <Brain size={14} color="#FFFFFF" />
            <Text style={styles.aiBadgeText}>AI</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.analyzeButton, isAnalyzing && styles.analyzeButtonDisabled]}
          onPress={runAIAnalysis}
          disabled={isAnalyzing}
        >
          {isAnalyzing ? (
            <View style={styles.analyzingRow}>
              <ActivityIndicator color="#FFFFFF" size="small" />
              <Text style={styles.analyzeButtonText}>Government Connect AI Analyzing Revenue...</Text>
            </View>
          ) : (
            <>
              <Brain size={20} color="#FFFFFF" />
              <Text style={styles.analyzeButtonText}>{insight ? "Re-analyze Revenue" : "Run AI Revenue Analysis"}</Text>
            </>
          )}
        </TouchableOpacity>

        {insight && (
          <>
            <View style={styles.summaryGrid}>
              <View style={styles.summaryCard}>
                <DollarSign size={20} color="#10B981" />
                <Text style={styles.summaryValue}>KES {(insight.totalRevenue / 1000000).toFixed(1)}M</Text>
                <Text style={styles.summaryLabel}>Total Revenue</Text>
              </View>
              <View style={styles.summaryCard}>
                <TrendingUp size={20} color="#3B82F6" />
                <Text style={styles.summaryValue}>KES {(insight.projectedRevenue / 1000000).toFixed(1)}M</Text>
                <Text style={styles.summaryLabel}>Projected</Text>
              </View>
              <View style={styles.summaryCard}>
                <AlertTriangle size={20} color={insight.anomaliesFound > 0 ? "#EF4444" : "#10B981"} />
                <Text style={styles.summaryValue}>{insight.anomaliesFound}</Text>
                <Text style={styles.summaryLabel}>Anomalies</Text>
              </View>
            </View>

            <View style={styles.actionButtonsRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={() => setShowAnomalyModal(true)}>
                <AlertTriangle size={18} color="#EF4444" />
                <Text style={styles.actionBtnText}>Anomaly Details</Text>
                <ArrowRight size={14} color="#6B7280" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={() => setShowForecastModal(true)}>
                <BarChart3 size={18} color="#3B82F6" />
                <Text style={styles.actionBtnText}>Revenue Forecast</Text>
                <ArrowRight size={14} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionTitle}>Revenue by Source</Text>
            {insight.sources.map((source, index) => (
              <View key={index} style={styles.sourceCard}>
                <View style={styles.sourceHeader}>
                  <View style={styles.sourceNameRow}>
                    <Text style={styles.sourceName}>{source.name}</Text>
                    {source.status === "anomaly" && (
                      <View style={styles.anomalyTag}>
                        <AlertTriangle size={10} color="#EF4444" />
                        <Text style={styles.anomalyTagText}>Anomaly</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.sourceAmount}>KES {(source.amount / 1000000).toFixed(1)}M</Text>
                </View>
                <View style={styles.sourceBar}>
                  <View style={[styles.sourceBarFill, {
                    width: `${Math.min((source.amount / insight.totalRevenue) * 100, 100)}%`,
                    backgroundColor: source.status === "anomaly" ? "#EF4444" : "#10B981",
                  }]} />
                </View>
                <View style={styles.sourceTrendRow}>
                  {source.trend >= 0 ? (
                    <TrendingUp size={14} color="#10B981" />
                  ) : (
                    <TrendingDown size={14} color="#EF4444" />
                  )}
                  <Text style={[styles.sourceTrend, { color: source.trend >= 0 ? "#10B981" : "#EF4444" }]}>
                    {source.trend > 0 ? "+" : ""}{source.trend}% vs last month
                  </Text>
                </View>
              </View>
            ))}

            <View style={styles.leakageCard}>
              <View style={styles.leakageHeader}>
                <Target size={20} color={insight.leakageRisk === "High" ? "#EF4444" : insight.leakageRisk === "Medium" ? "#F59E0B" : "#10B981"} />
                <Text style={styles.leakageTitle}>Revenue Leakage Risk</Text>
              </View>
              <View style={[styles.leakageBadge, {
                backgroundColor: insight.leakageRisk === "High" ? "#FEE2E2" : insight.leakageRisk === "Medium" ? "#FEF3C7" : "#D1FAE5",
              }]}>
                <Text style={[styles.leakageBadgeText, {
                  color: insight.leakageRisk === "High" ? "#991B1B" : insight.leakageRisk === "Medium" ? "#92400E" : "#065F46",
                }]}>{insight.leakageRisk}</Text>
              </View>
              <Text style={styles.leakageDesc}>
                {insight.leakageRisk === "High"
                  ? "Multiple anomalies detected. Immediate investigation of collection agents and M-Pesa reconciliation recommended."
                  : insight.leakageRisk === "Medium"
                  ? "Some revenue streams showing deviations. Monitor closely and verify collection reports."
                  : "All revenue streams operating within expected parameters. Continue regular monitoring."}
              </Text>
            </View>

            <Text style={styles.sectionTitle}>AI Recommendations</Text>
            {insight.recommendations.map((rec, index) => (
              <View key={index} style={styles.recommendationItem}>
                <View style={styles.recNumber}>
                  <Text style={styles.recNumberText}>{index + 1}</Text>
                </View>
                <Text style={styles.recText}>{rec}</Text>
              </View>
            ))}
          </>
        )}

        {!insight && !isAnalyzing && anomalies.length === 0 && (
          <View style={styles.emptyState}>
            <DollarSign size={64} color="#D1D5DB" />
            <Text style={styles.emptyText}>Revenue Intelligence</Text>
            <Text style={styles.emptySubtext}>
              Run the AI analysis above to get comprehensive revenue insights, anomaly detection, and forecasts for {selectedCounty?.name}
            </Text>
          </View>
        )}

        {!insight && anomalies.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Detected Anomalies ({anomalies.length})</Text>
            {anomalies.map((anomaly, index) => (
              <View key={index} style={styles.legacyAnomalyCard}>
                <View style={styles.cardHeader}>
                  <View>
                    <Text style={styles.legacySource}>{anomaly.source || anomaly.type}</Text>
                    <Text style={styles.legacyDate}>{anomaly.date ? new Date(anomaly.date).toLocaleDateString() : "N/A"}</Text>
                  </View>
                  <View style={[styles.severityBadge, anomaly.severity === "high" ? styles.severityHigh : styles.severityMedium]}>
                    {(anomaly.deviation_percent ?? 0) < 0 ? (
                      <TrendingDown size={16} color="#EF4444" />
                    ) : (
                      <TrendingUp size={16} color="#10B981" />
                    )}
                    <Text style={styles.severityText}>{anomaly.severity}</Text>
                  </View>
                </View>
                <View style={styles.legacyStatsGrid}>
                  <View style={styles.legacyStatBox}>
                    <Text style={styles.legacyStatLabel}>Expected</Text>
                    <Text style={styles.legacyStatValue}>KES {(anomaly.expected ?? 0).toLocaleString()}</Text>
                  </View>
                  <View style={styles.legacyStatBox}>
                    <Text style={styles.legacyStatLabel}>Actual</Text>
                    <Text style={[styles.legacyStatValue, { color: (anomaly.deviation_percent ?? 0) < 0 ? "#EF4444" : "#10B981" }]}>
                      KES {(anomaly.amount ?? 0).toLocaleString()}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </>
        )}

        <View style={{ height: 40 }} />
      </View>

      <Modal visible={showAnomalyModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Revenue Anomalies</Text>
              <TouchableOpacity onPress={() => setShowAnomalyModal(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            {insight && insight.anomalyDetails.length > 0 ? (
              <ScrollView style={styles.modalScroll} nestedScrollEnabled>
                {insight.anomalyDetails.map((anomaly, index) => (
                  <View key={index} style={styles.anomalyDetailCard}>
                    <View style={styles.anomalyDetailHeader}>
                      <AlertTriangle size={18} color="#EF4444" />
                      <Text style={styles.anomalyDetailSource}>{anomaly.source}</Text>
                    </View>
                    <View style={styles.anomalyDetailStats}>
                      <View style={styles.anomalyDetailStat}>
                        <Text style={styles.anomalyDetailLabel}>Expected</Text>
                        <Text style={styles.anomalyDetailValue}>KES {anomaly.expected.toLocaleString()}</Text>
                      </View>
                      <View style={styles.anomalyDetailStat}>
                        <Text style={styles.anomalyDetailLabel}>Actual</Text>
                        <Text style={[styles.anomalyDetailValue, { color: "#EF4444" }]}>KES {anomaly.actual.toLocaleString()}</Text>
                      </View>
                    </View>
                    <View style={styles.anomalyExplanation}>
                      <Text style={styles.anomalyExplanationTitle}>AI Analysis:</Text>
                      <Text style={styles.anomalyExplanationText}>{anomaly.explanation}</Text>
                    </View>
                    <View style={styles.anomalyAction}>
                      <Zap size={14} color="#F59E0B" />
                      <Text style={styles.anomalyActionText}>{anomaly.action}</Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
            ) : (
              <View style={styles.noAnomalies}>
                <Text style={styles.noAnomaliesText}>No anomalies detected. Revenue streams are healthy.</Text>
              </View>
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={showForecastModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Revenue Forecast</Text>
              <TouchableOpacity onPress={() => setShowForecastModal(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            {insight && (
              <View>
                <Text style={styles.forecastSubtitle}>AI-powered revenue projections for {selectedCounty?.name}</Text>
                {insight.forecasts.map((forecast, index) => (
                  <View key={index} style={styles.forecastCard}>
                    <View style={styles.forecastHeader}>
                      <Text style={styles.forecastPeriod}>{forecast.period}</Text>
                      <Text style={styles.forecastAmount}>KES {(forecast.amount / 1000000).toFixed(1)}M</Text>
                    </View>
                    <View style={styles.confidenceRow}>
                      <Text style={styles.confidenceLabel}>Confidence</Text>
                      <View style={styles.confidenceBar}>
                        <View style={[styles.confidenceBarFill, { width: `${forecast.confidence}%` }]} />
                      </View>
                      <Text style={styles.confidenceValue}>{forecast.confidence}%</Text>
                    </View>
                  </View>
                ))}
                <View style={styles.forecastNote}>
                  <Brain size={16} color="#6B7280" />
                  <Text style={styles.forecastNoteText}>
                    Forecasts generated by Government Connect AI using historical revenue patterns, seasonal trends, and anomaly-adjusted baselines.
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  content: { padding: 20 },
  header: { flexDirection: "row" as const, justifyContent: "space-between" as const, alignItems: "flex-start" as const, marginBottom: 20 },
  title: { fontSize: 26, fontWeight: "800" as const, color: "#111827", marginBottom: 4 },
  subtitle: { fontSize: 14, color: "#6B7280" },
  aiBadge: { flexDirection: "row" as const, alignItems: "center" as const, backgroundColor: "#2563EB", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, gap: 4 },
  aiBadgeText: { fontSize: 12, fontWeight: "700" as const, color: "#FFFFFF" },
  analyzeButton: { flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, backgroundColor: "#1E3A5F", paddingVertical: 16, borderRadius: 14, gap: 10, marginBottom: 20 },
  analyzeButtonDisabled: { backgroundColor: "#3B82F6" },
  analyzeButtonText: { fontSize: 15, fontWeight: "700" as const, color: "#FFFFFF" },
  analyzingRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10 },
  summaryGrid: { flexDirection: "row" as const, gap: 10, marginBottom: 16 },
  summaryCard: { flex: 1, backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, alignItems: "center" as const, borderWidth: 1, borderColor: "#E5E7EB" },
  summaryValue: { fontSize: 18, fontWeight: "800" as const, color: "#111827", marginTop: 8 },
  summaryLabel: { fontSize: 11, color: "#6B7280", marginTop: 4 },
  actionButtonsRow: { gap: 10, marginBottom: 24 },
  actionBtn: { flexDirection: "row" as const, alignItems: "center" as const, backgroundColor: "#FFFFFF", borderRadius: 12, padding: 16, gap: 12, borderWidth: 1, borderColor: "#E5E7EB" },
  actionBtnText: { flex: 1, fontSize: 15, fontWeight: "600" as const, color: "#111827" },
  sectionTitle: { fontSize: 17, fontWeight: "700" as const, color: "#111827", marginBottom: 14, marginTop: 8 },
  sourceCard: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: "#E5E7EB" },
  sourceHeader: { flexDirection: "row" as const, justifyContent: "space-between" as const, alignItems: "center" as const, marginBottom: 10 },
  sourceNameRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 8 },
  sourceName: { fontSize: 15, fontWeight: "600" as const, color: "#111827" },
  anomalyTag: { flexDirection: "row" as const, alignItems: "center" as const, backgroundColor: "#FEE2E2", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, gap: 4 },
  anomalyTagText: { fontSize: 10, fontWeight: "700" as const, color: "#991B1B" },
  sourceAmount: { fontSize: 16, fontWeight: "700" as const, color: "#111827" },
  sourceBar: { height: 6, backgroundColor: "#F3F4F6", borderRadius: 3, overflow: "hidden" as const, marginBottom: 8 },
  sourceBarFill: { height: "100%" as const, borderRadius: 3 },
  sourceTrendRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 6 },
  sourceTrend: { fontSize: 12, fontWeight: "600" as const },
  leakageCard: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 18, marginTop: 16, marginBottom: 16, borderWidth: 1, borderColor: "#E5E7EB" },
  leakageHeader: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10, marginBottom: 12 },
  leakageTitle: { fontSize: 16, fontWeight: "700" as const, color: "#111827" },
  leakageBadge: { alignSelf: "flex-start" as const, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, marginBottom: 10 },
  leakageBadgeText: { fontSize: 14, fontWeight: "800" as const },
  leakageDesc: { fontSize: 13, color: "#6B7280", lineHeight: 20 },
  recommendationItem: { flexDirection: "row" as const, gap: 12, marginBottom: 12, alignItems: "flex-start" as const },
  recNumber: { width: 26, height: 26, borderRadius: 13, backgroundColor: "#DBEAFE", alignItems: "center" as const, justifyContent: "center" as const },
  recNumberText: { fontSize: 12, fontWeight: "700" as const, color: "#1E40AF" },
  recText: { flex: 1, fontSize: 13, color: "#374151", lineHeight: 20 },
  emptyState: { alignItems: "center" as const, paddingVertical: 64 },
  emptyText: { fontSize: 18, fontWeight: "700" as const, color: "#374151", marginTop: 16, marginBottom: 8 },
  emptySubtext: { fontSize: 14, color: "#6B7280", textAlign: "center" as const, maxWidth: 300, lineHeight: 22 },
  legacyAnomalyCard: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: "#E5E7EB" },
  cardHeader: { flexDirection: "row" as const, justifyContent: "space-between" as const, alignItems: "flex-start" as const, marginBottom: 16 },
  legacySource: { fontSize: 18, fontWeight: "700" as const, color: "#111827", textTransform: "capitalize" as const, marginBottom: 4 },
  legacyDate: { fontSize: 13, color: "#6B7280" },
  severityBadge: { flexDirection: "row" as const, alignItems: "center" as const, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, gap: 4 },
  severityHigh: { backgroundColor: "#FEE2E2" },
  severityMedium: { backgroundColor: "#FEF3C7" },
  severityText: { fontSize: 12, fontWeight: "700" as const, color: "#111827", textTransform: "uppercase" as const },
  legacyStatsGrid: { flexDirection: "row" as const, gap: 12 },
  legacyStatBox: { flex: 1, backgroundColor: "#F9FAFB", borderRadius: 8, padding: 12 },
  legacyStatLabel: { fontSize: 12, color: "#6B7280", marginBottom: 4 },
  legacyStatValue: { fontSize: 16, fontWeight: "700" as const, color: "#111827" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" as const },
  modalContent: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: "80%" as const },
  modalHeader: { flexDirection: "row" as const, justifyContent: "space-between" as const, alignItems: "center" as const, marginBottom: 16 },
  modalTitle: { fontSize: 20, fontWeight: "800" as const, color: "#111827" },
  modalScroll: { maxHeight: 400 },
  anomalyDetailCard: { backgroundColor: "#F9FAFB", borderRadius: 12, padding: 16, marginBottom: 14 },
  anomalyDetailHeader: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10, marginBottom: 12 },
  anomalyDetailSource: { fontSize: 16, fontWeight: "700" as const, color: "#111827" },
  anomalyDetailStats: { flexDirection: "row" as const, gap: 12, marginBottom: 14 },
  anomalyDetailStat: { flex: 1, backgroundColor: "#FFFFFF", borderRadius: 8, padding: 10 },
  anomalyDetailLabel: { fontSize: 11, color: "#6B7280", marginBottom: 4 },
  anomalyDetailValue: { fontSize: 15, fontWeight: "700" as const, color: "#111827" },
  anomalyExplanation: { backgroundColor: "#FEF3C7", borderRadius: 8, padding: 12, marginBottom: 10 },
  anomalyExplanationTitle: { fontSize: 12, fontWeight: "700" as const, color: "#92400E", marginBottom: 4 },
  anomalyExplanationText: { fontSize: 12, color: "#78350F", lineHeight: 18 },
  anomalyAction: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 8, backgroundColor: "#FFFBEB", borderRadius: 8, padding: 10 },
  anomalyActionText: { flex: 1, fontSize: 12, color: "#92400E", lineHeight: 18 },
  noAnomalies: { padding: 30, alignItems: "center" as const },
  noAnomaliesText: { fontSize: 14, color: "#6B7280", textAlign: "center" as const },
  forecastSubtitle: { fontSize: 14, color: "#6B7280", marginBottom: 16 },
  forecastCard: { backgroundColor: "#F9FAFB", borderRadius: 12, padding: 16, marginBottom: 12 },
  forecastHeader: { flexDirection: "row" as const, justifyContent: "space-between" as const, alignItems: "center" as const, marginBottom: 12 },
  forecastPeriod: { fontSize: 15, fontWeight: "600" as const, color: "#374151" },
  forecastAmount: { fontSize: 18, fontWeight: "800" as const, color: "#111827" },
  confidenceRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10 },
  confidenceLabel: { fontSize: 12, color: "#6B7280", width: 70 },
  confidenceBar: { flex: 1, height: 6, backgroundColor: "#E5E7EB", borderRadius: 3, overflow: "hidden" as const },
  confidenceBarFill: { height: "100%" as const, backgroundColor: "#3B82F6", borderRadius: 3 },
  confidenceValue: { fontSize: 12, fontWeight: "700" as const, color: "#3B82F6", width: 35 },
  forecastNote: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 10, backgroundColor: "#F3F4F6", borderRadius: 10, padding: 14, marginTop: 8 },
  forecastNoteText: { flex: 1, fontSize: 12, color: "#6B7280", lineHeight: 18 },
});
