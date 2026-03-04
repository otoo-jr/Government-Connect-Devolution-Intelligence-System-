import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useAuth } from "@/contexts/auth-context";
import { useLanguage } from "@/contexts/language-context";

export default function IndexScreen() {
  const router = useRouter();
  const { isAuthenticated, user, isLoading } = useAuth();
  const { t } = useLanguage();
  const [isRouterReady, setIsRouterReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsRouterReady(true);
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  const navigateToRole = useCallback((role: string) => {
    const roleRoutes: Record<string, string> = {
      citizen: "/citizen/home",
      officer: "/officer/home",
      admin: "/admin/dashboard",
      governor: "/governor/overview",
      super_admin: "/super-admin/overview",
    };
    
    try {
      const route = roleRoutes[role];
      if (route) {
        router.replace(route as any);
      }
    } catch (error) {
      console.log("[Index] Router not ready yet", error);
    }
  }, [router]);

  useEffect(() => {
    if (!isRouterReady || isLoading) return;
    
    if (isAuthenticated && user) {
      navigateToRole(user.role);
    }
  }, [isAuthenticated, user, isLoading, isRouterReady, navigateToRole]);

  if (isLoading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loading}>{t("loading")}</Text>
      </View>
    );
  }

  return (
    <LinearGradient colors={["#1E40AF", "#3B82F6", "#60A5FA"]} style={styles.gradient}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.logo}>🇰🇪</Text>
          <Text style={styles.title}>Government Connect</Text>
          <Text style={styles.subtitle}>
            Devolution Intelligence System for all 47 Counties
          </Text>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.push("/login" as any)}
          >
            <Text style={styles.primaryButtonText}>{t("login")}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => router.push("/signup" as any)}
          >
            <Text style={styles.secondaryButtonText}>{t("signup")}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.staffButton}
            onPress={() => router.push("/staff-signup" as any)}
          >
            <Text style={styles.staffButtonText}>Staff Registration</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.features}>
          <Text style={styles.featureText}>🌍 Multi-lingual Support (8 Languages)</Text>
          <Text style={styles.featureText}>🤖 AI-Powered Service Routing</Text>
          <Text style={styles.featureText}>📊 Real-time Analytics & Intelligence</Text>
          <Text style={styles.featureText}>🔒 Secure & Role-Based Access</Text>
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loading: {
    fontSize: 16,
    color: "#6B7280",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  header: {
    alignItems: "center",
    marginBottom: 48,
  },
  logo: {
    fontSize: 72,
    marginBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: "#FFFFFF",
    marginBottom: 12,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: "#E0E7FF",
    textAlign: "center",
    maxWidth: 320,
  },
  actions: {
    width: "100%",
    maxWidth: 400,
    gap: 16,
  },
  primaryButton: {
    backgroundColor: "#FFFFFF",
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    alignItems: "center",
  },
  primaryButtonText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1E40AF",
  },
  secondaryButton: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  secondaryButtonText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  features: {
    marginTop: 48,
    gap: 12,
  },
  featureText: {
    fontSize: 15,
    color: "#E0E7FF",
    textAlign: "center",
  },
  staffButton: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  staffButtonText: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: "#E0E7FF",
  },
});
