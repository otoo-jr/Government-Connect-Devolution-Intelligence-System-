import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";


import { AuthContext } from "@/contexts/auth-context";
import ErrorBoundary from "@/components/ErrorBoundary";
import { LanguageContext } from "@/contexts/language-context";
import { CountyContext } from "@/contexts/county-context";
import { RequestsProvider } from "@/contexts/requests-context";
import { VoiceContext } from "@/contexts/voice-context";
import { authService } from "@/lib/supabase";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30000,
      refetchOnWindowFocus: false,
    },
  },
});

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerBackTitle: "Back" }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="signup" options={{ headerShown: false }} />
      <Stack.Screen name="staff-signup" options={{ headerShown: false }} />
      <Stack.Screen name="citizen" options={{ headerShown: false }} />
      <Stack.Screen name="officer" options={{ headerShown: false }} />
      <Stack.Screen name="admin" options={{ headerShown: false }} />
      <Stack.Screen name="governor" options={{ headerShown: false }} />
      <Stack.Screen name="super-admin" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  useEffect(() => {
    console.log("[App] Government Connect v1.0 initializing...");
    try {
      authService.ensureTableExists().then((exists) => {
        console.log("[App] Database ready:", exists);
      }).catch((err) => {
        console.warn("[App] Database check failed (non-fatal):", err);
      });
    } catch (err) {
      console.warn("[App] Init error (non-fatal):", err);
    }
    SplashScreen.hideAsync();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
        <LanguageContext>
          <AuthContext>
            <CountyContext>
              <RequestsProvider>
                <VoiceContext>
                  <GestureHandlerRootView style={styles.root}>
                    <ErrorBoundary>
                      <RootLayoutNav />
                    </ErrorBoundary>
                  </GestureHandlerRootView>
                </VoiceContext>
              </RequestsProvider>
            </CountyContext>
          </AuthContext>
        </LanguageContext>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
