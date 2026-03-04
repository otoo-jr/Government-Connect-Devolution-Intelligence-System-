import React, { useState, useEffect } from "react";
import { Stack, useRouter, usePathname } from "expo-router";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/auth-context";
import { useLanguage } from "@/contexts/language-context";
import { useLogout } from "@/lib/useLogout";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { Globe as GlobeIcon, TrendingUp, FileText, LogOut, Languages, MessageSquare } from "lucide-react-native";

function SuperAdminNav() {
  const router = useRouter();
  const pathname = usePathname();
  useLanguage();
  const { isAuthenticated } = useAuth();
  const handleLogout = useLogout();
  const [showLanguage, setShowLanguage] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/login" as any);
    }
  }, [isAuthenticated, router]);

  const navItems = [
    { key: "overview", icon: GlobeIcon, label: "Overview", path: "/super-admin/overview" },
    { key: "counties", icon: TrendingUp, label: "Counties", path: "/super-admin/counties" },
    { key: "reports", icon: FileText, label: "Reports", path: "/super-admin/reports" },
    { key: "chat", icon: MessageSquare, label: "AI Chat", path: "/super-admin/chat" },
  ];

  const isActive = (path: string) => pathname === path || pathname.startsWith(path);

  return (
    <SafeAreaView style={styles.headerContainer} edges={["top"]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>🇰🇪 National Control</Text>
          <Text style={styles.headerSubtitle}>Super Administrator</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => setShowLanguage(!showLanguage)}
            style={styles.iconButton}
          >
            <Languages size={20} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutButton} testID="super-admin-logout">
            <LogOut size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {showLanguage && (
        <View style={styles.dropdownArea}>
          <LanguageSwitcher />
        </View>
      )}

      <View style={styles.navBar}>
        {navItems.map((item) => {
          const active = isActive(item.path);
          return (
            <TouchableOpacity
              key={item.key}
              style={[styles.navItem, active && styles.navItemActive]}
              onPress={() => router.push(item.path as any)}
              testID={`super-admin-nav-${item.key}`}
            >
              <item.icon size={20} color={active ? "#FFFFFF" : "rgba(255,255,255,0.7)"} />
              <Text style={[styles.navLabel, active && styles.navLabelActive]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

export default function SuperAdminLayout() {
  return (
    <View style={styles.container}>
      <SuperAdminNav />
      <View style={styles.content}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="overview" />
          <Stack.Screen name="counties" />
          <Stack.Screen name="reports" />
          <Stack.Screen name="chat" />
        </Stack>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  content: {
    flex: 1,
  },
  headerContainer: {
    backgroundColor: "#1E3A5F",
    zIndex: 100,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "800" as const,
    color: "#FFFFFF",
  },
  headerSubtitle: {
    fontSize: 12,
    color: "rgba(255,255,255,0.7)",
    marginTop: 2,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  logoutButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(239,68,68,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  dropdownArea: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    zIndex: 200,
    backgroundColor: "#FFFFFF",
  },
  navBar: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
    backgroundColor: "#162D4A",
  },
  navItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 8,
    gap: 6,
  },
  navItemActive: {
    backgroundColor: "rgba(59,130,246,0.3)",
  },
  navLabel: {
    fontSize: 13,
    color: "rgba(255,255,255,0.7)",
    fontWeight: "600" as const,
  },
  navLabelActive: {
    color: "#FFFFFF",
  },
});
