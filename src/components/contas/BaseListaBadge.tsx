import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { listaDaConta, rotuloBase } from "@/lib/filaRodizio";

// Uma única consulta dos nomes das listas serve todos os cartões da tela
let listasCarregando: Promise<string[]> | null = null;
const carregarListas = () =>
  (listasCarregando ??= Promise.resolve(supabase.rpc("fila_rodizio_listas")).then(({ data, error }) => {
    if (error) { listasCarregando = null; return []; }
    return data ?? [];
  }));

/** Selo "Base <lista>" da conta que veio de uma lista importada para a fila do rodízio. */
export default function BaseListaBadge({ tags, className }: { tags: string[] | null | undefined; className?: string }) {
  const [listas, setListas] = useState<string[]>([]);

  useEffect(() => {
    let vivo = true;
    carregarListas().then((l) => { if (vivo) setListas(l); });
    return () => { vivo = false; };
  }, []);

  const lista = listaDaConta(tags, listas);
  if (!lista) return null;
  return (
    <Badge
      variant="outline"
      className={`bg-emerald-500/10 text-emerald-700 border-emerald-500/30 ${className ?? ""}`}
      title="Cliente da lista importada para a fila do rodízio"
    >
      🏠 {rotuloBase(lista)}
    </Badge>
  );
}
