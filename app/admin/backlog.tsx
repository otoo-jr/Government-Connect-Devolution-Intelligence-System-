import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/contexts/language-context";
import { useCounty } from "@/contexts/county-context";
import { api } from "@/lib/trpc";
import { AlertTriangle, Clock } from "lucide-react-native";

export default function AdminBacklogScreen() {
  const { t } = useLanguage();
  const { selectedCounty, selectedCountyId } = useCounty();

  const backlogQuery = useQuery({
    queryKey: ["backlog", selectedCountyId],
    queryFn: () => api.anomalyDetection.detectBacklog({ countyId: selectedCountyId }),
  });

  interface BacklogDept {
    department: string;
    risk_level: string;
    open_requests: number;
    avg_age_hours: number;
    breach_rate_percent: number;
    oldest_case_hours: number;
  }

  const anomalies = (backlogQuery.data?.anomalies || backlogQuery.data?.departments || []) as BacklogDept[];

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case "critical": return "#EF4444";
      case "high": return "#F59E0B";
      case "medium": return "#3B82F6";
      default: return "#6B7280";
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>{t("slaBacklog")}</Text>
          <Text style={styles.subtitle}>{selectedCounty?.name}</Text>
        </View>

        {anomalies.length === 0 ? (
          <View style={styles.emptyState}>
            <AlertTriangle size={64} color="#D1D5DB" />
            <Text style={styles.emptyText}>No Backlog Issues</Text>
            <Text style={styles.emptySubtext}>
              All departments are operating within SLA targets
            </Text>
          </View>
        ) : (
          anomalies.map((dept: BacklogDept, index: number) => {
            const riskColor = getRiskColor(dept.risk_level);
            return (
              <View key={index} style={styles.anomalyCard}>
                <View style={styles.anomalyHeader}>
                  <Text style={styles.departmentName}>{dept.department}</Text>
                  <View style={[styles.riskBadge, { backgroundColor: `${riskColor}20` }]}>
                    <AlertTriangle size={14} color={riskColor} />
                    <Text style={[styles.riskText, { color: riskColor }]}>
                      {dept.risk_level.toUpperCase()}
                    </Text>
                  </View>
                </View>

                <View style={styles.statsRow}>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{dept.open_requests}</Text>
                    <Text style={styles.statLabel}>Open Cases</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{(dept.avg_age_hours / 24).toFixed(1)}</Text>
                    <Text style={styles.statLabel}>Avg Age (days)</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: "#EF4444" }]}>
                      {dept.breach_rate_percent.toFixed(0)}%
                    </Text>
                    <Text style={styles.statLabel}>SLA Breach</Text>
                  </View>
                </View>

                {dept.oldest_case_hours > 0 && (
                  <View style={styles.oldestCase}>
                    <Clock size={16} color="#6B7280" />
                    <Text style={styles.oldestCaseText}>
                      Oldest case: {Math.round(dept.oldest_case_hours / 24)} days old
                    </Text>
                  </View>
                )}
              </View>
            );
          })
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
  anomalyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  anomalyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  departmentName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  riskBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  riskText: {
    fontSize: 12,
    fontWeight: "700",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#F3F4F6",
  },
  statItem: {
    alignItems: "center",
  },
  statValue: {
    fontSize: 24,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: "#6B7280",
  },
  oldestCase: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  oldestCaseText: {
    fontSize: 13,
    color: "#6B7280",
  },
});
