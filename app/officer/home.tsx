import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput, Alert, RefreshControl, ActivityIndicator } from "react-native";
import { useAuth } from "@/contexts/auth-context";
import { useLanguage } from "@/contexts/language-context";
import { useRequests } from "@/contexts/requests-context";
import { smsService, maskPhoneNumber } from "@/lib/africas-talking";
import { 
  FileText, 
  Clock, 
  CheckCircle, 
  Send, 
  X,
  Phone,
  MapPin,
  AlertTriangle,
  Calendar,
  BarChart3,
  MessageSquare,
  ClipboardList
} from "lucide-react-native";

export default function OfficerHomeScreen() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { requests, updateRequest, refreshRequests } = useRequests();
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [comment, setComment] = useState("");
  const [smsText, setSmsText] = useState("");
  const [showSmsModal, setShowSmsModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleData, setScheduleData] = useState({ date: "", time: "", notes: "" });
  const [refreshing, setRefreshing] = useState(false);
  const [sendingSMS, setSendingSMS] = useState(false);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    refreshRequests();
    setTimeout(() => setRefreshing(false), 500);
  }, [refreshRequests]);

  const handleUpdateStatus = async (status: "open" | "in_progress" | "resolved" | "escalated" | "closed") => {
    if (!selectedRequest) return;
    
    try {
      await updateRequest(selectedRequest.id, { status });
      Alert.alert(t("success"), t("requestStatusUpdated"));
      setSelectedRequest(null);
      setComment("");
    } catch {
      Alert.alert(t("error"), t("failedUpdateStatus"));
    }
  };

  const handleSendSMS = async () => {
    if (!smsText.trim()) {
      Alert.alert(t("error"), t("enterSmsMessage"));
      return;
    }

    if (!selectedRequest?.citizenPhone) {
      Alert.alert(t("error"), t("noPhoneAvailable"));
      return;
    }

    setSendingSMS(true);
    try {
      console.log("[Officer] Sending SMS to:", selectedRequest.citizenPhone);
      const result = await smsService.sendCustomSMS(selectedRequest.citizenPhone, smsText);
      
      if (result.success) {
        Alert.alert(
          t("success") || "Success", 
          `${t("smsSentTo")} ${maskPhoneNumber(selectedRequest.citizenPhone)}`,
          [{ text: "OK" }]
        );
        setShowSmsModal(false);
        setSmsText("");
      } else {
        Alert.alert(t("error") || "Error", result.message || "Failed to send SMS");
      }
    } catch (error) {
      console.error("[Officer] SMS Error:", error);
      Alert.alert(t("error"), t("failedSendSms"));
    } finally {
      setSendingSMS(false);
    }
  };

  const handleScheduleVisit = () => {
    if (!scheduleData.date || !scheduleData.time) {
      Alert.alert(t("error"), t("selectDateTime"));
      return;
    }
    
    Alert.alert(t("success"), `${t("siteVisitScheduled")}\n\n${t("date")}: ${scheduleData.date}\n${t("time")}: ${scheduleData.time}\n${t("caseNumber")}: ${selectedRequest?.caseNumber}`);
    setShowScheduleModal(false);
    setScheduleData({ date: "", time: "", notes: "" });
  };

  const openRequests = requests.filter(r => r.status === "open" || r.status === "pending");
  const inProgressRequests = requests.filter(r => r.status === "in_progress");
  const resolvedToday = requests.filter(r => {
    const today = new Date();
    const created = new Date(r.createdAt);
    return (r.status === "resolved" || r.status === "closed") && created.toDateString() === today.toDateString();
  });
  const urgentRequests = requests.filter(r => r.priority === "high" || r.priority === "urgent" || r.priority === "emergency");

  const quickActions = [
    {
      id: "daily-tasks",
      title: t("myTasks"),
      count: openRequests.length + inProgressRequests.length,
      icon: ClipboardList,
      color: "#3B82F6",
    },
    {
      id: "in-progress",
      title: t("inProgress"),
      count: inProgressRequests.length,
      icon: Clock,
      color: "#F59E0B",
    },
    {
      id: "resolved",
      title: t("resolvedToday"),
      count: resolvedToday.length,
      icon: CheckCircle,
      color: "#10B981",
    },
    {
      id: "urgent",
      title: t("urgent"),
      count: urgentRequests.length,
      icon: AlertTriangle,
      color: "#EF4444",
    },
  ];

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#3B82F6"]} />
      }
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.greeting}>{t("welcome")}, {user?.name || t("officerRole")}</Text>
          <Text style={styles.subtitle}>{t("fieldOfficerDashboard")}</Text>
        </View>

        <View style={styles.quickStatsGrid}>
          {quickActions.map((action) => (
            <View key={action.id} style={styles.quickStatCard}>
              <View style={[styles.quickStatIcon, { backgroundColor: `${action.color}15` }]}>
                <action.icon size={20} color={action.color} />
              </View>
              <Text style={styles.quickStatValue}>{action.count}</Text>
              <Text style={styles.quickStatLabel}>{action.title}</Text>
            </View>
          ))}
        </View>

        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={[styles.actionBtn, styles.actionBtnPrimary]}
            onPress={() => Alert.alert("Daily Report", `Today's Summary:\n\nAssigned: ${openRequests.length + inProgressRequests.length}\nCompleted: ${resolvedToday.length}\nPending: ${openRequests.length}\n\nKeep up the good work!`)}
          >
            <BarChart3 size={20} color="#FFFFFF" />
            <Text style={styles.actionBtnTextWhite}>{t("dailyReport")}</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.actionBtn, styles.actionBtnSecondary]}
            onPress={() => Alert.alert("Check In", "Location check-in recorded!\n\nTime: " + new Date().toLocaleTimeString() + "\nStatus: Active")}
          >
            <MapPin size={20} color="#3B82F6" />
            <Text style={styles.actionBtnText}>{t("checkIn")}</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>{t("inbox") || "Inbox"} ({requests.length})</Text>

        {requests.length === 0 ? (
          <View style={styles.emptyState}>
            <FileText size={64} color="#D1D5DB" />
            <Text style={styles.emptyText}>{t("noData") || "No Data"}</Text>
            <Text style={styles.emptySubtext}>{t("noRequestsAssigned")}</Text>
          </View>
        ) : (
          requests.map((request) => (
            <TouchableOpacity
              key={request.id}
              style={[
                styles.requestCard,
                (request.priority === "high" || request.priority === "urgent" || request.priority === "emergency") && styles.requestCardUrgent
              ]}
              onPress={() => setSelectedRequest(request)}
            >
              <View style={styles.requestHeader}>
                <View style={styles.requestHeaderLeft}>
                  <Text style={styles.caseNumber}>{request.caseNumber}</Text>
                  {(request.priority === "high" || request.priority === "urgent" || request.priority === "emergency") && (
                    <AlertTriangle size={14} color="#EF4444" />
                  )}
                </View>
                <View style={[
                  styles.statusBadge,
                  (request.status === "open" || request.status === "pending") && styles.statusOpen,
                  request.status === "in_progress" && styles.statusInProgress,
                  (request.status === "resolved" || request.status === "closed") && styles.statusResolved,
                ]}>
                  <Text style={styles.statusText}>
                    {request.status === "in_progress" ? t("inProgress") : 
                     request.status === "pending" ? t("pending") : 
                     request.status === "resolved" ? t("resolved") :
                     request.status === "closed" ? t("closed") : t("open")}
                  </Text>
                </View>
              </View>
              <Text style={styles.summary} numberOfLines={2}>{request.summary || request.title}</Text>
              <View style={styles.requestMeta}>
                <View style={styles.metaItem}>
                  <MapPin size={12} color="#9CA3AF" />
                  <Text style={styles.metaText}>{request.locationText || request.location || t("noLocation")}</Text>
                </View>
                <Text style={styles.date}>{new Date(request.createdAt).toLocaleDateString()}</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>

      <Modal visible={!!selectedRequest} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{selectedRequest?.caseNumber}</Text>
                <TouchableOpacity onPress={() => setSelectedRequest(null)}>
                  <X size={24} color="#6B7280" />
                </TouchableOpacity>
              </View>
              
              <Text style={styles.modalSummary}>{selectedRequest?.summary || selectedRequest?.title}</Text>
              
              <View style={styles.detailRow}>
                <MapPin size={16} color="#6B7280" />
                <Text style={styles.detailText}>{selectedRequest?.locationText || selectedRequest?.location || t("noLocation")}</Text>
              </View>
              
              <View style={styles.detailRow}>
                <Phone size={16} color="#6B7280" />
                <Text style={styles.detailText}>{selectedRequest?.citizenPhone ? maskPhoneNumber(selectedRequest.citizenPhone) : t("noPhone")}</Text>
              </View>
              
              <View style={styles.modalSection}>
                <Text style={styles.modalLabel}>{t("updateStatus")}</Text>
                <View style={styles.statusButtons}>
                  <TouchableOpacity
                    style={[styles.statusButton, styles.statusButtonInProgress]}
                    onPress={() => handleUpdateStatus("in_progress")}
                  >
                    <Clock size={16} color="#FFFFFF" />
                    <Text style={styles.statusButtonText}>{t("inProgress")}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.statusButton, styles.statusButtonResolved]}
                    onPress={() => handleUpdateStatus("resolved")}
                  >
                    <CheckCircle size={16} color="#FFFFFF" />
                    <Text style={styles.statusButtonText}>{t("resolved")}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.modalSection}>
                <Text style={styles.modalLabel}>{t("addNotes")}</Text>
                <TextInput
                  style={styles.commentInput}
                  placeholder={t("addInternalNotes")}
                  value={comment}
                  onChangeText={setComment}
                  multiline
                />
              </View>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => setShowSmsModal(true)}
                >
                  <MessageSquare size={18} color="#8B5CF6" />
                  <Text style={styles.actionButtonText}>{t("smsCitizen")}</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => setShowScheduleModal(true)}
                >
                  <Calendar size={18} color="#10B981" />
                  <Text style={styles.actionButtonText}>{t("scheduleVisit")}</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.callButton}
                onPress={() => Alert.alert("Calling", `Calling ${selectedRequest?.citizenPhone ? maskPhoneNumber(selectedRequest.citizenPhone) : 'unknown'}...`)}
              >
                <Phone size={20} color="#FFFFFF" />
                <Text style={styles.callButtonText}>{t("callCitizen")}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setSelectedRequest(null)}
              >
                <Text style={styles.closeButtonText}>{t("close") || "Close"}</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={showSmsModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.smsModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t("sendSMS") || "Send SMS"}</Text>
              <TouchableOpacity onPress={() => { setShowSmsModal(false); setSmsText(""); }}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.smsPhone}>To: {selectedRequest?.citizenPhone ? maskPhoneNumber(selectedRequest.citizenPhone) : t("noPhone")}</Text>
            <TextInput
              style={styles.smsInput}
              placeholder={t("typeYourMessage")}
              value={smsText}
              onChangeText={setSmsText}
              multiline
              maxLength={160}
            />
            <Text style={styles.smsCounter}>{smsText.length}/160</Text>
            <TouchableOpacity 
              style={[styles.smsSendButton, sendingSMS && styles.smsSendButtonDisabled]} 
              onPress={handleSendSMS}
              disabled={sendingSMS}
            >
              {sendingSMS ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Send size={18} color="#FFFFFF" />
              )}
              <Text style={styles.smsSendText}>{sendingSMS ? t("sending") : t("send")}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showScheduleModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.smsModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t("scheduleSiteVisit")}</Text>
              <TouchableOpacity onPress={() => setShowScheduleModal(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("date")}</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., 2024-02-15"
                value={scheduleData.date}
                onChangeText={(text) => setScheduleData(prev => ({ ...prev, date: text }))}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("time")}</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., 10:00 AM"
                value={scheduleData.time}
                onChangeText={(text) => setScheduleData(prev => ({ ...prev, time: text }))}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("notes")}</Text>
              <TextInput
                style={[styles.input, { minHeight: 80 }]}
                placeholder={t("anyAdditionalNotes")}
                value={scheduleData.notes}
                onChangeText={(text) => setScheduleData(prev => ({ ...prev, notes: text }))}
                multiline
              />
            </View>
            <TouchableOpacity style={styles.smsSendButton} onPress={handleScheduleVisit}>
              <Calendar size={18} color="#FFFFFF" />
              <Text style={styles.smsSendText}>{t("scheduleVisit")}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  greeting: {
    fontSize: 24,
    fontWeight: "800" as const,
    color: "#111827",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    color: "#6B7280",
  },
  quickStatsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 20,
  },
  quickStatCard: {
    width: "47%",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  quickStatIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  quickStatValue: {
    fontSize: 28,
    fontWeight: "800" as const,
    color: "#111827",
  },
  quickStatLabel: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 2,
  },
  actionButtons: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 10,
  },
  actionBtnPrimary: {
    backgroundColor: "#3B82F6",
  },
  actionBtnSecondary: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D1D5DB",
  },
  actionBtnTextWhite: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: "#FFFFFF",
  },
  actionBtnText: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: "#3B82F6",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: "#111827",
    marginBottom: 16,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600" as const,
    color: "#374151",
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#9CA3AF",
    marginTop: 4,
  },
  requestCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  requestCardUrgent: {
    borderLeftWidth: 4,
    borderLeftColor: "#EF4444",
  },
  requestHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  requestHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  caseNumber: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: "#3B82F6",
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusOpen: {
    backgroundColor: "#FEF3C7",
  },
  statusInProgress: {
    backgroundColor: "#DBEAFE",
  },
  statusResolved: {
    backgroundColor: "#D1FAE5",
  },
  statusText: {
    fontSize: 11,
    fontWeight: "600" as const,
    color: "#374151",
  },
  summary: {
    fontSize: 14,
    color: "#374151",
    marginBottom: 8,
    lineHeight: 20,
  },
  requestMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: "#9CA3AF",
  },
  date: {
    fontSize: 12,
    color: "#9CA3AF",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: "85%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "800" as const,
    color: "#111827",
  },
  modalSummary: {
    fontSize: 15,
    color: "#374151",
    lineHeight: 22,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  detailText: {
    fontSize: 14,
    color: "#6B7280",
  },
  modalSection: {
    marginTop: 20,
    marginBottom: 8,
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: "#374151",
    marginBottom: 12,
  },
  statusButtons: {
    flexDirection: "row",
    gap: 12,
  },
  statusButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 8,
  },
  statusButtonInProgress: {
    backgroundColor: "#3B82F6",
  },
  statusButtonResolved: {
    backgroundColor: "#10B981",
  },
  statusButtonText: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: "#FFFFFF",
  },
  commentInput: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    minHeight: 80,
    textAlignVertical: "top",
  },
  actionRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: "#F3F4F6",
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: "#374151",
  },
  callButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#10B981",
    paddingVertical: 14,
    borderRadius: 8,
    marginTop: 16,
  },
  callButtonText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: "#FFFFFF",
  },
  closeButton: {
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 8,
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: "#6B7280",
  },
  smsModalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
  },
  smsPhone: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 16,
  },
  smsInput: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    minHeight: 120,
    textAlignVertical: "top",
    marginBottom: 8,
  },
  smsCounter: {
    fontSize: 12,
    color: "#9CA3AF",
    textAlign: "right",
    marginBottom: 16,
  },
  smsSendButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#3B82F6",
    paddingVertical: 14,
    borderRadius: 8,
  },
  smsSendText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: "#FFFFFF",
  },
  smsSendButtonDisabled: {
    backgroundColor: "#93C5FD",
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: "#374151",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
  },
});
