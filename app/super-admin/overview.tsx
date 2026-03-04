import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Modal, ActivityIndicator } from "react-native";
import { FileText, Users, Shield, TrendingUp, Building2, CheckCircle, Clock, AlertTriangle, Stethoscope, Construction, Droplets, Trash2, Zap, X, ChevronRight, Brain } from "lucide-react-native";
import { useLanguage } from "@/contexts/language-context";

const MOCK_COUNTIES = [
  { id: "001", name: "Nairobi", region: "Central" },
  { id: "002", name: "Mombasa", region: "Coast" },
  { id: "003", name: "Kisumu", region: "Western" },
  { id: "004", name: "Nakuru", region: "Rift Valley" },
  { id: "005", name: "Eldoret", region: "Rift Valley" },
  { id: "006", name: "Machakos", region: "Eastern" },
  { id: "007", name: "Nyeri", region: "Central" },
  { id: "008", name: "Kiambu", region: "Central" },
  { id: "009", name: "Kakamega", region: "Western" },
  { id: "010", name: "Kilifi", region: "Coast" },
];

const MOCK_STATS = {
  totalCounties: 47,
  activeStaff: 1250,
  totalRequests: 45678,
  activeRequests: 892,
  resolvedRequests: 44786,
  pendingApprovals: 156,
  systemUptime: "99.9%",
  avgResponseTime: "2.4 hrs",
};

const ALL_47_COUNTIES = [
  "Nairobi", "Mombasa", "Kisumu", "Nakuru", "Uasin Gishu", "Kiambu", "Machakos", "Kajiado",
  "Nyeri", "Meru", "Kilifi", "Kakamega", "Bungoma", "Trans Nzoia", "Kericho", "Bomet",
  "Nandi", "Baringo", "Laikipia", "Narok", "Turkana", "West Pokot", "Samburu", "Elgeyo Marakwet",
  "Kisii", "Nyamira", "Migori", "Homa Bay", "Siaya", "Vihiga", "Busia", "Embu", "Tharaka Nithi",
  "Kitui", "Makueni", "Isiolo", "Marsabit", "Mandera", "Wajir", "Garissa", "Tana River",
  "Lamu", "Taita Taveta", "Kwale", "Muranga", "Kirinyaga", "Nyandarua"
];

const SECTOR_DATA = {
  health: {
    name: "Health",
    icon: Stethoscope,
    color: "#EF4444",
    national: { total: 1245, resolved: 987, pending: 258 },
    counties: ALL_47_COUNTIES.map(c => ({ name: c, issues: Math.floor(Math.random() * 50) + 10, resolved: Math.floor(Math.random() * 40) + 5 })),
  },
  roads: {
    name: "Roads",
    icon: Construction,
    color: "#F59E0B",
    national: { total: 2134, resolved: 1456, pending: 678 },
    counties: ALL_47_COUNTIES.map(c => ({ name: c, issues: Math.floor(Math.random() * 80) + 20, resolved: Math.floor(Math.random() * 60) + 10 })),
  },
  water: {
    name: "Water",
    icon: Droplets,
    color: "#3B82F6",
    national: { total: 1567, resolved: 1234, pending: 333 },
    counties: ALL_47_COUNTIES.map(c => ({ name: c, issues: Math.floor(Math.random() * 60) + 15, resolved: Math.floor(Math.random() * 50) + 8 })),
  },
  garbage: {
    name: "Garbage",
    icon: Trash2,
    color: "#10B981",
    national: { total: 3421, resolved: 2890, pending: 531 },
    counties: ALL_47_COUNTIES.map(c => ({ name: c, issues: Math.floor(Math.random() * 100) + 30, resolved: Math.floor(Math.random() * 80) + 20 })),
  },
  electricity: {
    name: "Electricity",
    icon: Zap,
    color: "#8B5CF6",
    national: { total: 892, resolved: 756, pending: 136 },
    counties: ALL_47_COUNTIES.map(c => ({ name: c, issues: Math.floor(Math.random() * 30) + 5, resolved: Math.floor(Math.random() * 25) + 3 })),
  },
};

export default function SuperAdminOverviewScreen() {
  const { t } = useLanguage();
  const [refreshing, setRefreshing] = useState(false);
  const [showSectorModal, setShowSectorModal] = useState(false);
  const [selectedSector, setSelectedSector] = useState<keyof typeof SECTOR_DATA | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [generatedSectorReport, setGeneratedSectorReport] = useState<string | null>(null);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1500);
  };

  const countyRequestCounts = MOCK_COUNTIES.map((county, index) => ({
    county: county.name,
    count: Math.floor(Math.random() * 500) + 100,
    region: county.region,
  })).sort((a, b) => b.count - a.count);

  const handleSectorPress = (sector: keyof typeof SECTOR_DATA) => {
    setSelectedSector(sector);
    setShowSectorModal(true);
  };

  const getSectorSummary = (sector: keyof typeof SECTOR_DATA) => {
    const data = SECTOR_DATA[sector];
    const worstCounties = [...data.counties].sort((a, b) => (b.issues - b.resolved) - (a.issues - a.resolved)).slice(0, 5);
    return { ...data, worstCounties };
  };

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.content}>
        {/* Hero Stats */}
        <View style={styles.heroCard}>
          <View style={styles.heroIcon}>
            <Building2 size={32} color="#FFFFFF" />
          </View>
          <Text style={styles.heroValue}>{MOCK_STATS.totalCounties}</Text>
          <Text style={styles.heroLabel}>{t("activeCounties")}</Text>
          <Text style={styles.heroSubtext}>{t("republicOfKenya")}</Text>
        </View>

        {/* Quick Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: "#DBEAFE" }]}>
              <FileText size={22} color="#3B82F6" />
            </View>
            <Text style={styles.statValue}>{MOCK_STATS.totalRequests.toLocaleString()}</Text>
            <Text style={styles.statLabel}>{t("totalRequests")}</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: "#FEF3C7" }]}>
              <Clock size={22} color="#F59E0B" />
            </View>
            <Text style={styles.statValue}>{MOCK_STATS.activeRequests}</Text>
            <Text style={styles.statLabel}>{t("active")}</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: "#D1FAE5" }]}>
              <CheckCircle size={22} color="#10B981" />
            </View>
            <Text style={styles.statValue}>{MOCK_STATS.resolvedRequests.toLocaleString()}</Text>
            <Text style={styles.statLabel}>{t("resolved")}</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: "#EDE9FE" }]}>
              <Users size={22} color="#8B5CF6" />
            </View>
            <Text style={styles.statValue}>{MOCK_STATS.activeStaff.toLocaleString()}</Text>
            <Text style={styles.statLabel}>{t("staff")}</Text>
          </View>
        </View>

        {/* System Health */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("systemHealth")}</Text>
          <View style={styles.healthCard}>
            <View style={styles.healthRow}>
              <View style={styles.healthItem}>
                <View style={styles.healthDot} />
                <Text style={styles.healthLabel}>{t("systemUptime")}</Text>
              </View>
              <Text style={styles.healthValue}>{MOCK_STATS.systemUptime}</Text>
            </View>
            <View style={styles.healthRow}>
              <View style={styles.healthItem}>
                <View style={[styles.healthDot, { backgroundColor: "#3B82F6" }]} />
                <Text style={styles.healthLabel}>{t("avgResponseTime")}</Text>
              </View>
              <Text style={styles.healthValue}>{MOCK_STATS.avgResponseTime}</Text>
            </View>
            <View style={styles.healthRow}>
              <View style={styles.healthItem}>
                <View style={[styles.healthDot, { backgroundColor: "#F59E0B" }]} />
                <Text style={styles.healthLabel}>{t("pendingApprovals")}</Text>
              </View>
              <Text style={styles.healthValue}>{MOCK_STATS.pendingApprovals}</Text>
            </View>
          </View>
        </View>

        {/* Top Counties */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("topCountiesByActivity")}</Text>
          {countyRequestCounts.slice(0, 10).map((item, index) => (
            <View key={index} style={styles.countyCard}>
              <View style={[
                styles.countyRank,
                index === 0 && { backgroundColor: "#F59E0B" },
                index === 1 && { backgroundColor: "#9CA3AF" },
                index === 2 && { backgroundColor: "#CD7F32" },
              ]}>
                <Text style={styles.rankNumber}>{index + 1}</Text>
              </View>
              <View style={styles.countyInfo}>
                <Text style={styles.countyName}>{item.county}</Text>
                <Text style={styles.countyRegion}>{item.region}</Text>
                <View style={styles.countyBar}>
                  <View 
                    style={[
                      styles.countyBarFill,
                      { width: `${(item.count / (countyRequestCounts[0]?.count || 1)) * 100}%` }
                    ]}
                  />
                </View>
              </View>
              <Text style={styles.countyCount}>{item.count}</Text>
            </View>
          ))}
        </View>

        {/* Sector Reports */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("nationalSectorReports")}</Text>
          <Text style={styles.sectionSubtitle}>{t("issuesAcrossCounties")}</Text>
          {Object.entries(SECTOR_DATA).map(([key, sector]) => (
            <TouchableOpacity 
              key={key} 
              style={styles.sectorRow}
              onPress={() => handleSectorPress(key as keyof typeof SECTOR_DATA)}
            >
              <View style={[styles.sectorIcon, { backgroundColor: `${sector.color}15` }]}>
                <sector.icon size={22} color={sector.color} />
              </View>
              <View style={styles.sectorInfo}>
                <Text style={styles.sectorName}>{sector.name}</Text>
                <View style={styles.sectorStats}>
                  <Text style={styles.sectorTotal}>{sector.national.total} {t("issues")}</Text>
                  <Text style={styles.sectorPending}>{sector.national.pending} {t("pending")}</Text>
                </View>
                <View style={styles.sectorBar}>
                  <View style={[styles.sectorBarFill, { width: `${(sector.national.resolved / sector.national.total) * 100}%`, backgroundColor: sector.color }]} />
                </View>
              </View>
              <ChevronRight size={20} color="#9CA3AF" />
            </TouchableOpacity>
          ))}
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("quickActions")}</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity style={styles.actionCard}>
              <Shield size={24} color="#EF4444" />
              <Text style={styles.actionLabel}>{t("securityAlerts")}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionCard}>
              <AlertTriangle size={24} color="#F59E0B" />
              <Text style={styles.actionLabel}>{t("anomalyDetection")}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionCard}>
              <TrendingUp size={24} color="#10B981" />
              <Text style={styles.actionLabel}>{t("analytics")}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionCard}>
              <Users size={24} color="#8B5CF6" />
              <Text style={styles.actionLabel}>{t("staffManagement")}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </View>

      <Modal visible={showSectorModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedSector && (
              <>
                <View style={styles.modalHeader}>
                  <View style={styles.modalTitleRow}>
                    {React.createElement(SECTOR_DATA[selectedSector].icon, { size: 24, color: SECTOR_DATA[selectedSector].color })}
                    <Text style={styles.modalTitle}>{SECTOR_DATA[selectedSector].name} {t("sectorReports")}</Text>
                  </View>
                  <TouchableOpacity onPress={() => setShowSectorModal(false)}>
                    <X size={24} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                <View style={styles.nationalStats}>
                  <View style={styles.nationalStatBox}>
                    <Text style={styles.nationalStatValue}>{SECTOR_DATA[selectedSector].national.total}</Text>
                    <Text style={styles.nationalStatLabel}>{t("totalIssues")}</Text>
                  </View>
                  <View style={styles.nationalStatBox}>
                    <Text style={[styles.nationalStatValue, { color: "#10B981" }]}>{SECTOR_DATA[selectedSector].national.resolved}</Text>
                    <Text style={styles.nationalStatLabel}>{t("resolved")}</Text>
                  </View>
                  <View style={styles.nationalStatBox}>
                    <Text style={[styles.nationalStatValue, { color: "#F59E0B" }]}>{SECTOR_DATA[selectedSector].national.pending}</Text>
                    <Text style={styles.nationalStatLabel}>{t("pending")}</Text>
                  </View>
                </View>

                <Text style={styles.worstTitle}>{t("countiesNeedingAttention")}</Text>
                <ScrollView style={styles.countyList} nestedScrollEnabled>
                  {getSectorSummary(selectedSector).worstCounties.map((county, index) => (
                    <View key={county.name} style={styles.countyItem}>
                      <View style={[styles.countyRankSmall, index < 3 && { backgroundColor: "#EF4444" }]}>
                        <Text style={styles.countyRankText}>{index + 1}</Text>
                      </View>
                      <View style={styles.countyDetails}>
                        <Text style={styles.countyNameSmall}>{county.name}</Text>
                        <Text style={styles.countyIssueCount}>{county.issues - county.resolved} {t("unresolved")}</Text>
                      </View>
                      <Text style={styles.countyTotal}>{county.issues} {t("total")}</Text>
                    </View>
                  ))}
                </ScrollView>

                {isGeneratingReport && (
                  <View style={styles.generatingBox}>
                    <ActivityIndicator color="#3B82F6" size="small" />
                    <Text style={styles.generatingText}>{t("aiGeneratingReport")}</Text>
                  </View>
                )}

                {generatedSectorReport && !isGeneratingReport && (
                  <ScrollView style={styles.reportScroll} nestedScrollEnabled>
                    <Text style={styles.reportText}>{generatedSectorReport}</Text>
                  </ScrollView>
                )}

                <TouchableOpacity
                  style={[styles.generateButton, isGeneratingReport && styles.generateButtonDisabled]}
                  onPress={async () => {
                    if (!selectedSector) return;
                    setIsGeneratingReport(true);
                    setGeneratedSectorReport(null);
                    await new Promise(resolve => setTimeout(resolve, 2500));
                    const data = SECTOR_DATA[selectedSector];
                    const worst = getSectorSummary(selectedSector).worstCounties;
                    const resRate = Math.round((data.national.resolved / data.national.total) * 100);
                    const report = `\u{1F4CB} GOVERNMENT CONNECT AI REPORT\n${'\u2501'.repeat(35)}\n\n\u{1F1F0}\u{1F1EA} NATIONAL ${data.name.toUpperCase()} SECTOR ANALYSIS\nGenerated: ${new Date().toLocaleString()}\nCoverage: All 47 Counties\n\n${'\u2550'.repeat(35)}\nEXECUTIVE SUMMARY\n${'\u2550'.repeat(35)}\n\n\u2705 Total Issues: ${data.national.total.toLocaleString()}\n\u2705 Resolved: ${data.national.resolved.toLocaleString()} (${resRate}%)\n\u23F3 Pending: ${data.national.pending.toLocaleString()}\n\n${'\u2550'.repeat(35)}\nCRITICAL COUNTIES\n${'\u2550'.repeat(35)}\n\n${worst.map((c, i) => `${i + 1}. ${c.name}: ${c.issues - c.resolved} unresolved (${c.issues} total)`).join('\n')}\n\n${'\u2550'.repeat(35)}\nAI FINDINGS\n${'\u2550'.repeat(35)}\n\n1. Resolution rate at ${resRate}% nationally - ${resRate < 70 ? 'BELOW TARGET. Immediate intervention needed.' : resRate < 85 ? 'approaching target but improvement needed.' : 'meeting national targets.'}\n\n2. ${worst[0]?.name || 'Top county'} has the highest unresolved case count. Deploy additional resources.\n\n3. ${data.national.pending} pending cases at risk of SLA breach within 7 days.\n\n4. Pattern detected: ${data.name} issues correlate with seasonal factors. Prepare surge capacity.\n\n${'\u2550'.repeat(35)}\nFORECAST\n${'\u2550'.repeat(35)}\n\nProjected ${Math.floor(Math.random() * 15 + 5)}% ${Math.random() > 0.5 ? 'increase' : 'decrease'} in ${data.name.toLowerCase()} cases over next 30 days.\n\nConfidence: ${Math.floor(Math.random() * 15 + 72)}%\n\n${'\u2550'.repeat(35)}\nRECOMMENDATIONS\n${'\u2550'.repeat(35)}\n\n1. Allocate KES ${Math.floor(Math.random() * 90 + 10)}M emergency fund for ${data.name.toLowerCase()} sector\n2. Deploy ${Math.floor(Math.random() * 40 + 20)} additional staff to critical counties\n3. Implement AI-driven early warning for ${data.name.toLowerCase()} demand spikes\n4. Schedule monthly cross-county review with sector heads\n5. Launch citizen feedback program for ${data.name.toLowerCase()} services\n\n\u2705 Report generated by Government Connect AI`;
                    setGeneratedSectorReport(report);
                    setIsGeneratingReport(false);
                  }}
                  disabled={isGeneratingReport}
                >
                  {isGeneratingReport ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Brain size={18} color="#FFFFFF" />
                  )}
                  <Text style={styles.generateButtonText}>{generatedSectorReport ? t('regenerateReport') : t('generateFullReport')}</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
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
  heroCard: {
    backgroundColor: "#1E3A5F",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    marginBottom: 16,
  },
  heroIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  heroValue: {
    fontSize: 56,
    fontWeight: "800" as const,
    color: "#FFFFFF",
    marginBottom: 4,
  },
  heroLabel: {
    fontSize: 18,
    fontWeight: "600" as const,
    color: "#FFFFFF",
    marginBottom: 4,
  },
  heroSubtext: {
    fontSize: 13,
    color: "rgba(255,255,255,0.7)",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 20,
  },
  statCard: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
  },
  statIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  statValue: {
    fontSize: 22,
    fontWeight: "800" as const,
    color: "#111827",
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    color: "#6B7280",
    textAlign: "center",
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700" as const,
    color: "#111827",
    marginBottom: 12,
  },
  healthCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
  },
  healthRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  healthItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  healthDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#10B981",
  },
  healthLabel: {
    fontSize: 14,
    color: "#374151",
  },
  healthValue: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: "#111827",
  },
  countyCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    gap: 12,
  },
  countyRank: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#3B82F6",
    alignItems: "center",
    justifyContent: "center",
  },
  rankNumber: {
    fontSize: 13,
    fontWeight: "800" as const,
    color: "#FFFFFF",
  },
  countyInfo: {
    flex: 1,
  },
  countyName: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: "#111827",
    marginBottom: 2,
  },
  countyRegion: {
    fontSize: 11,
    color: "#6B7280",
    marginBottom: 6,
  },
  countyBar: {
    height: 5,
    backgroundColor: "#F3F4F6",
    borderRadius: 3,
    overflow: "hidden",
  },
  countyBarFill: {
    height: "100%",
    backgroundColor: "#3B82F6",
    borderRadius: 3,
  },
  countyCount: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: "#3B82F6",
  },
  actionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  actionCard: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    gap: 8,
  },
  actionLabel: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: "#374151",
    textAlign: "center" as const,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: -8,
    marginBottom: 12,
  },
  sectorRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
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
    marginBottom: 4,
  },
  sectorStats: {
    flexDirection: "row" as const,
    gap: 12,
    marginBottom: 6,
  },
  sectorTotal: {
    fontSize: 12,
    color: "#6B7280",
  },
  sectorPending: {
    fontSize: 12,
    color: "#F59E0B",
    fontWeight: "600" as const,
  },
  sectorBar: {
    height: 4,
    backgroundColor: "#E5E7EB",
    borderRadius: 2,
    overflow: "hidden" as const,
  },
  sectorBarFill: {
    height: "100%" as const,
    borderRadius: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end" as const,
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: "80%" as const,
  },
  modalHeader: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    marginBottom: 20,
  },
  modalTitleRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "800" as const,
    color: "#111827",
  },
  nationalStats: {
    flexDirection: "row" as const,
    gap: 10,
    marginBottom: 20,
  },
  nationalStatBox: {
    flex: 1,
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 14,
    alignItems: "center" as const,
  },
  nationalStatValue: {
    fontSize: 24,
    fontWeight: "800" as const,
    color: "#111827",
  },
  nationalStatLabel: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 4,
  },
  worstTitle: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: "#111827",
    marginBottom: 12,
  },
  countyList: {
    maxHeight: 200,
    marginBottom: 16,
  },
  countyItem: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
    gap: 10,
  },
  countyRankSmall: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#3B82F6",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  countyRankText: {
    fontSize: 11,
    fontWeight: "700" as const,
    color: "#FFFFFF",
  },
  countyDetails: {
    flex: 1,
  },
  countyNameSmall: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: "#111827",
  },
  countyIssueCount: {
    fontSize: 11,
    color: "#EF4444",
  },
  countyTotal: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: "#6B7280",
  },
  generateButton: {
    flexDirection: "row" as const,
    backgroundColor: "#1E3A5F",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 8,
  },
  generateButtonText: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: "#FFFFFF",
  },
  generateButtonDisabled: {
    backgroundColor: "#3B82F6",
  },
  generatingBox: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 10,
    paddingVertical: 20,
  },
  generatingText: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: "#3B82F6",
  },
  reportScroll: {
    maxHeight: 250,
    backgroundColor: "#F3F4F6",
    borderRadius: 10,
    padding: 14,
    marginBottom: 16,
  },
  reportText: {
    fontSize: 12,
    fontFamily: "monospace" as const,
    color: "#1F2937",
    lineHeight: 18,
  },
});
