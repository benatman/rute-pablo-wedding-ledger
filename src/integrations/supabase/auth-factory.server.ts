// Lovable server authentication has been retired.
// Protected server functions validate the Supabase bearer token in auth-middleware.ts.
export type AuthenticatedRequest = {
  userId: string;
  claims: Record<string, unknown>;
  accessToken: string;
};

export async function authenticateRequest(_request: Request): Promise<AuthenticatedRequest | null> {
  return null;
}
