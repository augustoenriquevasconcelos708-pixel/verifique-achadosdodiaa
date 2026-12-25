import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/webhooks/trexpay")({
  server: { handlers: {
    POST: async ({ request }) => {
      // O aviso só é aceito com o código do pedido ou a assinatura; a aprovação vem da consulta à TrexPay.
      const { handleTrexpayWebhook } = await import("@/lib/trexpay-webhook.server");
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      return handleTrexpayWebhook(request, supabaseAdmin);
    },
  } },
});
