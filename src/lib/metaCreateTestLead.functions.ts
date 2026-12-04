import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";

// Antes: serviço "meta-create-test-lead". Restrito a administradores (verificado no servidor).
export const metaCreateTestLead = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ form_id: z.string().min(1).max(64) }).parse(input))
  .handler(async ({ data }) => {
    const { handler } = await import("@/lib/meta/metaCreateTestLead.server");
    const { executar } = await import("@/lib/edgeAuth.server");
    return executar(handler, getRequestHeader("Authorization"), data);
  });
