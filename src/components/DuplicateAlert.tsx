import { AlertTriangle, Building2, GitMerge, User } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { DuplicateMatch, isStrongMatch } from "@/lib/duplicates";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface Props {
  matches: DuplicateMatch[];
  onIgnore?: (() => void) | undefined;
  onCancel?: (() => void) | undefined;
  cancelLabel?: string | undefined;
  onMerge?: ((match: DuplicateMatch) => void) | undefined;
  merging?: boolean | undefined;
  showActions?: boolean | undefined;
}

const categoriaBadge = (c?: string | null) =>
  c === "carteira" ? "Carteira" : c === "marketing" ? "Marketing" : null;

export default function DuplicateAlert({ matches, onIgnore, onCancel, cancelLabel = "Cancelar", onMerge, merging, showActions }: Props) {
  if (!matches.length) return null;
  const temForte = matches.some(isStrongMatch);
  return (
    <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 space-y-2">
      <div className="flex items-center gap-2 text-sm font-medium text-amber-700 dark:text-amber-400">
        <AlertTriangle className="h-4 w-4" />
        {temForte
          ? "Este contato já existe na base (Carteira/Marketing)"
          : "Já existe um contato com nome parecido"}
      </div>
      <ul className="space-y-1 text-sm">
        {matches.map((m) => {
          const Icon = m.table === "leads" ? User : Building2;
          const path = m.table === "leads" ? `/crm/leads/${m.id}` : `/crm/contas/${m.id}`;
          const by = m.matchedBy
            .map((b) => (b === "email" ? "e-mail" : b === "telefone" ? "telefone" : b === "documento" ? "documento" : "nome"))
            .join(" + ");
          const cat = categoriaBadge(m.categoria);
          return (
            <li key={`${m.table}:${m.id}`} className="flex items-start gap-2">
              <Icon className="h-3.5 w-3.5 mt-0.5 text-muted-foreground" />
              <div className="flex-1">
                <Link to={path} className="font-medium hover:underline" target="_blank">
                  {m.nome}
                </Link>
                {m.table === "contas" && (
                  <Badge variant="outline" className="ml-2 text-[10px]">{cat ?? "Sem categoria"}</Badge>
                )}
                {!isStrongMatch(m) && (
                  <Badge variant="outline" className="ml-1 text-[10px] text-muted-foreground">só aviso</Badge>
                )}
                <span className="text-xs text-muted-foreground ml-2">
                  ({m.table === "leads" ? "Lead" : "Conta"} · {by}
                  {m.etapa ? ` · ${m.etapa}` : ""}
                  {m.responsavel_nome ? ` · resp: ${m.responsavel_nome}` : ""})
                </span>
              </div>
              {onMerge && m.table === "contas" && (

                <Button
                  size="sm"
                  variant="secondary"
                  className="h-7 px-2 text-xs shrink-0"
                  disabled={merging}
                  onClick={() => onMerge(m)}
                >
                  <GitMerge className="h-3.5 w-3.5 mr-1" />
                  {merging ? "Unificando…" : "Unificar"}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {showActions && (
        <div className="flex gap-2 pt-1">
          {onCancel && (
            <Button size="sm" variant="outline" onClick={onCancel}>
              {cancelLabel}
            </Button>
          )}
          {onIgnore && (
            <Button size="sm" variant="secondary" onClick={onIgnore}>
              Cadastrar mesmo assim
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
