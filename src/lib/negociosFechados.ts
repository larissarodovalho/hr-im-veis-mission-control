import { dayKeyCRM } from "@/lib/datetime";

export type VendaFechada = {
  id: string;
  conta_id: string | null;
  imovel_id: string | null;
  cliente_nome: string | null;
  data_venda: string;
  valor_venda: number | null;
  corretor_id: string | null;
  corretor_vendedor_id: string | null;
  corretor_captador_id: string | null;
};

export type Participacao = "vendedor" | "captador" | "todos";

export function diaVenda(v: VendaFechada) {
  return v.data_venda.length === 10 ? v.data_venda : dayKeyCRM(v.data_venda);
}

export function filtrarVendasFechadas(vendas: VendaFechada[], inicio: string, fim: string) {
  return vendas.filter((v) => { const dia = diaVenda(v); return dia && dia >= inicio && dia <= fim; });
}

export function participaDoNegocio(vendedor: string | null | undefined, captador: string | null | undefined, userId: string, papel: Participacao) {
  return userId === "todos" || ((papel === "todos" || papel === "vendedor") && vendedor === userId)
    || ((papel === "todos" || papel === "captador") && captador === userId);
}