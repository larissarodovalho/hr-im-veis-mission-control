import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

// Antes: serviço "meta-test-token". Restrito a administradores (verificado no servidor).
export const metaTestToken = createServerFn({ method: "POST" })
  .handler(async () => {
    const { handler } = await import("@/lib/meta/metaTestToken.server");
    const { executar } = await import("@/lib/edgeAuth.server");
    return executar(handler, getRequestHeader("Authorization"));
  });
