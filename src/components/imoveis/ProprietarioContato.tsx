import type { ProprietarioImovel } from "@/lib/imovelProprietarios";

export default function ProprietarioContato({ proprietario, vinculado }: { proprietario: ProprietarioImovel | undefined; vinculado: boolean }) {
  return (
    <div className="space-y-0.5 break-words">
      <div>Proprietário: <span className="text-foreground">{proprietario?.nome || (vinculado ? "Proprietário não disponível" : "Sem proprietário vinculado")}</span></div>
      {proprietario && <div>Contato: {proprietario.telefone
        ? <a className="text-foreground underline underline-offset-2" href={`tel:${proprietario.telefone.replace(/[^+\d]/g, "")}`} onClick={e => e.stopPropagation()}>{proprietario.telefone}</a>
        : <span>Telefone não informado</span>}</div>}
    </div>
  );
}