import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

// Antes: serviço "meta-webhook-health". Restrito a administradores (verificado no servidor).
export const metaWebhookHealth = createServerFn({ method: "POST" })
  .handler(async () => {
    const { handler } = await import("@/lib/meta/metaWebhookHealth.server");
    const { executar } = await import("@/lib/edgeAuth.server");
    return executar(handler, getRequestHeader("Authorization"));
  });
