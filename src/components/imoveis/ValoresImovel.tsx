import { CurrencyInput } from "@/components/ui/currency-input";
import { Label } from "@/components/ui/label";

interface Props {
  prefixo: string;
  oportunidade: boolean;
  valor: string;
  original: string;
  aoAlterarValor: (valor: string) => void;
  aoAlterarOriginal: (valor: string) => void;
}

export default function ValoresImovel({ prefixo, oportunidade, valor, original, aoAlterarValor, aoAlterarOriginal }: Props) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {oportunidade && <div>
        <Label htmlFor={`${prefixo}-valor-original`}>Valor original (R$)</Label>
        <CurrencyInput id={`${prefixo}-valor-original`} value={original} onChange={aoAlterarOriginal} />
      </div>}
      <div>
        <Label htmlFor={`${prefixo}-valor`}>{oportunidade ? "Valor de oportunidade (R$)" : "Valor (R$)"}</Label>
        <CurrencyInput id={`${prefixo}-valor`} value={valor} onChange={aoAlterarValor} />
      </div>
    </div>
  );
}