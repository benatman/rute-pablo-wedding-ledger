import { supabase } from "./client";

export interface AuthUser {
  id: string;
  email?: string | null;
  name?: string | null;
}

export interface AuthSession {
  access_token: string;
  user: AuthUser;
}

export async function getAuth() {
  return supabase.auth;
}

export async function getCloudAccessToken(): Promise<string | null> {
  return null;
}

export async function getRealtimeAccessToken(): Promise<string | null> {
  return null;
}
