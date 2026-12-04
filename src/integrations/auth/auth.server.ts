// Created by the Lovable Auth integration. Edit to tune SDK options; it is
// only re-created when deleted.
import { createAuthServer, type AuthServer } from "@lovable.dev/lovable-auth-js/server";

import { AUTH_SETUP } from "@/integrations/auth/setup";

let instance: AuthServer | null = null;

export function getAuth(): AuthServer {
  if (!instance) {
    instance = createAuthServer({
      setup: AUTH_SETUP,
      trustRequestOrigin: true,
      errorURL: "/",
      hooks: {
        session: {
          create: {
            // Concede o papel de admin no primeiro login de um e-mail da lista autorizada
            // (admin_invitations). Um convite usado nunca concede de novo.
            before: async ({ user }) => {
              const email = user.email?.trim().toLowerCase();
              if (!email) return;
              const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
              const { data: invitation, error } = await supabaseAdmin
                .from("admin_invitations")
                .select("id")
                .eq("email", email)
                .is("used_at", null)
                .maybeSingle();
              if (error) throw error;
              if (!invitation) return;
              const { error: roleError } = await supabaseAdmin
                .from("user_roles")
                .upsert(
                  { user_id: user.id, role: "admin" },
                  { onConflict: "user_id,role", ignoreDuplicates: true },
                );
              if (roleError) throw roleError;
              const { error: usedError } = await supabaseAdmin
                .from("admin_invitations")
                .update({ used_at: new Date().toISOString(), used_by: user.id })
                .eq("id", invitation.id)
                .is("used_at", null);
              if (usedError) throw usedError;
            },
          },
        },
      },
    });
  }
  return instance;
}
