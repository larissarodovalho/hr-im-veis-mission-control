import { supabase } from "@/integrations/supabase/client";
import { perfilParaRelatorio } from "@/lib/usuariosRelatorios";

/** Includes disabled users: reports are historical, not operational assignment lists. */
export async function consultarPerfisRelatorios() {
  const resultado = await supabase.from("profiles").select("user_id, nome, ativo");
  return {
    ...resultado,
    data: resultado.data?.map(perfilParaRelatorio) ?? null,
  };
}