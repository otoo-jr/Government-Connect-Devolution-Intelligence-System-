import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/auth-context";
import { useLanguage } from "@/contexts/language-context";
import { useCounty } from "@/contexts/county-context";
import { ChevronLeft, Phone, User as UserIcon, Mail, Lock } from "lucide-react-native";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import CountySwitcher from "@/components/CountySwitcher";
import { normalizePhone } from "@/lib/phone";

export default function SignupScreen() {
  const router = useRouter();
  const { signup } = useAuth();
  const { t, currentLanguage } = useLanguage();
  const { selectedCountyId } = useCounty();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSignup = async () => {
    if (!name || !phone || !password) {
      Alert.alert(t("error"), t("fillRequiredFields"));
      return;
    }
    if (phone.length < 10) {
      Alert.alert(t("error"), t("validPhoneRequired"));
      return;
    }
    if (password.length < 4) {
      Alert.alert(t("error"), t("passwordMinLength"));
      return;
    }

    setIsLoading(true);

    try {
      const formattedPhone = normalizePhone(phone);
      console.log("[Signup] Creating account for:", formattedPhone);

      await signup({
        name,
        phone: formattedPhone,
        email,
        role: "citizen",
        countyId: selectedCountyId,
        preferredLanguage: currentLanguage,
      }, password);

      console.log("[Signup] Success! Redirecting...");
      Alert.alert(t("success"), t("accountCreated"), [
        { text: "OK", onPress: () => router.replace("/citizen/home" as any) },
      ]);
    } catch (error: any) {
      console.error("[Signup] Error:", error);
      const errorMessage = error?.message || t("signupFailed");
      Alert.alert(t("error"), errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ChevronLeft size={24} color="#111827" />
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.title}>{t("signup")}</Text>
          <Text style={styles.subtitle}>{t("createYourAccount")}</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={styles.label}>{t("fullName")} *</Text>
            <View style={styles.inputRow}>
              <UserIcon size={20} color="#6B7280" />
              <TextInput
                style={styles.inputFlex}
                placeholder="John Doe"
                placeholderTextColor="#9CA3AF"
                value={name}
                onChangeText={setName}
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>{t("phoneNumber")} *</Text>
            <View style={styles.inputRow}>
              <Phone size={20} color="#6B7280" />
              <TextInput
                style={styles.inputFlex}
                placeholder="+254712345678"
                placeholderTextColor="#9CA3AF"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>{t("email")} ({t("optional")})</Text>
            <View style={styles.inputRow}>
              <Mail size={20} color="#6B7280" />
              <TextInput
                style={styles.inputFlex}
                placeholder="john@example.com"
                placeholderTextColor="#9CA3AF"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>{t("password")} *</Text>
            <View style={styles.inputRow}>
              <Lock size={20} color="#6B7280" />
              <TextInput
                style={styles.inputFlex}
                placeholder={t("createPassword")}
                placeholderTextColor="#9CA3AF"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>{t("county")}</Text>
            <CountySwitcher inline />
          </View>

          <LanguageSwitcher />

          <TouchableOpacity
            style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
            onPress={handleSignup}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.submitButtonText}>{t("createAccount")}</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.push("/login" as any)}>
            <Text style={styles.linkText}>
              {t("alreadyHaveAccount")} <Text style={styles.linkTextBold}>{t("login")}</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollContent: {
    padding: 24,
  },
  backButton: {
    marginBottom: 16,
  },
  header: {
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: "800" as const,
    color: "#111827",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: "#6B7280",
  },
  form: {
    gap: 18,
    marginBottom: 32,
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: "#374151",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#FAFAFA",
  },
  inputFlex: {
    flex: 1,
    fontSize: 16,
    color: "#111827",
  },
  submitButton: {
    flexDirection: "row",
    backgroundColor: "#3B82F6",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: "#FFFFFF",
  },
  submitButtonDisabled: {
    backgroundColor: "#93C5FD",
  },
  linkText: {
    textAlign: "center",
    fontSize: 14,
    color: "#6B7280",
    marginTop: 8,
  },
  linkTextBold: {
    color: "#3B82F6",
    fontWeight: "600" as const,
  },
});
