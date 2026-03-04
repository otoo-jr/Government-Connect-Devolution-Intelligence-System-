import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Modal, Alert, ScrollView } from "react-native";
import { X, LucideIcon, CheckCircle } from "lucide-react-native";
import { useAuth } from "@/contexts/auth-context";
import { useCounty } from "@/contexts/county-context";
import { useLanguage } from "@/contexts/language-context";
import { useRequests } from "@/contexts/requests-context";

interface GenericPaymentFormProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  intent: string;
  icon: LucideIcon;
  color: string;
  fields: {
    key: string;
    label: string;
    placeholder: string;
    type?: "text" | "number";
  }[];
}

export default function GenericPaymentForm({ 
  visible, 
  onClose, 
  title, 
  intent, 
  icon: Icon, 
  color,
  fields 
}: GenericPaymentFormProps) {
  const { user } = useAuth();
  const { selectedCounty } = useCounty();
  const { t } = useLanguage();
  const { addRequest } = useRequests();
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [caseNumber, setCaseNumber] = useState("");

  const handleClose = () => {
    setFormData({});
    onClose();
  };

  const handleSubmit = async () => {
    for (const field of fields) {
      if (!formData[field.key]?.trim()) {
        Alert.alert(t("missingInfo") || "Missing Info", `Please enter ${field.label}`);
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const description = fields
        .map(f => `${f.label}: ${formData[f.key]}`)
        .join("\n");

      const locationField = fields.find(f => f.key === "location");
      const location = locationField ? formData[locationField.key] : undefined;

      const newRequest = await addRequest({
        citizenId: user?.id,
        citizenPhone: user?.phone || "",
        channel: "app",
        language: "en",
        intent,
        title,
        summary: `${title} - ${formData[fields[0]?.key] || ""}`,
        description,
        category: "revenue",
        countyId: selectedCounty?.id || "CNT-047",
        countyName: selectedCounty?.name || "Nairobi",
        priority: "normal",
        status: "open",
        location,
        locationText: location,
        entities: formData,
      });

      console.log("[GenericPaymentForm] Payment submitted:", newRequest.caseNumber);
      setCaseNumber(newRequest.caseNumber);
      setShowSuccess(true);
    } catch (error) {
      console.error("[GenericPaymentForm] Error:", error);
      Alert.alert(t("error") || "Error", "Failed to submit. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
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
            <View style={[styles.successIconWrapper, { backgroundColor: `${color}20` }]}>
              <CheckCircle size={64} color={color} />
            </View>
            <Text style={[styles.successTitle, { color }]}>{t("success") || "Success"}!</Text>
            <Text style={styles.successMessage}>{title} request submitted</Text>
            <View style={styles.caseNumberBox}>
              <Text style={styles.caseLabel}>{t("caseNumber") || "Case Number"}</Text>
              <Text style={styles.caseValue}>{caseNumber}</Text>
            </View>
            <View style={styles.detailsBox}>
              {fields.map(field => (
                <Text key={field.key} style={styles.detailText}>
                  {field.label}: {formData[field.key]}
                </Text>
              ))}
            </View>
            <Text style={styles.successNote}>
              Your request has been recorded. Check your requests in the home screen for updates.
            </Text>
            <TouchableOpacity style={[styles.doneButton, { backgroundColor: color }]} onPress={handleSuccessClose}>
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
            {fields.map((field) => (
              <View key={field.key} style={styles.field}>
                <Text style={styles.label}>{field.label} *</Text>
                <TextInput
                  style={styles.input}
                  placeholder={field.placeholder}
                  placeholderTextColor="#9CA3AF"
                  value={formData[field.key] || ""}
                  onChangeText={(text) => setFormData({ ...formData, [field.key]: text })}
                  keyboardType={field.type === "number" ? "numeric" : "default"}
                />
              </View>
            ))}
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelButton} onPress={handleClose}>
              <Text style={styles.cancelText}>{t("cancel") || "Cancel"}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.submitButton, { backgroundColor: color }, isSubmitting && styles.buttonDisabled]}
              onPress={handleSubmit}
              disabled={isSubmitting}
            >
              <Text style={styles.submitText}>
                {isSubmitting ? "Processing..." : (t("submit") || "Submit")}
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
    alignItems: "center",
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  submitText: {
    fontSize: 15,
    fontWeight: "700",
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
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: "700" as const,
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
  detailsBox: {
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 16,
    width: "100%",
    marginBottom: 16,
  },
  detailText: {
    fontSize: 14,
    color: "#374151",
    marginBottom: 4,
  },
  successNote: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center" as const,
    marginBottom: 24,
    lineHeight: 20,
  },
  doneButton: {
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
