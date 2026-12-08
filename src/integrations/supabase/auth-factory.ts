// Native Supabase Auth adapter. No Lovable session or cloud-proxy token is used.
import { supabase } from "./client";

export interface AuthUser {
  id: string;
  email?: string | null;
}

export interface AuthSession {
  access_token: string;
  user: AuthUser;
}

export interface AuthImplementation {
  getUser(): Promise<{ data: { user: AuthUser | null }; error: Error | null }>;
  getSession(): Promise<{ data: { session: AuthSession | null }; error: Error | null }>;
}

export function setAuth(_auth: AuthImplementation): void {
  // Kept as a compatibility no-op for existing imports; Supabase Auth is authoritative.
}

export async function getAuth(): Promise<AuthImplementation> {
  return supabase.auth as unknown as AuthImplementation;
}

export async function getCloudAccessToken(): Promise<string | null> {
  const { data, error } = await supabase.auth.getSession();
  return error ? null : data.session?.access_token ?? null;
}
