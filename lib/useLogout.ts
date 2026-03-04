import { useCallback } from "react";
import { useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";

export function useLogout() {
  const router = useRouter();
  const { logout } = useAuth();
  const queryClient = useQueryClient();

  const handleLogout = useCallback(async () => {
    console.log("[Logout] Clearing session...");
    try {
      await logout();
      queryClient.clear();
      console.log("[Logout] Session cleared. Redirecting to login.");
      router.replace("/login" as any);
    } catch (error) {
      console.error("[Logout] Error during logout:", error);
      router.replace("/login" as any);
    }
  }, [logout, queryClient, router]);

  return handleLogout;
}
