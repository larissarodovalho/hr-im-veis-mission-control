import { useId } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { limparBairro, padronizarBairro } from "@/lib/bairros";

/** Campo de bairro do cadastro de imóveis: sugere os nomes já cadastrados e, ao sair do campo, usa o nome existente. */
export function BairroInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const listaId = useId();
  const { data: bairros = [] } = useQuery({
    queryKey: ["imoveis-bairros"],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("imoveis").select("bairro").not("bairro", "is", null).limit(5000);
      if (error) throw error;
      return [...new Set((data ?? []).map((d) => limparBairro(d.bairro)).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));
    },
  });
  return (
    <>
      <Input
        list={listaId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => {
          const padrao = padronizarBairro(value, bairros);
          if (padrao !== value) onChange(padrao);
        }}
      />
      <datalist id={listaId}>{bairros.map((b) => <option key={b} value={b} />)}</datalist>
    </>
  );
}
