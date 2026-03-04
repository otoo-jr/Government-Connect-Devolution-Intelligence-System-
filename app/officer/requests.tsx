import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useLanguage } from "@/contexts/language-context";

export default function OfficerRequestsScreen() {
  const { t } = useLanguage();

  return (
    <View style={styles.container}>
      <Text style={styles.text}>{t("assignedRequests")}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
  },
  text: {
    fontSize: 16,
    color: "#6B7280",
  },
});
