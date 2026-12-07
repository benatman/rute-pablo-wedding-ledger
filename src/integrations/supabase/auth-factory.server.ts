// Authentication is supplied by the Supabase access token attached by
// auth-attacher.ts. This module intentionally has no Lovable server dependency.
export type AuthenticatedRequest = {
  userId: string;
  claims: Record<string, unknown>;
  accessToken: string;
};

export async function authenticateRequest(_request: Request): Promise<AuthenticatedRequest | null> {
  return null;
}
