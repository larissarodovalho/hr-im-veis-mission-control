export interface PrecoImovelDados {
  valor?: number | null;
  valor_original?: number | null;
  oportunidade?: boolean | null;
}

/** O preço atual permanece em valor para não alterar filtros, propostas ou relatórios. */
export function temPrecoOportunidade(imovel: PrecoImovelDados): boolean {
  const { valor, valor_original: original } = imovel;
  return imovel.oportunidade === true && typeof valor === "number" && Number.isFinite(valor) && valor > 0
    && typeof original === "number" && Number.isFinite(original) && original > valor;
}

export function validarPrecoOportunidade(valor: string, original: string, oportunidade: boolean): string | null {
  if (!oportunidade || original.trim() === "") return null;
  if (!temPrecoOportunidade({ valor: Number(valor), valor_original: Number(original), oportunidade })) {
    return "O valor de oportunidade deve ser maior que zero e menor que o valor original.";
  }
  return null;
}