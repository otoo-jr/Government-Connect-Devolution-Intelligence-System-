import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Modal, Alert, ScrollView } from "react-native";
import { X, LucideIcon, CheckCircle } from "lucide-react-native";
import { useAuth } from "@/contexts/auth-context";
import { useCounty } from "@/contexts/county-context";
import { useLanguage } from "@/contexts/language-context";
import { useRequests } from "@/contexts/requests-context";

interface ReportIssueFormProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  intent: string;
  icon: LucideIcon;
  color: string;
}

export default function ReportIssueForm({ visible, onClose, title, intent, icon: Icon, color }: ReportIssueFormProps) {
  const { user } = useAuth();
  const { selectedCounty } = useCounty();
  const { t } = useLanguage();
  const { addRequest } = useRequests();
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [urgency, setUrgency] = useState<"low" | "normal" | "high">("normal");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [caseNumber, setCaseNumber] = useState("");

  const handleClose = () => {
    setLocation("");
    setDescription("");
    setUrgency("normal");
    onClose();
  };

  const handleSubmit = async () => {
    if (!location.trim()) {
      Alert.alert(t("missingInfo") || "Missing Info", `Please enter location`);
      return;
    }
    if (!description.trim()) {
      Alert.alert(t("missingInfo") || "Missing Info", `Please enter description`);
      return;
    }

    setIsSubmitting(true);
    const priority = urgency === "high" ? "urgent" : urgency === "normal" ? "normal" : "low";

    try {
      const newRequest = await addRequest({
        citizenId: user?.id,
        citizenPhone: user?.phone || "",
        channel: "app",
        language: "en",
        intent,
        title,
        summary: `${title} - ${location}`,
        description: `Location: ${location}\n\nDescription: ${description}`,
        category: getCategory(intent),
        countyId: selectedCounty?.id || "CNT-047",
        countyName: selectedCounty?.name || "Nairobi",
        priority: priority as any,
        status: "open",
        urgency,
        location,
        locationText: location,
      });

      console.log("[ReportIssueForm] Report submitted successfully:", newRequest.caseNumber);
      setCaseNumber(newRequest.caseNumber);
      setShowSuccess(true);
    } catch (error) {
      console.error("[ReportIssueForm] Submit error:", error);
      Alert.alert(t("error") || "Error", "Failed to submit report. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getCategory = (intent: string): string => {
    const categoryMap: Record<string, string> = {
      report_garbage: "environment",
      report_street_light: "infrastructure",
      report_road: "infrastructure",
      report_water: "water",
      health_service: "health",
      security_issue: "security",
      bursary_scholarship: "education",
      noise_complaint: "environment",
    };
    return categoryMap[intent] || "general";
  };

  const handleSuccessClose = () => {
    setShowSuccess(false);
    setCaseNumber("");
    handleClose();
  };

  if (showSuccess) {
    return (
      <Modal visible={visible} transparent animationType="slide" onRequestClose={handleSuccessClose}>
        <View style={styles.overlay}>
          <View style={styles.successContainer}>
            <View style={styles.successIconWrapper}>
              <CheckCircle size={64} color="#10B981" />
            </View>
            <Text style={styles.successTitle}>{t("success") || "Success"}!</Text>
            <Text style={styles.successMessage}>{t("reportSubmitted") || "Report Submitted"}</Text>
            <View style={styles.caseNumberBox}>
              <Text style={styles.caseLabel}>{t("caseNumber") || "Case Number"}</Text>
              <Text style={styles.caseValue}>{caseNumber}</Text>
            </View>
            <Text style={styles.successNote}>
              Your report has been recorded and will appear in your dashboard. You will receive updates on its progress.
            </Text>
            <TouchableOpacity style={styles.doneButton} onPress={handleSuccessClose}>
              <Text style={styles.doneButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={[styles.iconCircle, { backgroundColor: `${color}20` }]}>
                <Icon size={24} color={color} />
              </View>
              <Text style={styles.title}>{title}</Text>
            </View>
            <TouchableOpacity onPress={handleClose}>
              <X size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.form}>
            <View style={styles.field}>
              <Text style={styles.label}>Location / Area *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Moi Avenue, near City Market"
                placeholderTextColor="#9CA3AF"
                value={location}
                onChangeText={setLocation}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Description *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Describe the issue in detail..."
                placeholderTextColor="#9CA3AF"
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Urgency Level</Text>
              <View style={styles.urgencyButtons}>
                <TouchableOpacity
                  style={[styles.urgencyButton, urgency === "low" && styles.urgencyButtonActive]}
                  onPress={() => setUrgency("low")}
                >
                  <Text style={[styles.urgencyText, urgency === "low" && styles.urgencyTextActive]}>
                    Low
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.urgencyButton, urgency === "normal" && styles.urgencyButtonActive]}
                  onPress={() => setUrgency("normal")}
                >
                  <Text style={[styles.urgencyText, urgency === "normal" && styles.urgencyTextActive]}>
                    Normal
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.urgencyButton, urgency === "high" && styles.urgencyButtonActive]}
                  onPress={() => setUrgency("high")}
                >
                  <Text style={[styles.urgencyText, urgency === "high" && styles.urgencyTextActive]}>
                    High
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelButton} onPress={handleClose}>
              <Text style={styles.cancelText}>{t("cancel") || "Cancel"}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.submitButton, isSubmitting && styles.buttonDisabled]}
              onPress={handleSubmit}
              disabled={isSubmitting}
            >
              <Text style={styles.submitText}>
                {isSubmitting ? "Submitting..." : (t("submit") || "Submit")}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  container: {
    width: "100%",
    maxWidth: 500,
    maxHeight: "90%",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
  },
  form: {
    padding: 20,
  },
  field: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#111827",
    backgroundColor: "#FFFFFF",
  },
  textArea: {
    minHeight: 100,
  },
  urgencyButtons: {
    flexDirection: "row",
    gap: 8,
  },
  urgencyButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  urgencyButtonActive: {
    backgroundColor: "#3B82F6",
    borderColor: "#3B82F6",
  },
  urgencyText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#6B7280",
  },
  urgencyTextActive: {
    color: "#FFFFFF",
  },
  footer: {
    flexDirection: "row",
    gap: 12,
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    alignItems: "center",
  },
  cancelText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#374151",
  },
  submitButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: "#3B82F6",
    alignItems: "center",
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  submitText: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: "#FFFFFF",
  },
  successContainer: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 32,
    alignItems: "center",
  },
  successIconWrapper: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#D1FAE5",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: "700" as const,
    color: "#10B981",
    marginBottom: 8,
  },
  successMessage: {
    fontSize: 16,
    color: "#374151",
    marginBottom: 20,
    textAlign: "center" as const,
  },
  caseNumberBox: {
    backgroundColor: "#F3F4F6",
    borderRadius: 12,
    padding: 16,
    width: "100%",
    alignItems: "center",
    marginBottom: 16,
  },
  caseLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 4,
  },
  caseValue: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: "#111827",
    letterSpacing: 1,
  },
  successNote: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center" as const,
    marginBottom: 24,
    lineHeight: 20,
  },
  doneButton: {
    backgroundColor: "#10B981",
    paddingVertical: 14,
    paddingHorizontal: 48,
    borderRadius: 12,
  },
  doneButtonText: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: "#FFFFFF",
  },
});
