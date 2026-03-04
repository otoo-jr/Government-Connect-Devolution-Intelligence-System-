import React, { useState, useEffect } from "react";
import { Stack, useRouter } from "expo-router";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/auth-context";
import { useLanguage } from "@/contexts/language-context";
import { useLogout } from "@/lib/useLogout";
import CountySwitcher from "@/components/CountySwitcher";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { LayoutDashboard, FileText, AlertTriangle, LogOut, Globe, MapPin, Database, MessageSquare } from "lucide-react-native";

function AdminNav() {
  const router = useRouter();
  const { t } = useLanguage();
  const { isAuthenticated } = useAuth();
  const handleLogout = useLogout();
  const [showLanguage, setShowLanguage] = useState(false);
  const [showCounty, setShowCounty] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/login" as any);
    }
  }, [isAuthenticated, router]);

  const navItems = [
    { key: "dashboard", icon: LayoutDashboard, label: t("dashboard"), path: "/admin/dashboard" },
    { key: "requests", icon: FileText, label: t("requests"), path: "/admin/requests" },
    { key: "data", icon: Database, label: "Data", path: "/admin/data" },
    { key: "backlog", icon: AlertTriangle, label: t("slaBacklog"), path: "/admin/backlog" },
    { key: "chat", icon: MessageSquare, label: t("chat"), path: "/admin/chat" },
  ];

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Admin Portal</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => { setShowLanguage(!showLanguage); setShowCounty(false); }}
            style={styles.iconButton}
          >
            <Globe size={22} color="#3B82F6" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => { setShowCounty(!showCounty); setShowLanguage(false); }}
            style={styles.iconButton}
          >
            <MapPin size={22} color="#3B82F6" />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutButton} testID="admin-logout">
            <LogOut size={20} color="#EF4444" />
          </TouchableOpacity>
        </View>
      </View>

      {showLanguage && (
        <View style={styles.dropdownArea}>
          <LanguageSwitcher />
        </View>
      )}

      {showCounty && (
        <View style={styles.dropdownArea}>
          <CountySwitcher inline />
        </View>
      )}

      <View style={styles.navBar}>
        {navItems.map((item) => (
          <TouchableOpacity
            key={item.key}
            style={styles.navItem}
            onPress={() => router.push(item.path as any)}
            testID={`admin-nav-${item.key}`}
          >
            <item.icon size={24} color="#3B82F6" />
            <Text style={styles.navLabel}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

export default function AdminLayout() {
  return (
    <>
      <AdminNav />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="dashboard" />
        <Stack.Screen name="requests" />
        <Stack.Screen name="data" />
        <Stack.Screen name="backlog" />
        <Stack.Screen name="chat" />
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    zIndex: 100,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "800" as const,
    color: "#111827",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
  },
  logoutButton: {
    padding: 8,
  },
  dropdownArea: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    zIndex: 200,
  },
  navBar: {
    flexDirection: "row",
    paddingHorizontal: 12,
    paddingBottom: 12,
    gap: 8,
  },
  navItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#F9FAFB",
  },
  navLabel: {
    fontSize: 11,
    color: "#374151",
    marginTop: 4,
    fontWeight: "600" as const,
  },
});
