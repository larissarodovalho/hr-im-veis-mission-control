import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

// Antes: serviço "meta-debug-subscription". Restrito a administradores (verificado no servidor).
export const metaDebugSubscription = createServerFn({ method: "POST" })
  .handler(async () => {
    const { handler } = await import("@/lib/meta/metaDebugSubscription.server");
    const { executar } = await import("@/lib/edgeAuth.server");
    return executar(handler, getRequestHeader("Authorization"));
  });
