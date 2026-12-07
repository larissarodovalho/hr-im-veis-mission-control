import { formatBRL } from "@/lib/format";
import { temPrecoOportunidade, type PrecoImovelDados } from "@/lib/imovelPreco";

export default function PrecoImovel({ imovel, site = false }: { imovel: PrecoImovelDados; site?: boolean }) {
  const promocao = temPrecoOportunidade(imovel);
  const atual = site && !(Number(imovel.valor) > 0) ? "Consulte o valor" : formatBRL(imovel.valor);
  return (
    <span className={site ? "site-preco-valores" : "flex min-w-0 flex-col gap-1"}>
      {promocao && <span className={site ? "site-preco-anterior" : "text-xs font-normal text-muted-foreground"}>De <s>{formatBRL(imovel.valor_original)}</s></span>}
      <span className={site ? "site-preco-atual" : "font-semibold text-primary"}>{promocao ? "Por " : ""}{atual}</span>
    </span>
  );
}