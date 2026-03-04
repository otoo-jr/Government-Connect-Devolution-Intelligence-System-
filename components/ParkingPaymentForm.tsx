import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Modal, Alert } from "react-native";
import { X, Car, CheckCircle } from "lucide-react-native";
import { useAuth } from "@/contexts/auth-context";
import { useCounty } from "@/contexts/county-context";
import { useRequests } from "@/contexts/requests-context";

interface ParkingPaymentFormProps {
  visible: boolean;
  onClose: () => void;
}

export default function ParkingPaymentForm({ visible, onClose }: ParkingPaymentFormProps) {
  const { user } = useAuth();
  const { selectedCounty } = useCounty();
  const { addRequest } = useRequests();
  const [plateNumber, setPlateNumber] = useState("");
  const [zone, setZone] = useState("");
  const [amount, setAmount] = useState("");
  const [duration, setDuration] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [caseNumber, setCaseNumber] = useState("");

  const handleClose = () => {
    setPlateNumber("");
    setZone("");
    setAmount("");
    setDuration("");
    onClose();
  };

  const handleSubmit = async () => {
    if (!plateNumber.trim()) {
      Alert.alert("Missing Info", "Please enter your number plate");
      return;
    }
    if (!zone.trim()) {
      Alert.alert("Missing Info", "Please enter the parking zone");
      return;
    }
    if (!amount.trim() && !duration.trim()) {
      Alert.alert("Missing Info", "Please enter either amount or duration");
      return;
    }

    setIsSubmitting(true);

    try {
      const description = `Parking Payment for ${plateNumber.toUpperCase()} in ${zone}. ${
        amount ? `Amount: KES ${amount}` : `Duration: ${duration} hours`
      }`;

      const newRequest = await addRequest({
        citizenId: user?.id,
        citizenPhone: user?.phone || "",
        channel: "app",
        language: "en",
        intent: "pay_parking",
        summary: `Parking payment - ${plateNumber.toUpperCase()}`,
        description,
        category: "revenue",
        countyId: selectedCounty?.id || "CNT-047",
        countyName: selectedCounty?.name || "Nairobi",
        priority: "normal",
        status: "open",
        location: zone,
        locationText: zone,
        entities: {
          plate_number: plateNumber.toUpperCase(),
          zone,
          amount: amount || undefined,
          duration: duration || undefined,
        },
      });

      console.log("[ParkingPaymentForm] Payment submitted:", newRequest.caseNumber);
      setCaseNumber(newRequest.caseNumber);
      setShowSuccess(true);
    } catch (error) {
      console.error("[ParkingPaymentForm] Error:", error);
      Alert.alert("Error", "Failed to process payment. Please try again.");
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
            <View style={styles.successIconWrapper}>
              <CheckCircle size={64} color="#10B981" />
            </View>
            <Text style={styles.successTitle}>Payment Submitted!</Text>
            <Text style={styles.successMessage}>Your parking payment has been recorded</Text>
            <View style={styles.caseNumberBox}>
              <Text style={styles.caseLabel}>Case Number</Text>
              <Text style={styles.caseValue}>{caseNumber}</Text>
            </View>
            <View style={styles.detailsBox}>
              <Text style={styles.detailText}>🚗 Vehicle: {plateNumber.toUpperCase()}</Text>
              <Text style={styles.detailText}>📍 Zone: {zone}</Text>
              {amount && <Text style={styles.detailText}>💰 Amount: KES {amount}</Text>}
              {duration && <Text style={styles.detailText}>⏱️ Duration: {duration} hours</Text>}
            </View>
            <Text style={styles.successNote}>
              You will receive an SMS confirmation shortly. Check your requests in the home screen.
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
              <View style={styles.iconCircle}>
                <Car size={24} color="#3B82F6" />
              </View>
              <Text style={styles.title}>Pay Parking</Text>
            </View>
            <TouchableOpacity onPress={handleClose}>
              <X size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <View style={styles.form}>
            <View style={styles.field}>
              <Text style={styles.label}>Number Plate *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. KDA 123A"
                placeholderTextColor="#9CA3AF"
                value={plateNumber}
                onChangeText={setPlateNumber}
                autoCapitalize="characters"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Parking Zone / Area *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. CBD, Westlands"
                placeholderTextColor="#9CA3AF"
                value={zone}
                onChangeText={setZone}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Amount (KES)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 100"
                placeholderTextColor="#9CA3AF"
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Duration (hours)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 2"
                placeholderTextColor="#9CA3AF"
                value={duration}
                onChangeText={setDuration}
                keyboardType="numeric"
              />
            </View>

            <Text style={styles.note}>* Enter either amount OR duration</Text>
          </View>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelButton} onPress={handleClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.submitButton, isSubmitting && styles.buttonDisabled]}
              onPress={handleSubmit}
              disabled={isSubmitting}
            >
              <Text style={styles.submitText}>
                {isSubmitting ? "Processing..." : "Submit Payment"}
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
    backgroundColor: "#DBEAFE",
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
  note: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 4,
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
  detailsBox: {
    backgroundColor: "#EFF6FF",
    borderRadius: 12,
    padding: 16,
    width: "100%",
    marginBottom: 16,
  },
  detailText: {
    fontSize: 14,
    color: "#1E40AF",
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
