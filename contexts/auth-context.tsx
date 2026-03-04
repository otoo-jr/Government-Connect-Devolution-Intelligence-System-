import createContextHook from "@nkzw/create-context-hook";
import { useState, useCallback, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { authService } from "@/lib/supabase";

export type UserRole = "citizen" | "officer" | "admin" | "governor" | "super_admin";

export interface User {
  id: string;
  name: string;
  phone: string;
  email?: string;
  role: UserRole;
  countyId: string;
  wardId?: string;
  departmentId?: string;
  preferredLanguage: string;
}

const AUTH_STORAGE_KEY = "@governmentconnect:auth";

export const [AuthContext, useAuth] = createContextHook(() => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);

  const loadAuth = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setUser(parsed.user);
        setToken(parsed.token);
      }
    } catch (error) {
      console.error("Failed to load auth:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAuth();
  }, [loadAuth]);

  const login = useCallback(async (userData: User, authToken: string) => {
    try {
      const data = { user: userData, token: authToken };
      await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data));
      setUser(userData);
      setToken(authToken);
    } catch (error) {
      console.error("Failed to save auth:", error);
      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
      setUser(null);
      setToken(null);
    } catch (error) {
      console.error("Failed to logout:", error);
    }
  }, []);

  const signup = useCallback(async (userData: Omit<User, "id">, password: string) => {
    try {
      const supabaseUser = await authService.signUp({
        name: userData.name,
        phone: userData.phone,
        email: userData.email,
        role: userData.role,
        countyId: userData.countyId,
        preferredLanguage: userData.preferredLanguage,
      });

      const newUser: User = {
        id: supabaseUser.id,
        name: supabaseUser.name,
        phone: supabaseUser.phone,
        email: supabaseUser.email,
        role: supabaseUser.role as UserRole,
        countyId: supabaseUser.county_id,
        preferredLanguage: supabaseUser.preferred_language,
      };
      
      const authToken = `token-${newUser.id}`;
      
      await login(newUser, authToken);
      
      return newUser;
    } catch (error) {
      console.error("Signup error:", error);
      throw error;
    }
  }, [login]);

  return {
    user,
    token,
    isLoading,
    isAuthenticated: !!user,
    login,
    logout,
    signup,
  };
});
