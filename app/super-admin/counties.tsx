import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, RefreshControl } from "react-native";
import { useLanguage } from "@/contexts/language-context";
import { TrendingUp, TrendingDown } from "lucide-react-native";

const MOCK_COUNTIES = [
  { id: "001", name: "Nairobi", region: "Central", total: 5420, open: 342, resolved: 5078 },
  { id: "002", name: "Mombasa", region: "Coast", total: 3210, open: 189, resolved: 3021 },
  { id: "003", name: "Kisumu", region: "Western", total: 2890, open: 156, resolved: 2734 },
  { id: "004", name: "Nakuru", region: "Rift Valley", total: 2650, open: 201, resolved: 2449 },
  { id: "005", name: "Kiambu", region: "Central", total: 2480, open: 167, resolved: 2313 },
  { id: "006", name: "Machakos", region: "Eastern", total: 1890, open: 98, resolved: 1792 },
  { id: "007", name: "Kajiado", region: "Rift Valley", total: 1750, open: 123, resolved: 1627 },
  { id: "008", name: "Nyeri", region: "Central", total: 1620, open: 87, resolved: 1533 },
  { id: "009", name: "Kilifi", region: "Coast", total: 1540, open: 112, resolved: 1428 },
  { id: "010", name: "Kakamega", region: "Western", total: 1480, open: 95, resolved: 1385 },
  { id: "011", name: "Uasin Gishu", region: "Rift Valley", total: 1350, open: 78, resolved: 1272 },
  { id: "012", name: "Meru", region: "Eastern", total: 1280, open: 89, resolved: 1191 },
  { id: "013", name: "Bungoma", region: "Western", total: 1190, open: 67, resolved: 1123 },
  { id: "014", name: "Trans Nzoia", region: "Rift Valley", total: 1050, open: 54, resolved: 996 },
  { id: "015", name: "Kwale", region: "Coast", total: 980, open: 45, resolved: 935 },
];

export default function SuperAdminCountiesScreen() {
  const { t } = useLanguage();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1500);
  };

  const countyComparison = MOCK_COUNTIES.map(county => ({
    ...county,
    resolutionRate: county.total > 0 ? (county.resolved / county.total) * 100 : 0,
  })).sort((a, b) => b.total - a.total);

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>{t("countyComparison")}</Text>
          <Text style={styles.subtitle}>Performance Across All 47 Counties</Text>
        </View>

        {countyComparison.map((county, index) => (
          <View key={county.id} style={styles.countyCard}>
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.countyName}>{county.name}</Text>
                <Text style={styles.countyRegion}>{county.region} Region</Text>
              </View>
              <View style={styles.resolutionBadge}>
                {county.resolutionRate >= 50 ? (
                  <TrendingUp size={16} color="#10B981" />
                ) : (
                  <TrendingDown size={16} color="#EF4444" />
                )}
                <Text style={[
                  styles.resolutionRate,
                  { color: county.resolutionRate >= 50 ? "#10B981" : "#EF4444" }
                ]}>
                  {county.resolutionRate.toFixed(0)}%
                </Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.stat}>
                <Text style={styles.statValue}>{county.total}</Text>
                <Text style={styles.statLabel}>Total</Text>
              </View>
              <View style={styles.stat}>
                <Text style={[styles.statValue, { color: "#F59E0B" }]}>{county.open}</Text>
                <Text style={styles.statLabel}>Open</Text>
              </View>
              <View style={styles.stat}>
                <Text style={[styles.statValue, { color: "#10B981" }]}>{county.resolved}</Text>
                <Text style={styles.statLabel}>Resolved</Text>
              </View>
            </View>

            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressBarFill,
                  { width: `${county.resolutionRate}%` }
                ]}
              />
            </View>
          </View>
        ))}
        <View style={{ height: 40 }} />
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
  countyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  countyName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 4,
  },
  countyRegion: {
    fontSize: 13,
    color: "#6B7280",
  },
  resolutionBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#F9FAFB",
  },
  resolutionRate: {
    fontSize: 14,
    fontWeight: "700",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#F3F4F6",
  },
  stat: {
    alignItems: "center",
  },
  statValue: {
    fontSize: 20,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: "#6B7280",
  },
  progressBar: {
    height: 8,
    backgroundColor: "#F3F4F6",
    borderRadius: 4,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#3B82F6",
    borderRadius: 4,
  },
});
