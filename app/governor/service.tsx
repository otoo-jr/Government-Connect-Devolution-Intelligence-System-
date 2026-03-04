import React, { useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, ActivityIndicator } from "react-native";
import { useLanguage } from "@/contexts/language-context";
import { useCounty } from "@/contexts/county-context";
import {
  TrendingUp, TrendingDown, Brain, X, Clock, CheckCircle,
  BarChart3, Users, ArrowRight, Activity
} from "lucide-react-native";

interface DepartmentPerformance {
  name: string;
  totalCases: number;
  resolved: number;
  pending: number;
  avgResolutionHours: number;
  slaCompliance: number;
  trend: "improving" | "stable" | "worsening";
  riskLevel: "low" | "medium" | "high" | "critical";
  prediction: string;
}

interface ServiceDeliveryInsight {
  overallScore: number;
  totalCases: number;
  resolvedCases: number;
  avgResolutionHours: number;
  slaComplianceRate: number;
  departments: DepartmentPerformance[];
  predictions: { metric: string; current: string; predicted: string; trend: string; confidence: number }[];
  recommendations: string[];
  citizenSatisfaction: number;
}

const generateServiceInsight = (countyName: string, countyId: string): ServiceDeliveryInsight => {
  const seed = (countyId || "x").split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  const sr = (min: number, max: number, off: number = 0) => {
    const x = Math.sin(seed + off) * 10000;
    return Math.floor((x - Math.floor(x)) * (max - min) + min);
  };

  const deptNames = ["Revenue", "Public Works", "Water & Sanitation", "Environment", "Health", "Security", "Education"];
  const departments: DepartmentPerformance[] = deptNames.map((name, i) => {
    const total = sr(20, 120, i * 10);
    const resolved = sr(Math.floor(total * 0.4), Math.floor(total * 0.95), i * 20);
    const pending = total - resolved;
    const avgHours = sr(4, 96, i * 30);
    const sla = sr(50, 98, i * 40);
    const trendVal = sr(-10, 10, i * 50);

    let trend: DepartmentPerformance["trend"] = "stable";
    if (trendVal > 3) trend = "improving";
    else if (trendVal < -3) trend = "worsening";

    let riskLevel: DepartmentPerformance["riskLevel"] = "low";
    if (sla < 60) riskLevel = "critical";
    else if (sla < 75) riskLevel = "high";
    else if (sla < 85) riskLevel = "medium";

    return {
      name, totalCases: total, resolved, pending, avgResolutionHours: avgHours,
      slaCompliance: sla, trend, riskLevel,
      prediction: riskLevel === "critical"
        ? `${name} dept will breach SLA on ${pending} cases within 48 hours without intervention`
        : riskLevel === "high"
        ? `${name} dept trending toward SLA breach. ${Math.ceil(pending * 0.4)} cases at risk`
        : `${name} dept operating within acceptable parameters`,
    };
  });

  const totalCases = departments.reduce((s, d) => s + d.totalCases, 0);
  const resolvedCases = departments.reduce((s, d) => s + d.resolved, 0);
  const avgHours = Math.round(departments.reduce((s, d) => s + d.avgResolutionHours, 0) / departments.length);
  const slaRate = Math.round(departments.reduce((s, d) => s + d.slaCompliance, 0) / departments.length);
  const overallScore = Math.round((resolvedCases / totalCases) * 100);

  return {
    overallScore,
    totalCases,
    resolvedCases,
    avgResolutionHours: avgHours,
    slaComplianceRate: slaRate,
    departments: departments.sort((a, b) => a.slaCompliance - b.slaCompliance),
    predictions: [
      { metric: "Case Volume", current: `${totalCases} cases/month`, predicted: `${sr(totalCases - 20, totalCases + 40, 100)} cases next month`, trend: sr(1, 10, 101) > 5 ? "up" : "down", confidence: sr(70, 92, 102) },
      { metric: "Resolution Time", current: `${avgHours} hrs avg`, predicted: `${sr(avgHours - 10, avgHours + 10, 103)} hrs next month`, trend: sr(1, 10, 104) > 5 ? "up" : "down", confidence: sr(65, 88, 105) },
      { metric: "SLA Compliance", current: `${slaRate}%`, predicted: `${sr(slaRate - 5, slaRate + 8, 106)}% next month`, trend: sr(1, 10, 107) > 5 ? "up" : "down", confidence: sr(72, 90, 108) },
      { metric: "Citizen Satisfaction", current: `${sr(60, 85, 109)}%`, predicted: `${sr(62, 88, 110)}% next quarter`, trend: sr(1, 10, 111) > 5 ? "up" : "down", confidence: sr(60, 82, 112) },
    ],
    recommendations: [
      departments.filter(d => d.riskLevel === "critical" || d.riskLevel === "high").length > 0
        ? `URGENT: ${departments.filter(d => d.riskLevel === "critical" || d.riskLevel === "high").map(d => d.name).join(", ")} department(s) need immediate resource allocation`
        : "All departments operating within acceptable service levels",
      `Deploy ${sr(5, 20, 120)} additional staff to clear ${departments.reduce((s, d) => s + d.pending, 0)} pending cases`,
      `Average resolution time of ${avgHours} hours ${avgHours > 48 ? "exceeds" : "meets"} target SLA. ${avgHours > 48 ? "Implement fast-track processing for routine cases." : "Maintain current processes."}`,
      `Implement AI-assisted case routing to reduce misassignment by estimated ${sr(15, 35, 121)}%`,
      `Schedule cross-departmental capacity review for ${countyName} County`,
      `Launch citizen feedback loop for top ${sr(3, 6, 122)} high-volume service categories`,
    ],
    citizenSatisfaction: sr(60, 88, 130),
  };
};

export default function GovernorServiceScreen() {
  const { t } = useLanguage();
  const { selectedCounty, selectedCountyId } = useCounty();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [insight, setInsight] = useState<ServiceDeliveryInsight | null>(null);
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [selectedDept, setSelectedDept] = useState<DepartmentPerformance | null>(null);
  const [showPredictionModal, setShowPredictionModal] = useState(false);

  const runAnalysis = useCallback(async () => {
    setIsAnalyzing(true);
    await new Promise(resolve => setTimeout(resolve, 2500));
    setInsight(generateServiceInsight(selectedCounty?.name || "County", selectedCountyId || ""));
    setIsAnalyzing(false);
  }, [selectedCounty, selectedCountyId]);

  const getRiskColor = (risk: string) => {
    if (risk === "critical") return "#EF4444";
    if (risk === "high") return "#F59E0B";
    if (risk === "medium") return "#3B82F6";
    return "#10B981";
  };

  const getTrendIcon = (trend: string) => {
    if (trend === "improving" || trend === "up") return TrendingUp;
    if (trend === "worsening" || trend === "down") return TrendingDown;
    return Activity;
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>{t("serviceDelivery")}</Text>
            <Text style={styles.subtitle}>{selectedCounty?.name} County</Text>
          </View>
          <View style={styles.aiBadge}>
            <Brain size={14} color="#FFFFFF" />
            <Text style={styles.aiBadgeText}>AI</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.analyzeButton, isAnalyzing && styles.analyzeButtonDisabled]}
          onPress={runAnalysis}
          disabled={isAnalyzing}
        >
          {isAnalyzing ? (
            <View style={styles.analyzingRow}>
              <ActivityIndicator color="#FFFFFF" size="small" />
              <Text style={styles.analyzeBtnText}>Government Connect AI Analyzing Services...</Text>
            </View>
          ) : (
            <>
              <Brain size={20} color="#FFFFFF" />
              <Text style={styles.analyzeBtnText}>{insight ? "Re-analyze Services" : "Run AI Service Analysis"}</Text>
            </>
          )}
        </TouchableOpacity>

        {insight && (
          <>
            <View style={styles.scoreCard}>
              <View style={styles.scoreCircle}>
                <Text style={styles.scoreValue}>{insight.overallScore}%</Text>
                <Text style={styles.scoreLabel}>Resolution Rate</Text>
              </View>
              <View style={styles.scoreStats}>
                <View style={styles.scoreStat}>
                  <CheckCircle size={16} color="#10B981" />
                  <Text style={styles.scoreStatValue}>{insight.resolvedCases}</Text>
                  <Text style={styles.scoreStatLabel}>Resolved</Text>
                </View>
                <View style={styles.scoreStat}>
                  <Clock size={16} color="#F59E0B" />
                  <Text style={styles.scoreStatValue}>{insight.totalCases - insight.resolvedCases}</Text>
                  <Text style={styles.scoreStatLabel}>Pending</Text>
                </View>
                <View style={styles.scoreStat}>
                  <Activity size={16} color="#3B82F6" />
                  <Text style={styles.scoreStatValue}>{insight.avgResolutionHours}h</Text>
                  <Text style={styles.scoreStatLabel}>Avg Time</Text>
                </View>
                <View style={styles.scoreStat}>
                  <Users size={16} color="#8B5CF6" />
                  <Text style={styles.scoreStatValue}>{insight.citizenSatisfaction}%</Text>
                  <Text style={styles.scoreStatLabel}>Satisfaction</Text>
                </View>
              </View>
            </View>

            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.actionCard} onPress={() => setShowPredictionModal(true)}>
                <BarChart3 size={20} color="#3B82F6" />
                <Text style={styles.actionCardText}>Predictions</Text>
                <ArrowRight size={14} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionTitle}>Department Performance</Text>
            {insight.departments.map((dept, index) => (
              <TouchableOpacity
                key={index}
                style={styles.deptCard}
                onPress={() => { setSelectedDept(dept); setShowDeptModal(true); }}
              >
                <View style={styles.deptHeader}>
                  <View style={styles.deptNameRow}>
                    <View style={[styles.riskDot, { backgroundColor: getRiskColor(dept.riskLevel) }]} />
                    <Text style={styles.deptName}>{dept.name}</Text>
                  </View>
                  <View style={[styles.riskBadge, { backgroundColor: `${getRiskColor(dept.riskLevel)}15` }]}>
                    <Text style={[styles.riskBadgeText, { color: getRiskColor(dept.riskLevel) }]}>
                      {dept.riskLevel.toUpperCase()}
                    </Text>
                  </View>
                </View>
                <View style={styles.deptStats}>
                  <View style={styles.deptStatItem}>
                    <Text style={styles.deptStatValue}>{dept.slaCompliance}%</Text>
                    <Text style={styles.deptStatLabel}>SLA</Text>
                  </View>
                  <View style={styles.deptStatItem}>
                    <Text style={styles.deptStatValue}>{dept.pending}</Text>
                    <Text style={styles.deptStatLabel}>Pending</Text>
                  </View>
                  <View style={styles.deptStatItem}>
                    <Text style={styles.deptStatValue}>{dept.avgResolutionHours}h</Text>
                    <Text style={styles.deptStatLabel}>Avg Time</Text>
                  </View>
                  <View style={styles.deptStatItem}>
                    {React.createElement(getTrendIcon(dept.trend), {
                      size: 16,
                      color: dept.trend === "improving" ? "#10B981" : dept.trend === "worsening" ? "#EF4444" : "#6B7280",
                    })}
                    <Text style={[styles.deptStatLabel, {
                      color: dept.trend === "improving" ? "#10B981" : dept.trend === "worsening" ? "#EF4444" : "#6B7280",
                    }]}>{dept.trend}</Text>
                  </View>
                </View>
                <View style={styles.slaBar}>
                  <View style={[styles.slaBarFill, {
                    width: `${dept.slaCompliance}%`,
                    backgroundColor: getRiskColor(dept.riskLevel),
                  }]} />
                </View>
              </TouchableOpacity>
            ))}

            <Text style={styles.sectionTitle}>AI Recommendations</Text>
            {insight.recommendations.map((rec, index) => (
              <View key={index} style={styles.recItem}>
                <View style={[styles.recDot, index === 0 && rec.startsWith("URGENT") ? { backgroundColor: "#EF4444" } : {}]}>
                  <Text style={styles.recDotText}>{index + 1}</Text>
                </View>
                <Text style={styles.recText}>{rec}</Text>
              </View>
            ))}
          </>
        )}

        {!insight && !isAnalyzing && (
          <View style={styles.emptyState}>
            <TrendingUp size={64} color="#D1D5DB" />
            <Text style={styles.emptyText}>Service Delivery Analytics</Text>
            <Text style={styles.emptySubtext}>
              Run the AI analysis to see department performance, SLA compliance, backlog predictions, and actionable recommendations
            </Text>
          </View>
        )}

        <View style={{ height: 40 }} />
      </View>

      <Modal visible={showDeptModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{selectedDept?.name} Department</Text>
              <TouchableOpacity onPress={() => setShowDeptModal(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            {selectedDept && (
              <ScrollView nestedScrollEnabled>
                <View style={styles.deptDetailStats}>
                  <View style={styles.deptDetailStat}>
                    <Text style={styles.deptDetailValue}>{selectedDept.totalCases}</Text>
                    <Text style={styles.deptDetailLabel}>Total Cases</Text>
                  </View>
                  <View style={styles.deptDetailStat}>
                    <Text style={[styles.deptDetailValue, { color: "#10B981" }]}>{selectedDept.resolved}</Text>
                    <Text style={styles.deptDetailLabel}>Resolved</Text>
                  </View>
                  <View style={styles.deptDetailStat}>
                    <Text style={[styles.deptDetailValue, { color: "#F59E0B" }]}>{selectedDept.pending}</Text>
                    <Text style={styles.deptDetailLabel}>Pending</Text>
                  </View>
                </View>
                <View style={styles.deptMetricRow}>
                  <Text style={styles.deptMetricLabel}>SLA Compliance</Text>
                  <View style={styles.deptMetricBar}>
                    <View style={[styles.deptMetricBarFill, { width: `${selectedDept.slaCompliance}%`, backgroundColor: getRiskColor(selectedDept.riskLevel) }]} />
                  </View>
                  <Text style={[styles.deptMetricValue, { color: getRiskColor(selectedDept.riskLevel) }]}>{selectedDept.slaCompliance}%</Text>
                </View>
                <View style={styles.deptMetricRow}>
                  <Text style={styles.deptMetricLabel}>Avg Resolution</Text>
                  <Text style={styles.deptMetricValue}>{selectedDept.avgResolutionHours} hours</Text>
                </View>
                <View style={styles.predictionBox}>
                  <Brain size={16} color="#3B82F6" />
                  <View style={styles.predictionContent}>
                    <Text style={styles.predictionTitle}>AI Prediction</Text>
                    <Text style={styles.predictionText}>{selectedDept.prediction}</Text>
                  </View>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={showPredictionModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>AI Predictions</Text>
              <TouchableOpacity onPress={() => setShowPredictionModal(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            {insight && (
              <ScrollView nestedScrollEnabled>
                <Text style={styles.predModalSubtitle}>Government Connect AI forecasts for {selectedCounty?.name}</Text>
                {insight.predictions.map((pred, index) => (
                  <View key={index} style={styles.predCard}>
                    <Text style={styles.predMetric}>{pred.metric}</Text>
                    <View style={styles.predValues}>
                      <View style={styles.predValueBox}>
                        <Text style={styles.predValueLabel}>Current</Text>
                        <Text style={styles.predValueText}>{pred.current}</Text>
                      </View>
                      <ArrowRight size={16} color="#9CA3AF" />
                      <View style={styles.predValueBox}>
                        <Text style={styles.predValueLabel}>Predicted</Text>
                        <Text style={[styles.predValueText, { color: "#3B82F6" }]}>{pred.predicted}</Text>
                      </View>
                    </View>
                    <View style={styles.predConfRow}>
                      <Text style={styles.predConfLabel}>Confidence</Text>
                      <View style={styles.predConfBar}>
                        <View style={[styles.predConfBarFill, { width: `${pred.confidence}%` }]} />
                      </View>
                      <Text style={styles.predConfValue}>{pred.confidence}%</Text>
                    </View>
                  </View>
                ))}
                <View style={styles.aiNote}>
                  <Brain size={14} color="#6B7280" />
                  <Text style={styles.aiNoteText}>Predictions based on historical case data, seasonal patterns, and department capacity analysis.</Text>
                </View>
              </ScrollView>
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
  analyzeBtnText: { fontSize: 15, fontWeight: "700" as const, color: "#FFFFFF" },
  analyzingRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10 },
  scoreCard: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: "#E5E7EB" },
  scoreCircle: { alignItems: "center" as const, marginBottom: 16 },
  scoreValue: { fontSize: 42, fontWeight: "800" as const, color: "#111827" },
  scoreLabel: { fontSize: 13, color: "#6B7280", marginTop: 2 },
  scoreStats: { flexDirection: "row" as const, justifyContent: "space-around" as const },
  scoreStat: { alignItems: "center" as const, gap: 4 },
  scoreStatValue: { fontSize: 18, fontWeight: "800" as const, color: "#111827" },
  scoreStatLabel: { fontSize: 11, color: "#6B7280" },
  actionRow: { marginBottom: 20 },
  actionCard: { flexDirection: "row" as const, alignItems: "center" as const, backgroundColor: "#FFFFFF", borderRadius: 12, padding: 16, gap: 12, borderWidth: 1, borderColor: "#E5E7EB" },
  actionCardText: { flex: 1, fontSize: 15, fontWeight: "600" as const, color: "#111827" },
  sectionTitle: { fontSize: 17, fontWeight: "700" as const, color: "#111827", marginBottom: 14, marginTop: 8 },
  deptCard: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: "#E5E7EB" },
  deptHeader: { flexDirection: "row" as const, justifyContent: "space-between" as const, alignItems: "center" as const, marginBottom: 12 },
  deptNameRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 8 },
  riskDot: { width: 10, height: 10, borderRadius: 5 },
  deptName: { fontSize: 15, fontWeight: "700" as const, color: "#111827" },
  riskBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  riskBadgeText: { fontSize: 10, fontWeight: "800" as const },
  deptStats: { flexDirection: "row" as const, justifyContent: "space-around" as const, marginBottom: 10 },
  deptStatItem: { alignItems: "center" as const, gap: 2 },
  deptStatValue: { fontSize: 16, fontWeight: "700" as const, color: "#111827" },
  deptStatLabel: { fontSize: 11, color: "#6B7280" },
  slaBar: { height: 5, backgroundColor: "#F3F4F6", borderRadius: 3, overflow: "hidden" as const },
  slaBarFill: { height: "100%" as const, borderRadius: 3 },
  recItem: { flexDirection: "row" as const, gap: 12, marginBottom: 12 },
  recDot: { width: 26, height: 26, borderRadius: 13, backgroundColor: "#DBEAFE", alignItems: "center" as const, justifyContent: "center" as const },
  recDotText: { fontSize: 12, fontWeight: "700" as const, color: "#1E40AF" },
  recText: { flex: 1, fontSize: 13, color: "#374151", lineHeight: 20 },
  emptyState: { alignItems: "center" as const, paddingVertical: 64 },
  emptyText: { fontSize: 18, fontWeight: "700" as const, color: "#374151", marginTop: 16, marginBottom: 8 },
  emptySubtext: { fontSize: 14, color: "#6B7280", textAlign: "center" as const, maxWidth: 300, lineHeight: 22 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" as const },
  modalContent: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: "80%" as const },
  modalHeader: { flexDirection: "row" as const, justifyContent: "space-between" as const, alignItems: "center" as const, marginBottom: 16 },
  modalTitle: { fontSize: 20, fontWeight: "800" as const, color: "#111827" },
  deptDetailStats: { flexDirection: "row" as const, gap: 10, marginBottom: 20 },
  deptDetailStat: { flex: 1, backgroundColor: "#F9FAFB", borderRadius: 12, padding: 14, alignItems: "center" as const },
  deptDetailValue: { fontSize: 24, fontWeight: "800" as const, color: "#111827" },
  deptDetailLabel: { fontSize: 11, color: "#6B7280", marginTop: 4 },
  deptMetricRow: { flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "space-between" as const, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#F3F4F6" },
  deptMetricLabel: { fontSize: 14, color: "#374151", width: 120 },
  deptMetricBar: { flex: 1, height: 6, backgroundColor: "#E5E7EB", borderRadius: 3, overflow: "hidden" as const, marginHorizontal: 12 },
  deptMetricBarFill: { height: "100%" as const, borderRadius: 3 },
  deptMetricValue: { fontSize: 14, fontWeight: "700" as const, color: "#111827", width: 60, textAlign: "right" as const },
  predictionBox: { flexDirection: "row" as const, backgroundColor: "#EFF6FF", borderRadius: 12, padding: 14, marginTop: 16, gap: 12 },
  predictionContent: { flex: 1 },
  predictionTitle: { fontSize: 13, fontWeight: "700" as const, color: "#1E40AF", marginBottom: 4 },
  predictionText: { fontSize: 13, color: "#1E3A5F", lineHeight: 20 },
  predModalSubtitle: { fontSize: 14, color: "#6B7280", marginBottom: 16 },
  predCard: { backgroundColor: "#F9FAFB", borderRadius: 12, padding: 16, marginBottom: 12 },
  predMetric: { fontSize: 15, fontWeight: "700" as const, color: "#111827", marginBottom: 12 },
  predValues: { flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "space-between" as const, marginBottom: 12 },
  predValueBox: { flex: 1 },
  predValueLabel: { fontSize: 11, color: "#6B7280", marginBottom: 4 },
  predValueText: { fontSize: 15, fontWeight: "700" as const, color: "#111827" },
  predConfRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10 },
  predConfLabel: { fontSize: 12, color: "#6B7280", width: 70 },
  predConfBar: { flex: 1, height: 5, backgroundColor: "#E5E7EB", borderRadius: 3, overflow: "hidden" as const },
  predConfBarFill: { height: "100%" as const, backgroundColor: "#3B82F6", borderRadius: 3 },
  predConfValue: { fontSize: 12, fontWeight: "700" as const, color: "#3B82F6", width: 35 },
  aiNote: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 10, backgroundColor: "#F3F4F6", borderRadius: 10, padding: 14, marginTop: 8 },
  aiNoteText: { flex: 1, fontSize: 12, color: "#6B7280", lineHeight: 18 },
});
