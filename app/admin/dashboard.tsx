import React from "react";
import { View, Text, StyleSheet, ScrollView, RefreshControl } from "react-native";
import { useLanguage } from "@/contexts/language-context";
import { useCounty } from "@/contexts/county-context";
import { useRequests } from "@/contexts/requests-context";
import { FileText, Clock, CheckCircle, TrendingUp, AlertTriangle } from "lucide-react-native";

export default function AdminDashboardScreen() {
  const { t } = useLanguage();
  const { selectedCounty } = useCounty();
  const { requests, stats, refreshRequests } = useRequests();
  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    refreshRequests();
    setTimeout(() => setRefreshing(false), 500);
  }, [refreshRequests]);

  const openRequests = requests.filter(r => r.status === "open" || r.status === "pending");
  const inProgressRequests = requests.filter(r => r.status === "in_progress");
  const resolvedRequests = requests.filter(r => r.status === "resolved" || r.status === "closed");
  const urgentRequests = requests.filter(r => r.priority === "high" || r.priority === "urgent" || r.priority === "emergency");

  const categoryStats = React.useMemo(() => {
    const categories: Record<string, { total: number; open: number }> = {};
    
    requests.forEach(req => {
      const cat = req.category || "general";
      if (!categories[cat]) {
        categories[cat] = { total: 0, open: 0 };
      }
      categories[cat].total++;
      if (req.status === "open" || req.status === "pending") {
        categories[cat].open++;
      }
    });

    return Object.entries(categories).map(([category, data]) => ({
      category: category.charAt(0).toUpperCase() + category.slice(1),
      ...data,
    })).sort((a, b) => b.total - a.total);
  }, [requests]);

  const recentRequests = requests.slice(0, 5);

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#3B82F6"]} />
      }
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>{selectedCounty?.name || t("county")} {t("dashboard")}</Text>
          <Text style={styles.subtitle}>{t("realTimeAnalytics")}</Text>
        </View>

        <View style={styles.statsGrid}>
          <View style={[styles.statCard, styles.statCardLarge]}>
            <View style={[styles.statIcon, { backgroundColor: "#DBEAFE" }]}>
              <FileText size={32} color="#3B82F6" />
            </View>
            <Text style={styles.statValueLarge}>{stats.total}</Text>
            <Text style={styles.statLabel}>{t("totalRequests") || "Total Requests"}</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: "#FEF3C7" }]}>
              <Clock size={24} color="#F59E0B" />
            </View>
            <Text style={styles.statValue}>{openRequests.length}</Text>
            <Text style={styles.statLabel}>{t("open") || "Open"}</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: "#DBEAFE" }]}>
              <TrendingUp size={24} color="#3B82F6" />
            </View>
            <Text style={styles.statValue}>{inProgressRequests.length}</Text>
            <Text style={styles.statLabel}>{t("inProgress") || "In Progress"}</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: "#D1FAE5" }]}>
              <CheckCircle size={24} color="#10B981" />
            </View>
            <Text style={styles.statValue}>{resolvedRequests.length}</Text>
            <Text style={styles.statLabel}>{t("resolved") || "Resolved"}</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: "#FEE2E2" }]}>
              <AlertTriangle size={24} color="#EF4444" />
            </View>
            <Text style={styles.statValue}>{urgentRequests.length}</Text>
            <Text style={styles.statLabel}>{t("urgent")}</Text>
          </View>
        </View>

        {categoryStats.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t("requestsByCategory")}</Text>
            {categoryStats.map((cat, index) => (
              <View key={index} style={styles.departmentCard}>
                <Text style={styles.departmentName}>{cat.category}</Text>
                <View style={styles.departmentBar}>
                  <View 
                    style={[
                      styles.departmentBarFill, 
                      { width: stats.total > 0 ? `${(cat.total / stats.total) * 100}%` : "0%" }
                    ]} 
                  />
                </View>
                <View style={styles.departmentStats}>
                  <Text style={styles.departmentStat}>Total: {cat.total}</Text>
                  <Text style={styles.departmentStat}>Open: {cat.open}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {recentRequests.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t("recentRequests")}</Text>
            {recentRequests.map((request) => (
              <View key={request.id} style={styles.requestCard}>
                <View style={styles.requestHeader}>
                  <Text style={styles.requestCase}>{request.caseNumber}</Text>
                  <View style={[
                    styles.statusBadge,
                    (request.status === "open" || request.status === "pending") && { backgroundColor: "#FEF3C7" },
                    request.status === "in_progress" && { backgroundColor: "#DBEAFE" },
                    (request.status === "resolved" || request.status === "closed") && { backgroundColor: "#D1FAE5" },
                  ]}>
                    <Text style={styles.statusText}>
                      {request.status === "in_progress" ? t("inProgress") : 
                       request.status === "pending" ? t("pending") : 
                       request.status === "resolved" ? t("resolved") :
                       request.status === "closed" ? t("closed") : t("open")}
                    </Text>
                  </View>
                </View>
                <Text style={styles.requestSummary} numberOfLines={1}>
                  {request.summary || request.title || request.intent}
                </Text>
                <Text style={styles.requestDate}>
                  {new Date(request.createdAt).toLocaleDateString()} • {request.category || "general"}
                </Text>
              </View>
            ))}
          </View>
        )}

        {stats.total === 0 && (
          <View style={styles.emptyState}>
            <FileText size={64} color="#D1D5DB" />
            <Text style={styles.emptyText}>{t("noData") || "No Data"}</Text>
            <Text style={styles.emptySubtext}>
              {t("noRequestsRecorded")} {selectedCounty?.name || t("county")}
            </Text>
            <Text style={styles.emptyHint}>
              {t("citizensCanSubmit")}
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  content: {
    padding: 20,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    color: "#6B7280",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 32,
  },
  statCard: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  statCardLarge: {
    width: "100%",
  },
  statIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  statValue: {
    fontSize: 32,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 4,
  },
  statValueLarge: {
    fontSize: 48,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 13,
    color: "#6B7280",
    textAlign: "center",
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 16,
  },
  departmentCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  departmentName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 12,
    textTransform: "capitalize" as const,
  },
  departmentBar: {
    height: 8,
    backgroundColor: "#F3F4F6",
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 8,
  },
  departmentBarFill: {
    height: "100%",
    backgroundColor: "#3B82F6",
    borderRadius: 4,
  },
  departmentStats: {
    flexDirection: "row",
    gap: 16,
  },
  departmentStat: {
    fontSize: 13,
    color: "#6B7280",
  },
  requestCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  requestHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  requestCase: {
    fontSize: 14,
    fontWeight: "700",
    color: "#3B82F6",
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: "#F3F4F6",
  },
  statusText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#374151",
  },
  requestSummary: {
    fontSize: 14,
    color: "#374151",
    marginBottom: 4,
  },
  requestDate: {
    fontSize: 12,
    color: "#9CA3AF",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#374151",
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
  },
  emptyHint: {
    fontSize: 13,
    color: "#9CA3AF",
    textAlign: "center",
    marginTop: 8,
  },
});
