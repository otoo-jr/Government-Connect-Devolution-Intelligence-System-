import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/contexts/language-context";
import { useCounty } from "@/contexts/county-context";
import { api } from "@/lib/trpc";
import { FileText } from "lucide-react-native";

export default function CitizenCountyScreen() {
  const { t } = useLanguage();
  const { selectedCounty, selectedCountyId } = useCounty();

  const requestsQuery = useQuery({
    queryKey: ["requests", selectedCountyId],
    queryFn: () => api.requests.list({ countyId: selectedCountyId }),
  });

  const analyticsQuery = useQuery({
    queryKey: ["analytics", selectedCountyId],
    queryFn: () => api.analytics.getCountyStats({ countyId: selectedCountyId }),
  });

  interface RequestItem { status: string }
  const requestsData = requestsQuery.data;
  const requests = (requestsData?.requests || []) as RequestItem[];
  const totalRequests = requestsData?.total ?? requests.length;
  const openRequests = requests.filter((r: RequestItem) => r.status === "open").length;
  const inProgressRequests = requests.filter((r: RequestItem) => r.status === "in_progress").length;
  const resolvedRequests = requests.filter((r: RequestItem) => r.status === "resolved").length;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>{selectedCounty?.name}</Text>
          <Text style={styles.subtitle}>{selectedCounty?.region} Region</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("requests")} Overview</Text>
          
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <View style={[styles.statIcon, { backgroundColor: "#DBEAFE" }]}>
                <FileText size={24} color="#3B82F6" />
              </View>
              <Text style={styles.statValue}>{totalRequests}</Text>
              <Text style={styles.statLabel}>{t("totalRequests")}</Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statValue}>{openRequests}</Text>
              <Text style={styles.statLabel}>{t("open")}</Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statValue}>{inProgressRequests}</Text>
              <Text style={styles.statLabel}>{t("inProgress")}</Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statValue}>{resolvedRequests}</Text>
              <Text style={styles.statLabel}>{t("resolved")}</Text>
            </View>
          </View>
        </View>

        {analyticsQuery.data?.requests?.by_department && analyticsQuery.data.requests.by_department.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Top Departments</Text>
            {analyticsQuery.data.requests.by_department.slice(0, 5).map((dept: { department: string; total: number; open: number }, index: number) => (
              <View key={index} style={styles.departmentCard}>
                <Text style={styles.departmentName}>{dept.department}</Text>
                <View style={styles.departmentStats}>
                  <Text style={styles.departmentTotal}>{dept.total} requests</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {totalRequests === 0 && (
          <View style={styles.emptyState}>
            <FileText size={64} color="#D1D5DB" />
            <Text style={styles.emptyText}>{t("noData")}</Text>
            <Text style={styles.emptySubtext}>
              No requests have been recorded for {selectedCounty?.name} yet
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
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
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
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  statValue: {
    fontSize: 28,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    color: "#6B7280",
    textAlign: "center",
  },
  departmentCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  departmentName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 8,
  },
  departmentStats: {
    flexDirection: "row",
    gap: 16,
  },
  departmentTotal: {
    fontSize: 14,
    color: "#6B7280",
  },
  departmentOpen: {
    fontSize: 14,
    color: "#F59E0B",
    fontWeight: "600",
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
});
