import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

// Antes: serviço "meta-force-subscribe". Restrito a administradores (verificado no servidor).
export const metaForceSubscribe = createServerFn({ method: "POST" })
  .handler(async () => {
    const { handler } = await import("@/lib/meta/metaForceSubscribe.server");
    const { executar } = await import("@/lib/edgeAuth.server");
    return executar(handler, getRequestHeader("Authorization"));
  });
