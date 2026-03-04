import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://apnljfagfkslywpijjkv.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFwbmxqZmFnZmtzbHl3cGlqamt2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA1Nzc5OTksImV4cCI6MjA4NjE1Mzk5OX0.sXGofXcjG0M8Vw0V9rocG5rGKMt7AL9FUSpPuxciIak";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface SupabaseUser {
  id: string;
  name: string;
  phone: string;
  email?: string;
  role: string;
  county_id: string;
  preferred_language: string;
  created_at: string;
  updated_at: string;
}

export interface StaffCredentials {
  id: string;
  username: string;
  password: string;
  role: 'admin' | 'governor' | 'officer' | 'super-admin';
  name: string;
  county_id: string;
  department_id?: string;
  created_at: string;
}

export const authService = {
  async signUp(userData: {
    name: string;
    phone: string;
    email?: string;
    role: string;
    countyId: string;
    preferredLanguage: string;
  }) {
    console.log("[Supabase] Attempting signup for:", userData.phone);
    
    try {
      const existing = await this.getUserByPhone(userData.phone);
      if (existing) {
        console.log("[Supabase] Phone already exists:", userData.phone);
        throw new Error("Phone number already registered");
      }

      const { data, error } = await supabase
        .from("users")
        .insert({
          name: userData.name,
          phone: userData.phone,
          email: userData.email,
          role: userData.role,
          county_id: userData.countyId,
          preferred_language: userData.preferredLanguage,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) {
        console.error("[Supabase] Insert error:", error);
        throw error;
      }
      
      console.log("[Supabase] User created successfully:", data.id);
      return data;
    } catch (err) {
      console.error("[Supabase] SignUp failed:", err);
      throw err;
    }
  },

  async getUserByPhone(phone: string) {
    console.log("[Supabase] Looking up user by phone:", phone);
    
    try {
      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("phone", phone)
        .maybeSingle();

      if (error) {
        console.error("[Supabase] Query error:", error);
        return null;
      }
      
      console.log("[Supabase] User found:", data ? "Yes" : "No");
      return data;
    } catch (err) {
      console.error("[Supabase] getUserByPhone failed:", err);
      return null;
    }
  },

  async updateUser(userId: string, updates: Partial<SupabaseUser>) {
    console.log("[Supabase] Updating user:", userId);
    
    const { data, error } = await supabase
      .from("users")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)
      .select()
      .single();

    if (error) {
      console.error("[Supabase] Update error:", error);
      throw error;
    }
    
    console.log("[Supabase] User updated successfully");
    return data;
  },

  async staffLogin(username: string, password: string) {
    console.log("[Supabase] Staff login attempt:", username);
    
    try {
      const { data, error } = await supabase
        .from("staff_credentials")
        .select("*")
        .eq("username", username)
        .eq("password", password)
        .maybeSingle();

      if (error) {
        console.error("[Supabase] Staff login error:", error);
        return null;
      }
      
      if (!data) {
        console.log("[Supabase] Invalid credentials");
        return null;
      }
      
      console.log("[Supabase] Staff logged in:", data.username);
      return data;
    } catch (err) {
      console.error("[Supabase] staffLogin failed:", err);
      return null;
    }
  },

  async createStaffCredential(staffData: {
    username: string;
    password: string;
    role: 'admin' | 'governor' | 'officer' | 'super-admin';
    name: string;
    countyId: string;
    departmentId?: string;
  }) {
    console.log("[Supabase] Creating staff credential:", staffData.username);
    
    try {
      const { data, error } = await supabase
        .from("staff_credentials")
        .insert({
          username: staffData.username,
          password: staffData.password,
          role: staffData.role,
          name: staffData.name,
          county_id: staffData.countyId,
          department_id: staffData.departmentId,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) {
        console.error("[Supabase] Staff creation error:", error);
        throw error;
      }
      
      console.log("[Supabase] Staff created:", data.id);
      return data;
    } catch (err) {
      console.error("[Supabase] createStaffCredential failed:", err);
      throw err;
    }
  },

  async ensureTableExists() {
    console.log("[Supabase] Checking if tables exist...");
    try {
      const { data: usersData, error: usersError } = await supabase
        .from("users")
        .select("id")
        .limit(1);
      
      const { data: staffData, error: staffError } = await supabase
        .from("staff_credentials")
        .select("id")
        .limit(1);

      const { data: reportsData, error: reportsError } = await supabase
        .from("reports")
        .select("id")
        .limit(1);
      
      if (usersError) {
        if (usersError.code === "42P01") {
          console.error("[Supabase] Users table doesn't exist. Run this SQL in Supabase:");
          console.error(`
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  email TEXT,
  role TEXT NOT NULL,
  county_id TEXT NOT NULL,
  preferred_language TEXT NOT NULL DEFAULT 'en',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
`);
        } else {
          console.error("[Supabase] Users table error:", usersError.message);
        }
      } else {
        console.log("[Supabase] Users table exists, records:", usersData?.length || 0);
      }

      if (staffError) {
        if (staffError.code === "42P01") {
          console.error("[Supabase] Staff credentials table doesn't exist. Run this SQL in Supabase:");
          console.error(`
CREATE TABLE staff_credentials (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL,
  name TEXT NOT NULL,
  county_id TEXT NOT NULL,
  department_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create super admin
INSERT INTO staff_credentials (username, password, role, name, county_id)
VALUES ('@Government18', 'admin', 'super-admin', 'Super Administrator', 'CNT-047');
`);
        } else {
          console.error("[Supabase] Staff table error:", staffError.message);
        }
      } else {
        console.log("[Supabase] Staff credentials table exists, records:", staffData?.length || 0);
      }

      if (reportsError) {
        if (reportsError.code === "42P01") {
          console.error("[Supabase] Reports table doesn't exist. Run this SQL in Supabase:");
          console.error(`
CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_number TEXT UNIQUE NOT NULL,
  citizen_id UUID REFERENCES users(id),
  citizen_phone TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  location TEXT,
  county_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  priority TEXT NOT NULL DEFAULT 'normal',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
`);
        } else {
          console.error("[Supabase] Reports table error:", reportsError.message);
        }
      } else {
        console.log("[Supabase] Reports table exists, records:", reportsData?.length || 0);
      }
      
      console.log("[Supabase] Database check complete");
      return true;
    } catch (err) {
      console.error("[Supabase] Table check failed:", err);
      return false;
    }
  },

  async createReport(reportData: {
    caseNumber: string;
    citizenId?: string;
    citizenPhone: string;
    title: string;
    description: string;
    category: string;
    location?: string;
    countyId: string;
    priority: string;
  }) {
    console.log("[Supabase] Creating report:", reportData.caseNumber);
    
    try {
      const { data, error } = await supabase
        .from("reports")
        .insert({
          case_number: reportData.caseNumber,
          citizen_id: reportData.citizenId,
          citizen_phone: reportData.citizenPhone,
          title: reportData.title,
          description: reportData.description,
          category: reportData.category,
          location: reportData.location,
          county_id: reportData.countyId,
          priority: reportData.priority,
          status: 'open',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) {
        console.error("[Supabase] Report creation error:", error);
        throw error;
      }
      
      console.log("[Supabase] Report created:", data.id);
      return data;
    } catch (err) {
      console.error("[Supabase] createReport failed:", err);
      throw err;
    }
  },
};
