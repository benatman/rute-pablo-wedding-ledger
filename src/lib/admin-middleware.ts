import { createMiddleware } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Exige sessão válida e papel de administrador antes de qualquer trabalho privilegiado. */
export const requireAdmin = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ next, context }) => {
    const { data, error } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (error) throw new Error("Não foi possível verificar a permissão");
    if (data !== true) throw new Error("Forbidden: acesso restrito aos administradores");
    return next();
  });
