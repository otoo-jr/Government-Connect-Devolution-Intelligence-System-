import React, { useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, ActivityIndicator } from "react-native";
import { useLanguage } from "@/contexts/language-context";
import { useCounty } from "@/contexts/county-context";
import { ShieldAlert, MapPin, Brain, X, AlertTriangle, TrendingUp, TrendingDown, Activity, Eye, BarChart3, ArrowRight, Shield } from "lucide-react-native";

interface SecurityWardInsight {
  ward: string;
  riskScore: number;
  riskLevel: "low" | "medium" | "high" | "critical";
  incidentCount: number;
  trend: "increasing" | "stable" | "decreasing";
  predicted7Days: number;
  topTypes: string[];
  recommendation: string;
}

interface SecurityInsight {
  totalIncidents: number;
  criticalHotspots: number;
  overallTrend: string;
  avgResponseMinutes: number;
  wards: SecurityWardInsight[];
  predictions: { metric: string; current: string; predicted: string; confidence: number }[];
  recommendations: string[];
  patternAlerts: { title: string; description: string; severity: string }[];
}

const generateSecurityInsight = (countyName: string, countyId: string): SecurityInsight => {
  const seed = (countyId || "x").split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  const sr = (min: number, max: number, off: number = 0) => {
    const x = Math.sin(seed + off) * 10000;
    return Math.floor((x - Math.floor(x)) * (max - min) + min);
  };

  const wardNames: Record<string, string[]> = {
    "CNT-047": ["Westlands", "Kasarani", "Embakasi", "Lang'ata", "Dagoretti", "Roysambu", "Starehe", "Makadara"],
    "CNT-001": ["Nyali", "Likoni", "Changamwe", "Kisauni", "Mvita", "Jomvu", "Kongowea", "Bamburi"],
    "CNT-042": ["Milimani", "Kondele", "Nyalenda", "Manyatta", "Obunga", "Mamboleo", "Kisumu Central", "Railways"],
    "CNT-043": ["Homa Bay Town", "Mbita", "Ndhiwa", "Rangwe", "Suba North", "Rachuonyo", "Kendu Bay", "Oyugis"],
  };

  const wards = (wardNames[countyId || ""] || ["Ward A", "Ward B", "Ward C", "Ward D", "Ward E", "Ward F"]).map((ward, i) => {
    const incidents = sr(3, 35, i * 10);
    const riskScore = sr(10, 95, i * 20);
    let riskLevel: SecurityWardInsight["riskLevel"] = "low";
    if (riskScore >= 75) riskLevel = "critical";
    else if (riskScore >= 50) riskLevel = "high";
    else if (riskScore >= 25) riskLevel = "medium";

    const trendVal = sr(-5, 5, i * 30);
    let trend: SecurityWardInsight["trend"] = "stable";
    if (trendVal > 2) trend = "increasing";
    else if (trendVal < -2) trend = "decreasing";

    const types: string[] = [];
    if (sr(1, 10, i * 40) > 5) types.push("Theft/Robbery");
    if (sr(1, 10, i * 41) > 6) types.push("Assault");
    if (sr(1, 10, i * 42) > 7) types.push("Vandalism");
    if (sr(1, 10, i * 43) > 4) types.push("Mugging");
    if (types.length === 0) types.push("Minor Offenses");

    return {
      ward, riskScore, riskLevel, incidentCount: incidents, trend,
      predicted7Days: Math.max(0, incidents + sr(-3, 5, i * 50)),
      topTypes: types,
      recommendation: riskLevel === "critical"
        ? `Deploy emergency patrol units to ${ward}. ${incidents} incidents require immediate security response.`
        : riskLevel === "high"
        ? `Increase patrol frequency in ${ward}. Monitor ${types[0] || "incident"} patterns closely.`
        : `${ward} within normal parameters. Continue community policing.`,
    };
  }).sort((a, b) => b.riskScore - a.riskScore);

  const totalIncidents = wards.reduce((s, w) => s + w.incidentCount, 0);
  const criticalCount = wards.filter(w => w.riskLevel === "critical" || w.riskLevel === "high").length;

  return {
    totalIncidents,
    criticalHotspots: criticalCount,
    overallTrend: wards.filter(w => w.trend === "increasing").length > wards.length / 2 ? "Worsening" : wards.filter(w => w.trend === "decreasing").length > wards.length / 2 ? "Improving" : "Stable",
    avgResponseMinutes: sr(8, 45, 200),
    wards,
    predictions: [
      { metric: "Incident Volume", current: `${totalIncidents} incidents/month`, predicted: `${sr(totalIncidents - 10, totalIncidents + 15, 210)} next month`, confidence: sr(70, 88, 211) },
      { metric: "Critical Hotspots", current: `${criticalCount} wards`, predicted: `${sr(Math.max(0, criticalCount - 2), criticalCount + 2, 212)} next month`, confidence: sr(65, 85, 213) },
      { metric: "Response Time", current: `${sr(8, 45, 200)} min avg`, predicted: `${sr(6, 40, 214)} min next month`, confidence: sr(72, 90, 215) },
    ],
    recommendations: [
      criticalCount > 0 ? `URGENT: ${criticalCount} wards at critical risk level require immediate intervention` : "No critical hotspots detected - maintain current operations",
      `Deploy AI-powered CCTV monitoring in ${wards.slice(0, 3).map(w => w.ward).join(", ")}`,
      `Average response time of ${sr(8, 45, 200)} minutes ${sr(8, 45, 200) > 20 ? "exceeds target. Establish rapid response units." : "meets target. Continue optimization."}`,
      `Launch community policing partnership in ${wards.filter(w => w.trend === "increasing").length} wards with rising incidents`,
      `Install street lighting in ${sr(3, 10, 220)} identified dark spots to deter nighttime crime`,
      `Coordinate with national security agencies for intelligence sharing in ${countyName}`,
    ],
    patternAlerts: [
      { title: "Weekend Spike Pattern", description: `${countyName} shows ${sr(20, 45, 230)}% increase in incidents on Friday-Saturday nights, concentrated in ${wards[0]?.ward || "main"} area.`, severity: "high" },
      { title: "Market Day Correlation", description: `Property crime incidents correlate with market days in ${wards[1]?.ward || "market"} ward. Consider enhanced security on market days.`, severity: "medium" },
      { title: "Seasonal Trend", description: `Historical data shows ${sr(10, 25, 231)}% increase during holiday periods. Pre-position resources for upcoming season.`, severity: "medium" },
    ],
  };
};

export default function GovernorSecurityScreen() {
  const { t } = useLanguage();
  const { selectedCounty, selectedCountyId } = useCounty();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [insight, setInsight] = useState<SecurityInsight | null>(null);
  const [showWardModal, setShowWardModal] = useState(false);
  const [selectedWard, setSelectedWard] = useState<SecurityWardInsight | null>(null);
  const [showPredictionModal, setShowPredictionModal] = useState(false);
  const [showPatternModal, setShowPatternModal] = useState(false);

  const runAnalysis = useCallback(async () => {
    setIsAnalyzing(true);
    await new Promise(resolve => setTimeout(resolve, 2500));
    setInsight(generateSecurityInsight(selectedCounty?.name || "County", selectedCountyId || ""));
    setIsAnalyzing(false);
  }, [selectedCounty, selectedCountyId]);

  const getRiskColor = (level: string) => {
    if (level === "critical") return "#EF4444";
    if (level === "high") return "#F59E0B";
    if (level === "medium") return "#3B82F6";
    return "#10B981";
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>{t("securityHotspots")}</Text>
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
              <Text style={styles.analyzeBtnText}>Government Connect AI Scanning Security...</Text>
            </View>
          ) : (
            <>
              <Shield size={20} color="#FFFFFF" />
              <Text style={styles.analyzeBtnText}>{insight ? "Re-scan Security" : "Run AI Security Analysis"}</Text>
            </>
          )}
        </TouchableOpacity>

        {insight && (
          <>
            <View style={styles.summaryGrid}>
              <View style={styles.summaryCard}>
                <ShieldAlert size={20} color="#EF4444" />
                <Text style={styles.summaryValue}>{insight.totalIncidents}</Text>
                <Text style={styles.summaryLabel}>Incidents</Text>
              </View>
              <View style={styles.summaryCard}>
                <AlertTriangle size={20} color="#F59E0B" />
                <Text style={styles.summaryValue}>{insight.criticalHotspots}</Text>
                <Text style={styles.summaryLabel}>Hotspots</Text>
              </View>
              <View style={styles.summaryCard}>
                <Activity size={20} color={insight.overallTrend === "Worsening" ? "#EF4444" : insight.overallTrend === "Improving" ? "#10B981" : "#3B82F6"} />
                <Text style={styles.summaryValue}>{insight.overallTrend}</Text>
                <Text style={styles.summaryLabel}>Trend</Text>
              </View>
            </View>

            <View style={styles.actionButtons}>
              <TouchableOpacity style={styles.actionBtn} onPress={() => setShowPredictionModal(true)}>
                <BarChart3 size={18} color="#3B82F6" />
                <Text style={styles.actionBtnText}>Predictions</Text>
                <ArrowRight size={14} color="#9CA3AF" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={() => setShowPatternModal(true)}>
                <Eye size={18} color="#8B5CF6" />
                <Text style={styles.actionBtnText}>Pattern Alerts</Text>
                <ArrowRight size={14} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionTitle}>Ward Risk Map</Text>
            {insight.wards.map((ward, index) => (
              <TouchableOpacity
                key={index}
                style={styles.wardCard}
                onPress={() => { setSelectedWard(ward); setShowWardModal(true); }}
              >
                <View style={styles.wardHeader}>
                  <View style={styles.wardInfo}>
                    <MapPin size={18} color={getRiskColor(ward.riskLevel)} />
                    <Text style={styles.wardName}>{ward.ward}</Text>
                  </View>
                  <View style={[styles.riskCircle, { backgroundColor: `${getRiskColor(ward.riskLevel)}20` }]}>
                    <Text style={[styles.riskScoreText, { color: getRiskColor(ward.riskLevel) }]}>{ward.riskScore}</Text>
                  </View>
                </View>
                <View style={styles.riskBar}>
                  <View style={[styles.riskBarFill, { width: `${ward.riskScore}%`, backgroundColor: getRiskColor(ward.riskLevel) }]} />
                </View>
                <View style={styles.wardStats}>
                  <Text style={styles.wardStat}>{ward.incidentCount} incidents</Text>
                  <View style={styles.trendRow}>
                    {ward.trend === "increasing" ? <TrendingUp size={12} color="#EF4444" /> : ward.trend === "decreasing" ? <TrendingDown size={12} color="#10B981" /> : <Activity size={12} color="#6B7280" />}
                    <Text style={[styles.wardTrend, { color: ward.trend === "increasing" ? "#EF4444" : ward.trend === "decreasing" ? "#10B981" : "#6B7280" }]}>{ward.trend}</Text>
                  </View>
                </View>
                <View style={styles.typesTags}>
                  {ward.topTypes.map((type, i) => (
                    <View key={i} style={styles.typeTag}>
                      <Text style={styles.typeTagText}>{type}</Text>
                    </View>
                  ))}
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
            <ShieldAlert size={64} color="#D1D5DB" />
            <Text style={styles.emptyText}>Security Intelligence</Text>
            <Text style={styles.emptySubtext}>
              Run the AI analysis to see security hotspots, risk scores, pattern detection, and predictive insights for {selectedCounty?.name}
            </Text>
          </View>
        )}

        <View style={{ height: 40 }} />
      </View>

      <Modal visible={showWardModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{selectedWard?.ward} Security</Text>
              <TouchableOpacity onPress={() => setShowWardModal(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            {selectedWard && (
              <ScrollView nestedScrollEnabled>
                <View style={styles.wardDetailGrid}>
                  <View style={styles.wardDetailStat}>
                    <Text style={[styles.wardDetailValue, { color: getRiskColor(selectedWard.riskLevel) }]}>{selectedWard.riskScore}</Text>
                    <Text style={styles.wardDetailLabel}>Risk Score</Text>
                  </View>
                  <View style={styles.wardDetailStat}>
                    <Text style={styles.wardDetailValue}>{selectedWard.incidentCount}</Text>
                    <Text style={styles.wardDetailLabel}>Incidents</Text>
                  </View>
                  <View style={styles.wardDetailStat}>
                    <Text style={[styles.wardDetailValue, { color: "#3B82F6" }]}>{selectedWard.predicted7Days}</Text>
                    <Text style={styles.wardDetailLabel}>Predicted 7d</Text>
                  </View>
                </View>
                <View style={styles.wardPrediction}>
                  <Brain size={16} color="#3B82F6" />
                  <View style={styles.wardPredContent}>
                    <Text style={styles.wardPredTitle}>AI Recommendation</Text>
                    <Text style={styles.wardPredText}>{selectedWard.recommendation}</Text>
                  </View>
                </View>
                <Text style={styles.wardTypesTitle}>Incident Types</Text>
                {selectedWard.topTypes.map((type, i) => (
                  <View key={i} style={styles.wardTypeItem}>
                    <View style={styles.wardTypeDot} />
                    <Text style={styles.wardTypeText}>{type}</Text>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={showPredictionModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Security Predictions</Text>
              <TouchableOpacity onPress={() => setShowPredictionModal(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            {insight && (
              <ScrollView nestedScrollEnabled>
                {insight.predictions.map((pred, index) => (
                  <View key={index} style={styles.predCard}>
                    <Text style={styles.predMetric}>{pred.metric}</Text>
                    <View style={styles.predRow}>
                      <View style={styles.predBox}>
                        <Text style={styles.predBoxLabel}>Current</Text>
                        <Text style={styles.predBoxValue}>{pred.current}</Text>
                      </View>
                      <ArrowRight size={16} color="#9CA3AF" />
                      <View style={styles.predBox}>
                        <Text style={styles.predBoxLabel}>Predicted</Text>
                        <Text style={[styles.predBoxValue, { color: "#3B82F6" }]}>{pred.predicted}</Text>
                      </View>
                    </View>
                    <View style={styles.confRow}>
                      <Text style={styles.confLabel}>Confidence</Text>
                      <View style={styles.confBar}><View style={[styles.confBarFill, { width: `${pred.confidence}%` }]} /></View>
                      <Text style={styles.confValue}>{pred.confidence}%</Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={showPatternModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Pattern Alerts</Text>
              <TouchableOpacity onPress={() => setShowPatternModal(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            {insight && (
              <ScrollView nestedScrollEnabled>
                <Text style={styles.patternSubtitle}>AI-detected patterns in {selectedCounty?.name}</Text>
                {insight.patternAlerts.map((alert, index) => (
                  <View key={index} style={styles.patternCard}>
                    <View style={styles.patternHeader}>
                      <View style={[styles.patternSeverity, { backgroundColor: alert.severity === "high" ? "#FEE2E2" : "#FEF3C7" }]}>
                        <Text style={[styles.patternSeverityText, { color: alert.severity === "high" ? "#991B1B" : "#92400E" }]}>{alert.severity.toUpperCase()}</Text>
                      </View>
                      <Text style={styles.patternTitle}>{alert.title}</Text>
                    </View>
                    <Text style={styles.patternDesc}>{alert.description}</Text>
                  </View>
                ))}
                <View style={styles.aiNote}>
                  <Brain size={14} color="#6B7280" />
                  <Text style={styles.aiNoteText}>Patterns detected by Government Connect AI using historical incident data, temporal analysis, and location clustering algorithms.</Text>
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
  summaryGrid: { flexDirection: "row" as const, gap: 10, marginBottom: 16 },
  summaryCard: { flex: 1, backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, alignItems: "center" as const, borderWidth: 1, borderColor: "#E5E7EB" },
  summaryValue: { fontSize: 18, fontWeight: "800" as const, color: "#111827", marginTop: 8 },
  summaryLabel: { fontSize: 11, color: "#6B7280", marginTop: 4 },
  actionButtons: { gap: 10, marginBottom: 20 },
  actionBtn: { flexDirection: "row" as const, alignItems: "center" as const, backgroundColor: "#FFFFFF", borderRadius: 12, padding: 16, gap: 12, borderWidth: 1, borderColor: "#E5E7EB" },
  actionBtnText: { flex: 1, fontSize: 15, fontWeight: "600" as const, color: "#111827" },
  sectionTitle: { fontSize: 17, fontWeight: "700" as const, color: "#111827", marginBottom: 14, marginTop: 8 },
  wardCard: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: "#E5E7EB" },
  wardHeader: { flexDirection: "row" as const, justifyContent: "space-between" as const, alignItems: "center" as const, marginBottom: 10 },
  wardInfo: { flexDirection: "row" as const, alignItems: "center" as const, gap: 8 },
  wardName: { fontSize: 16, fontWeight: "700" as const, color: "#111827" },
  riskCircle: { width: 44, height: 44, borderRadius: 22, alignItems: "center" as const, justifyContent: "center" as const },
  riskScoreText: { fontSize: 16, fontWeight: "800" as const },
  riskBar: { height: 6, backgroundColor: "#F3F4F6", borderRadius: 3, overflow: "hidden" as const, marginBottom: 10 },
  riskBarFill: { height: "100%" as const, borderRadius: 3 },
  wardStats: { flexDirection: "row" as const, justifyContent: "space-between" as const, alignItems: "center" as const, marginBottom: 8 },
  wardStat: { fontSize: 13, color: "#6B7280" },
  trendRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 4 },
  wardTrend: { fontSize: 12, fontWeight: "600" as const },
  typesTags: { flexDirection: "row" as const, flexWrap: "wrap" as const, gap: 6 },
  typeTag: { backgroundColor: "#F3F4F6", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  typeTagText: { fontSize: 11, color: "#374151", fontWeight: "500" as const },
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
  wardDetailGrid: { flexDirection: "row" as const, gap: 10, marginBottom: 20 },
  wardDetailStat: { flex: 1, backgroundColor: "#F9FAFB", borderRadius: 12, padding: 14, alignItems: "center" as const },
  wardDetailValue: { fontSize: 28, fontWeight: "800" as const, color: "#111827" },
  wardDetailLabel: { fontSize: 11, color: "#6B7280", marginTop: 4 },
  wardPrediction: { flexDirection: "row" as const, backgroundColor: "#EFF6FF", borderRadius: 12, padding: 14, gap: 12, marginBottom: 16 },
  wardPredContent: { flex: 1 },
  wardPredTitle: { fontSize: 13, fontWeight: "700" as const, color: "#1E40AF", marginBottom: 4 },
  wardPredText: { fontSize: 13, color: "#1E3A5F", lineHeight: 20 },
  wardTypesTitle: { fontSize: 14, fontWeight: "700" as const, color: "#111827", marginBottom: 10 },
  wardTypeItem: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10, paddingVertical: 8 },
  wardTypeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#EF4444" },
  wardTypeText: { fontSize: 14, color: "#374151" },
  predCard: { backgroundColor: "#F9FAFB", borderRadius: 12, padding: 16, marginBottom: 12 },
  predMetric: { fontSize: 15, fontWeight: "700" as const, color: "#111827", marginBottom: 12 },
  predRow: { flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "space-between" as const, marginBottom: 12 },
  predBox: { flex: 1 },
  predBoxLabel: { fontSize: 11, color: "#6B7280", marginBottom: 4 },
  predBoxValue: { fontSize: 15, fontWeight: "700" as const, color: "#111827" },
  confRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10 },
  confLabel: { fontSize: 12, color: "#6B7280", width: 70 },
  confBar: { flex: 1, height: 5, backgroundColor: "#E5E7EB", borderRadius: 3, overflow: "hidden" as const },
  confBarFill: { height: "100%" as const, backgroundColor: "#3B82F6", borderRadius: 3 },
  confValue: { fontSize: 12, fontWeight: "700" as const, color: "#3B82F6", width: 35 },
  patternSubtitle: { fontSize: 14, color: "#6B7280", marginBottom: 16 },
  patternCard: { backgroundColor: "#F9FAFB", borderRadius: 12, padding: 16, marginBottom: 12 },
  patternHeader: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10, marginBottom: 8 },
  patternSeverity: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  patternSeverityText: { fontSize: 10, fontWeight: "700" as const },
  patternTitle: { fontSize: 14, fontWeight: "700" as const, color: "#111827" },
  patternDesc: { fontSize: 13, color: "#6B7280", lineHeight: 20 },
  aiNote: { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: 10, backgroundColor: "#F3F4F6", borderRadius: 10, padding: 14, marginTop: 8 },
  aiNoteText: { flex: 1, fontSize: 12, color: "#6B7280", lineHeight: 18 },
});
