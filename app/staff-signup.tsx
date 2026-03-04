import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChevronLeft, User as UserIcon, Lock, Mail } from "lucide-react-native";
import { authService } from "@/lib/supabase";
import CountySwitcher from "@/components/CountySwitcher";
import { useCounty } from "@/contexts/county-context";

type StaffRole = "admin" | "governor" | "officer" | "super-admin";

export default function StaffSignupScreen() {
  const router = useRouter();
  const { selectedCountyId } = useCounty();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<StaffRole>("officer");
  const [isLoading, setIsLoading] = useState(false);

  const getUsernamePrefix = (role: StaffRole): string => {
    switch (role) {
      case "super-admin": return "@Government";
      case "governor": return "@Gov";
      case "admin": return "@Admin";
      case "officer": return "@Staff";
    }
  };

  const handleSignup = async () => {
    if (!name || !username || !password) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    if (password.length < 4) {
      Alert.alert("Error", "Password must be at least 4 characters");
      return;
    }

    const prefix = getUsernamePrefix(role);
    if (!username.startsWith("@")) {
      Alert.alert("Error", `Username must start with ${prefix}`);
      return;
    }

    setIsLoading(true);
    try {
      await authService.createStaffCredential({
        username,
        password,
        role,
        name,
        countyId: selectedCountyId,
      });

      Alert.alert("Success", "Staff account created successfully!", [
        { text: "OK", onPress: () => router.replace("/login" as any) }
      ]);
    } catch (error: any) {
      console.error("[StaffSignup] Error:", error);
      Alert.alert("Error", error?.message || "Failed to create account");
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
          <Text style={styles.title}>Staff Registration</Text>
          <Text style={styles.subtitle}>Create a staff account for Government Connect</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={styles.label}>Full Name *</Text>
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
            <Text style={styles.label}>Role *</Text>
            <View style={styles.roleGrid}>
              {(["officer", "admin", "governor", "super-admin"] as StaffRole[]).map((r) => (
                <TouchableOpacity
                  key={r}
                  style={[styles.roleButton, role === r && styles.roleButtonActive]}
                  onPress={() => setRole(r)}
                >
                  <Text style={[styles.roleButtonText, role === r && styles.roleButtonTextActive]}>
                    {r === "super-admin" ? "Super Admin" : r.charAt(0).toUpperCase() + r.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.hint}>
              Username prefix: {getUsernamePrefix(role)}XX
            </Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Username *</Text>
            <View style={styles.inputRow}>
              <Mail size={20} color="#6B7280" />
              <TextInput
                style={styles.inputFlex}
                placeholder={`${getUsernamePrefix(role)}123`}
                placeholderTextColor="#9CA3AF"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password *</Text>
            <View style={styles.inputRow}>
              <Lock size={20} color="#6B7280" />
              <TextInput
                style={styles.inputFlex}
                placeholder="Create a password"
                placeholderTextColor="#9CA3AF"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>County</Text>
            <CountySwitcher inline />
          </View>

          <TouchableOpacity
            style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
            onPress={handleSignup}
            disabled={isLoading}
          >
            <Text style={styles.submitButtonText}>
              {isLoading ? "Creating Account..." : "Create Staff Account"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.push("/login" as any)}>
            <Text style={styles.linkText}>
              Already have an account? <Text style={styles.linkTextBold}>Login</Text>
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
  roleGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  roleButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  roleButtonActive: {
    backgroundColor: "#3B82F6",
    borderColor: "#3B82F6",
  },
  roleButtonText: {
    fontSize: 14,
    color: "#4B5563",
    fontWeight: "600" as const,
  },
  roleButtonTextActive: {
    color: "#FFFFFF",
  },
  hint: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 4,
  },
  submitButton: {
    backgroundColor: "#3B82F6",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 8,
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
