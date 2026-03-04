import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth, UserRole } from "@/contexts/auth-context";
import { useLanguage } from "@/contexts/language-context";
import { ChevronLeft, Phone, Lock, User as UserIcon } from "lucide-react-native";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { authService } from "@/lib/supabase";
import { normalizePhone } from "@/lib/phone";

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const { t } = useLanguage();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [role, setRole] = useState<UserRole>("citizen");
  const [loginMode, setLoginMode] = useState<"phone" | "username">("phone");
  const [isLoading, setIsLoading] = useState(false);

  const staffCredentials: Record<string, { password: string; role: UserRole; name: string; countyId: string }> = {
    "@Government18": { password: "admin", role: "super_admin", name: "Super Administrator", countyId: "CNT-047" },
    "@Governor": { password: "governor123", role: "governor", name: "County Governor", countyId: "CNT-047" },
    "@Admin": { password: "admin123", role: "admin", name: "County Admin", countyId: "CNT-047" },
    "@Officer": { password: "officer123", role: "officer", name: "Field Officer", countyId: "CNT-047" },
    "staff_admin": { password: "admin", role: "admin", name: "Staff Admin", countyId: "CNT-047" },
    "staff_governor": { password: "governor", role: "governor", name: "Staff Governor", countyId: "CNT-047" },
    "staff_officer": { password: "officer", role: "officer", name: "Staff Officer", countyId: "CNT-047" },
  };

  const handlePhoneLogin = async () => {
    if (!phone || phone.length < 10) {
      Alert.alert(t("error"), t("validPhoneRequired"));
      return;
    }
    if (!password || password.length < 4) {
      Alert.alert(t("error"), t("passwordMinLength"));
      return;
    }

    setIsLoading(true);

    try {
      const formattedPhone = normalizePhone(phone);
      console.log("[Login] Phone login:", formattedPhone);

      const userObj = {
        id: `user-${Date.now()}`,
        name: "Citizen User",
        phone: formattedPhone,
        role: role,
        countyId: "CNT-047",
        preferredLanguage: "en",
      };

      await login(userObj, `token-${userObj.id}`);

      const roleRoutes: Record<UserRole, string> = {
        citizen: "/citizen/home",
        officer: "/officer/home",
        admin: "/admin/dashboard",
        governor: "/governor/overview",
        super_admin: "/super-admin/overview",
      };

      console.log("[Login] Success! Redirecting to:", roleRoutes[userObj.role]);
      router.replace(roleRoutes[userObj.role] as any);
    } catch (error: any) {
      console.error("[Login] Error:", error);
      Alert.alert(t("error"), error?.message || t("loginFailed"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleStaffLogin = async () => {
    if (!username || !password) {
      Alert.alert(t("error"), t("fillRequiredFields"));
      return;
    }

    setIsLoading(true);

    let staffData: { password: string; role: UserRole; name: string; countyId: string } | null = null;
    let isFromSupabase = false;

    const localStaff = staffCredentials[username];
    if (localStaff && localStaff.password === password) {
      staffData = localStaff;
      console.log("[Login] Found in local credentials:", username);
    }

    if (!staffData) {
      try {
        console.log("[Login] Checking Supabase for staff:", username);
        const supabaseStaff = await authService.staffLogin(username, password);
        if (supabaseStaff) {
          const roleMap: Record<string, UserRole> = {
            'super-admin': 'super_admin',
            'governor': 'governor',
            'admin': 'admin',
            'officer': 'officer',
          };
          staffData = {
            password: supabaseStaff.password,
            role: roleMap[supabaseStaff.role] || 'officer',
            name: supabaseStaff.name,
            countyId: supabaseStaff.county_id,
          };
          isFromSupabase = true;
          console.log("[Login] Found in Supabase:", username);
        }
      } catch {
        console.log("[Login] Supabase check failed, using local only");
      }
    }

    if (!staffData) {
      Alert.alert(t("error"), `${t("invalidCredentials")}\n\nDefault accounts:\n@Government18 / admin\n@Governor / governor123\n@Admin / admin123\n@Officer / officer123`);
      setIsLoading(false);
      return;
    }

    console.log("[Login] Staff login successful:", username, isFromSupabase ? "(Supabase)" : "(Local)");
    const staffUser = {
      id: `staff-${Date.now()}`,
      name: staffData.name,
      phone: "+254700000000",
      role: staffData.role,
      countyId: staffData.countyId,
      preferredLanguage: "en",
    };
    await login(staffUser, `token-${staffUser.id}`);

    const roleRoutes: Record<UserRole, string> = {
      admin: "/admin/dashboard",
      governor: "/governor/overview",
      officer: "/officer/home",
      super_admin: "/super-admin/overview",
      citizen: "/citizen/home",
    };

    router.replace(roleRoutes[staffData.role] as any);
    setIsLoading(false);
  };

  const handleLogin = () => {
    if (loginMode === "username") {
      handleStaffLogin();
    } else {
      handlePhoneLogin();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ChevronLeft size={24} color="#111827" />
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.title}>{t("login")}</Text>
          <Text style={styles.subtitle}>{t("welcomeBack")}</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.loginModeToggle}>
            <TouchableOpacity
              style={[styles.modeButton, loginMode === "phone" && styles.modeButtonActive]}
              onPress={() => setLoginMode("phone")}
            >
              <Text style={[styles.modeButtonText, loginMode === "phone" && styles.modeButtonTextActive]}>
                {t("phoneLogin")}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modeButton, loginMode === "username" && styles.modeButtonActive]}
              onPress={() => setLoginMode("username")}
            >
              <Text style={[styles.modeButtonText, loginMode === "username" && styles.modeButtonTextActive]}>
                {t("staffLoginLabel")}
              </Text>
            </TouchableOpacity>
          </View>

          {loginMode === "phone" ? (
            <>
              <View style={styles.field}>
                <Text style={styles.label}>{t("phoneNumber")}</Text>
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
                <Text style={styles.label}>{t("password")}</Text>
                <View style={styles.inputRow}>
                  <Lock size={20} color="#6B7280" />
                  <TextInput
                    style={styles.inputFlex}
                    placeholder={t("enterYourPassword")}
                    placeholderTextColor="#9CA3AF"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>{t("selectRole")}</Text>
                <View style={styles.roleGrid}>
                  {(["citizen", "officer", "admin", "governor"] as UserRole[]).map((r) => (
                    <TouchableOpacity
                      key={r}
                      style={[styles.roleButton, role === r && styles.roleButtonActive]}
                      onPress={() => setRole(r)}
                    >
                      <Text style={[styles.roleButtonText, role === r && styles.roleButtonTextActive]}>
                        {t(`${r}Role`)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </>
          ) : (
            <>
              <View style={styles.field}>
                <Text style={styles.label}>{t("usernameLabel")}</Text>
                <View style={styles.inputRow}>
                  <UserIcon size={20} color="#6B7280" />
                  <TextInput
                    style={styles.inputFlex}
                    placeholder="@Government18"
                    placeholderTextColor="#9CA3AF"
                    value={username}
                    onChangeText={setUsername}
                    autoCapitalize="none"
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>{t("password")}</Text>
                <View style={styles.inputRow}>
                  <Lock size={20} color="#6B7280" />
                  <TextInput
                    style={styles.inputFlex}
                    placeholder={t("enterPassword")}
                    placeholderTextColor="#9CA3AF"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                  />
                </View>
              </View>
            </>
          )}

          <LanguageSwitcher />

          <TouchableOpacity
            style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
            onPress={handleLogin}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.submitButtonText}>{t("login")}</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.push("/signup" as any)}>
            <Text style={styles.linkText}>
              {t("noAccount")} <Text style={styles.linkTextBold}>{t("signup")}</Text>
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
    gap: 20,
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
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  roleButtonActive: {
    backgroundColor: "#3B82F6",
    borderColor: "#3B82F6",
  },
  roleButtonText: {
    fontSize: 13,
    color: "#4B5563",
    fontWeight: "500" as const,
  },
  roleButtonTextActive: {
    color: "#FFFFFF",
  },
  loginModeToggle: {
    flexDirection: "row",
    backgroundColor: "#F3F4F6",
    borderRadius: 8,
    padding: 4,
    marginBottom: 16,
  },
  modeButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: "center",
  },
  modeButtonActive: {
    backgroundColor: "#3B82F6",
  },
  modeButtonText: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: "#6B7280",
  },
  modeButtonTextActive: {
    color: "#FFFFFF",
  },
  submitButton: {
    flexDirection: "row",
    backgroundColor: "#3B82F6",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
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
