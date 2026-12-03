import { useEffect } from "react";

/** Define o título da aba enquanto a página está aberta e devolve o anterior ao sair. */
export function useTituloPagina(titulo: string) {
  useEffect(() => {
    const anterior = document.title;
    document.title = `${titulo} · HR Imóveis`;
    return () => {
      document.title = anterior;
    };
  }, [titulo]);
}
