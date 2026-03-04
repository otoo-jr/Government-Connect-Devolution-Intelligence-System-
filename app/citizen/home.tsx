import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/contexts/auth-context";
import { useLanguage } from "@/contexts/language-context";
import { useCounty } from "@/contexts/county-context";
import { useRequests } from "@/contexts/requests-context";
import { 
  Car, 
  Trash2, 
  Lightbulb, 
  ShieldAlert, 
  MessageSquare,
  FileText,
  CheckCircle,
  Clock,
  Building2,
  Droplet,
  AlertCircle,
  Heart,
  Flame,
  HardHat,
  GraduationCap
} from "lucide-react-native";
import SignLanguageHelper from "@/components/SignLanguageHelper";
import ParkingPaymentForm from "@/components/ParkingPaymentForm";
import ReportIssueForm from "@/components/ReportIssueForm";
import GenericPaymentForm from "@/components/GenericPaymentForm";

export default function CitizenHomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useLanguage();
  const { selectedCounty } = useCounty();
  const { requests, stats, isLoading, refreshRequests } = useRequests();
  const [showParkingForm, setShowParkingForm] = useState(false);
  const [showReportForm, setShowReportForm] = useState(false);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedService, setSelectedService] = useState<{
    label: string;
    intent: string;
    icon: any;
    color: string;
    type: "payment" | "report";
    fields?: any[];
  } | null>(null);

  const activeRequests = requests.filter(
    r => r.status === "open" || r.status === "in_progress" || r.status === "pending"
  );

  const resolvedRequests = requests.filter(
    r => r.status === "resolved" || r.status === "closed"
  );

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    refreshRequests();
    setTimeout(() => setRefreshing(false), 500);
  }, [refreshRequests]);

  const paymentServices = [
    {
      key: "parking",
      icon: Car,
      label: t("payParking") || "Pay Parking",
      color: "#3B82F6",
      intent: "pay_parking",
      type: "payment" as const,
    },
    {
      key: "market",
      icon: Building2,
      label: t("payMarketFee") || "Market Fee",
      color: "#10B981",
      intent: "pay_market_fee",
      type: "payment" as const,
      fields: [
        { key: "stallNumber", label: "Stall Number", placeholder: "e.g. A-123" },
        { key: "marketName", label: "Market Name", placeholder: "e.g. City Market" },
        { key: "amount", label: "Amount (KES)", placeholder: "e.g. 500", type: "number" as const },
      ],
    },
    {
      key: "license",
      icon: FileText,
      label: t("businessLicense") || "Business License",
      color: "#8B5CF6",
      intent: "business_license",
      type: "payment" as const,
      fields: [
        { key: "businessName", label: "Business Name", placeholder: "e.g. My Shop" },
        { key: "location", label: "Location", placeholder: "e.g. Westlands" },
        { key: "businessType", label: "Business Type", placeholder: "e.g. Retail" },
      ],
    },
    {
      key: "water",
      icon: Droplet,
      label: t("payWaterBill") || "Water Bill",
      color: "#06B6D4",
      intent: "pay_water_bill",
      type: "payment" as const,
      fields: [
        { key: "accountNumber", label: "Account Number", placeholder: "e.g. 123456" },
        { key: "amount", label: "Amount (KES)", placeholder: "e.g. 1500", type: "number" as const },
      ],
    },
    {
      key: "fire",
      icon: Flame,
      label: t("fireCertificate") || "Fire Certificate",
      color: "#EF4444",
      intent: "fire_certificate",
      type: "payment" as const,
      fields: [
        { key: "premisesName", label: "Premises Name", placeholder: "e.g. Building A" },
        { key: "location", label: "Location", placeholder: "e.g. CBD" },
        { key: "buildingType", label: "Building Type", placeholder: "e.g. Commercial" },
      ],
    },
    {
      key: "building",
      icon: HardHat,
      label: t("buildingPermit") || "Building Permit",
      color: "#F97316",
      intent: "building_permit",
      type: "payment" as const,
      fields: [
        { key: "plotNumber", label: "Plot Number", placeholder: "e.g. LR 209/123" },
        { key: "location", label: "Location", placeholder: "e.g. Kilimani" },
        { key: "projectType", label: "Project Type", placeholder: "e.g. Residential" },
      ],
    },
  ];

  const reportServices = [
    {
      key: "garbage",
      icon: Trash2,
      label: t("reportGarbage") || "Report Garbage",
      color: "#10B981",
      intent: "report_garbage",
      type: "report" as const,
    },
    {
      key: "light",
      icon: Lightbulb,
      label: t("reportStreetLight") || "Street Light",
      color: "#F59E0B",
      intent: "report_street_light",
      type: "report" as const,
    },
    {
      key: "road",
      icon: AlertCircle,
      label: t("reportRoadIssue") || "Road Issue",
      color: "#F97316",
      intent: "report_road",
      type: "report" as const,
    },
    {
      key: "waterIssue",
      icon: Droplet,
      label: t("reportWaterIssue") || "Water Issue",
      color: "#06B6D4",
      intent: "report_water",
      type: "report" as const,
    },
    {
      key: "health",
      icon: Heart,
      label: t("healthService") || "Health Service",
      color: "#EC4899",
      intent: "health_service",
      type: "report" as const,
    },
    {
      key: "security",
      icon: ShieldAlert,
      label: t("reportSecurityIssue") || "Security",
      color: "#EF4444",
      intent: "security_issue",
      type: "report" as const,
    },
    {
      key: "education",
      icon: GraduationCap,
      label: t("bursaryApplication") || "Bursary",
      color: "#8B5CF6",
      intent: "bursary_scholarship",
      type: "report" as const,
    },
  ];

  const handleServiceAction = (service: any) => {
    if (service.intent === "pay_parking") {
      setShowParkingForm(true);
    } else if (service.type === "payment") {
      setSelectedService(service);
      setShowPaymentForm(true);
    } else {
      setSelectedService(service);
      setShowReportForm(true);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "open":
      case "pending":
        return { bg: "#FEF3C7", text: "#92400E" };
      case "in_progress":
        return { bg: "#DBEAFE", text: "#1E40AF" };
      case "resolved":
      case "closed":
        return { bg: "#D1FAE5", text: "#065F46" };
      default:
        return { bg: "#F3F4F6", text: "#374151" };
    }
  };

  return (
    <View style={styles.wrapper}>
      <ScrollView 
        style={styles.container}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#3B82F6"]} />
        }
      >
      <View style={styles.content}>
        <View style={styles.welcomeSection}>
          <Text style={styles.welcomeText}>{t("welcome") || "Welcome to Government Connect"}</Text>
          <Text style={styles.userName}>{user?.name || "Citizen"}</Text>
          <Text style={styles.countyText}>{selectedCounty?.name || "Nairobi"}</Text>
        </View>

        <View style={styles.statsSection}>
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: "#DBEAFE" }]}>
              <FileText size={24} color="#3B82F6" />
            </View>
            <Text style={styles.statValue}>{stats.total}</Text>
            <Text style={styles.statLabel}>{t("totalRequests") || "Total Requests"}</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: "#FEF3C7" }]}>
              <Clock size={24} color="#F59E0B" />
            </View>
            <Text style={styles.statValue}>{stats.active}</Text>
            <Text style={styles.statLabel}>{t("activeRequests") || "Active"}</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: "#D1FAE5" }]}>
              <CheckCircle size={24} color="#10B981" />
            </View>
            <Text style={styles.statValue}>{stats.resolved}</Text>
            <Text style={styles.statLabel}>{t("resolvedRequests") || "Resolved"}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("paymentServices") || "Payment Services"}</Text>
          <View style={styles.actionsGrid}>
            {paymentServices.map((service) => (
              <TouchableOpacity
                key={service.key}
                style={styles.actionCard}
                onPress={() => handleServiceAction(service)}
              >
                <View style={[styles.actionIcon, { backgroundColor: `${service.color}20` }]}>
                  <service.icon size={28} color={service.color} />
                </View>
                <Text style={styles.actionLabel}>{service.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("reportIssues") || "Report Issues & Services"}</Text>
          <View style={styles.actionsGrid}>
            {reportServices.map((service) => (
              <TouchableOpacity
                key={service.key}
                style={styles.actionCard}
                onPress={() => handleServiceAction(service)}
              >
                <View style={[styles.actionIcon, { backgroundColor: `${service.color}20` }]}>
                  <service.icon size={28} color={service.color} />
                </View>
                <Text style={styles.actionLabel}>{service.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <TouchableOpacity 
          style={styles.aiChatButton}
          onPress={() => router.push("/citizen/chat" as any)}
        >
          <MessageSquare size={24} color="#FFFFFF" />
          <Text style={styles.aiChatButtonText}>{t("chatWithAI")}</Text>
        </TouchableOpacity>

        {activeRequests.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t("recentActiveRequests")}</Text>
              <TouchableOpacity onPress={() => router.push("/citizen/requests" as any)}>
                <Text style={styles.viewAllText}>{t("viewAll")}</Text>
              </TouchableOpacity>
            </View>
            {activeRequests.slice(0, 5).map((request) => {
              const statusColors = getStatusColor(request.status);
              return (
                <TouchableOpacity
                  key={request.id}
                  style={styles.requestCard}
                  onPress={() => router.push("/citizen/requests" as any)}
                >
                  <View style={styles.requestHeader}>
                    <Text style={styles.requestCase}>{request.caseNumber}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: statusColors.bg }]}>
                      <Text style={[styles.statusText, { color: statusColors.text }]}>
                        {request.status === "in_progress" ? t("inProgress") : 
                         request.status === "pending" ? t("pending") : t("open")}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.requestSummary} numberOfLines={2}>
                    {request.summary || request.title || request.intent}
                  </Text>
                  <View style={styles.requestFooter}>
                    <Text style={styles.requestDate}>
                      {new Date(request.createdAt).toLocaleDateString()}
                    </Text>
                    {request.location && (
                      <Text style={styles.requestLocation}>📍 {request.location}</Text>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {resolvedRequests.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t("recentlyResolved")}</Text>
            {resolvedRequests.slice(0, 3).map((request) => {
              const statusColors = getStatusColor(request.status);
              return (
                <View key={request.id} style={styles.requestCard}>
                  <View style={styles.requestHeader}>
                    <Text style={styles.requestCase}>{request.caseNumber}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: statusColors.bg }]}>
                      <Text style={[styles.statusText, { color: statusColors.text }]}>
                        {t("resolved")}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.requestSummary} numberOfLines={1}>
                    {request.summary || request.title}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        {requests.length === 0 && !isLoading && (
          <View style={styles.emptyState}>
            <FileText size={48} color="#D1D5DB" />
            <Text style={styles.emptyText}>{t("noRequestsYet") || "No requests yet"}</Text>
            <Text style={styles.emptySubtext}>{t("createFirstRequest") || "Create your first request using the services above or chat with our AI"}</Text>
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() => router.push("/citizen/chat" as any)}
            >
              <Text style={styles.emptyButtonText}>{t("startChatting")}</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScrollView>
    <SignLanguageHelper />

    <ParkingPaymentForm
      visible={showParkingForm}
      onClose={() => setShowParkingForm(false)}
    />

    {selectedService && selectedService.type === "payment" && "label" in selectedService && (
      <GenericPaymentForm
        visible={showPaymentForm}
        onClose={() => {
          setShowPaymentForm(false);
          setSelectedService(null);
        }}
        title={selectedService.label}
        intent={selectedService.intent}
        icon={selectedService.icon}
        color={selectedService.color}
        fields={selectedService.fields || []}
      />
    )}

    {selectedService && selectedService.type === "report" && "label" in selectedService && (
      <ReportIssueForm
        visible={showReportForm}
        onClose={() => {
          setShowReportForm(false);
          setSelectedService(null);
        }}
        title={selectedService.label}
        intent={selectedService.intent}
        icon={selectedService.icon}
        color={selectedService.color}
      />
    )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  content: {
    padding: 20,
  },
  welcomeSection: {
    marginBottom: 24,
  },
  welcomeText: {
    fontSize: 16,
    color: "#6B7280",
    marginBottom: 4,
  },
  userName: {
    fontSize: 28,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 4,
  },
  countyText: {
    fontSize: 15,
    color: "#3B82F6",
    fontWeight: "600",
  },
  statsSection: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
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
    fontSize: 24,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: "#6B7280",
    textAlign: "center",
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 16,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#3B82F6",
  },
  actionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  actionCard: {
    width: "31%",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  actionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
    textAlign: "center",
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
  },
  statusText: {
    fontSize: 11,
    fontWeight: "600",
  },
  requestSummary: {
    fontSize: 14,
    color: "#374151",
    marginBottom: 8,
    lineHeight: 20,
  },
  requestFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  requestDate: {
    fontSize: 12,
    color: "#9CA3AF",
  },
  requestLocation: {
    fontSize: 12,
    color: "#6B7280",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 48,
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
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  emptyButton: {
    backgroundColor: "#3B82F6",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  emptyButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  aiChatButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: "#3B82F6",
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 8,
    marginBottom: 24,
  },
  aiChatButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
