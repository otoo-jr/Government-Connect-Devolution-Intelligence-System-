import React from "react";
import { View, Text, StyleSheet, ScrollView, RefreshControl } from "react-native";
import { useAuth } from "@/contexts/auth-context";
import { useLanguage } from "@/contexts/language-context";
import { useRequests } from "@/contexts/requests-context";
import { FileText, Clock, CheckCircle, AlertCircle } from "lucide-react-native";

export default function CitizenRequestsScreen() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { requests, isLoading, refreshRequests } = useRequests();
  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    refreshRequests();
    setTimeout(() => setRefreshing(false), 500);
  }, [refreshRequests]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "open":
      case "pending":
        return "#F59E0B";
      case "in_progress":
        return "#3B82F6";
      case "resolved":
      case "closed":
        return "#10B981";
      case "escalated":
        return "#EF4444";
      default:
        return "#6B7280";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "open":
      case "pending":
        return Clock;
      case "in_progress":
        return Clock;
      case "resolved":
      case "closed":
        return CheckCircle;
      case "escalated":
        return AlertCircle;
      default:
        return FileText;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "open":
        return "Open";
      case "pending":
        return "Pending";
      case "in_progress":
        return "In Progress";
      case "resolved":
        return "Resolved";
      case "closed":
        return "Closed";
      case "escalated":
        return "Escalated";
      default:
        return status;
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>{t("loading") || "Loading..."}</Text>
      </View>
    );
  }

  const userRequests = user?.id 
    ? requests.filter(r => r.citizenId === user.id)
    : requests;

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#3B82F6"]} />
      }
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>{t("myRequests") || "My Requests"}</Text>
          <Text style={styles.subtitle}>
            {userRequests.length} {userRequests.length === 1 ? "request" : "requests"}
          </Text>
        </View>

        {userRequests.length === 0 ? (
          <View style={styles.emptyState}>
            <FileText size={64} color="#D1D5DB" />
            <Text style={styles.emptyText}>{t("noRequestsYet") || "No requests yet"}</Text>
            <Text style={styles.emptySubtext}>{t("createFirstRequest") || "Use the home screen to create your first request"}</Text>
          </View>
        ) : (
          userRequests.map((request) => {
            const StatusIcon = getStatusIcon(request.status);
            const statusColor = getStatusColor(request.status);

            return (
              <View key={request.id} style={styles.requestCard}>
                <View style={styles.requestHeader}>
                  <View style={styles.requestHeaderLeft}>
                    <Text style={styles.caseNumber}>{request.caseNumber}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: `${statusColor}20` }]}>
                      <StatusIcon size={14} color={statusColor} />
                      <Text style={[styles.statusText, { color: statusColor }]}>
                        {getStatusLabel(request.status)}
                      </Text>
                    </View>
                  </View>
                  <View style={[
                    styles.priorityBadge, 
                    (request.priority === "high" || request.priority === "urgent" || request.priority === "emergency") && styles.priorityHigh
                  ]}>
                    <Text style={styles.priorityText}>{request.priority}</Text>
                  </View>
                </View>

                <Text style={styles.summary}>{request.summary || request.title || request.intent}</Text>

                {request.description && (
                  <Text style={styles.description} numberOfLines={2}>{request.description}</Text>
                )}

                <View style={styles.requestMeta}>
                  <Text style={styles.metaItem}>
                    {request.category || request.intent}
                  </Text>
                  <Text style={styles.metaItem}>
                    {new Date(request.createdAt).toLocaleDateString()}
                  </Text>
                </View>

                {(request.locationText || request.location) && (
                  <Text style={styles.location}>📍 {request.locationText || request.location}</Text>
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
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: 16,
    color: "#6B7280",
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
    paddingHorizontal: 20,
  },
  requestCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  requestHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  requestHeaderLeft: {
    flex: 1,
    gap: 8,
  },
  caseNumber: {
    fontSize: 16,
    fontWeight: "700",
    color: "#3B82F6",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
    alignSelf: "flex-start",
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  priorityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: "#F3F4F6",
  },
  priorityHigh: {
    backgroundColor: "#FEE2E2",
  },
  priorityText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#374151",
    textTransform: "capitalize" as const,
  },
  summary: {
    fontSize: 15,
    fontWeight: "600",
    color: "#374151",
    lineHeight: 22,
    marginBottom: 4,
  },
  description: {
    fontSize: 14,
    color: "#6B7280",
    lineHeight: 20,
    marginBottom: 12,
  },
  requestMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  metaItem: {
    fontSize: 13,
    color: "#6B7280",
    textTransform: "capitalize" as const,
  },
  location: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 8,
  },
});
