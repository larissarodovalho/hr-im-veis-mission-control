import { useState } from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { cn } from "@/lib/utils";
import type { ImovelOpcao } from "@/hooks/useImoveisOpcoes";

/** Seleção de um ou mais imóveis, com busca por código ou nome. */
export default function ImoveisMultiSelect({
  value, onChange, options, loading,
}: {
  value: string[];
  onChange: (ids: string[]) => void;
  options: ImovelOpcao[];
  loading?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const alternar = (id: string) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  const nome = (id: string) => options.find((o) => o.id === id)?.nome ?? "Imóvel";

  return (
    <div className="space-y-2">
      <Popover modal open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" role="combobox" aria-expanded={open} aria-label="Imóveis da visita" className="w-full justify-between font-normal">
            <span className={cn("truncate", !value.length && "text-muted-foreground")}>
              {value.length === 0 ? "Selecionar imóveis..." : value.length === 1 ? nome(value[0]!) : `${value.length} imóveis selecionados`}
            </span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
          <Command>
            <CommandInput placeholder="Buscar por código ou nome..." />
            <CommandList>
              <CommandEmpty>{loading ? "Carregando..." : "Nenhum imóvel encontrado."}</CommandEmpty>
              <CommandGroup>
                {options.map((o) => (
                  <CommandItem key={o.id} value={o.nome} onSelect={() => alternar(o.id)}>
                    <Check className={cn("mr-2 h-4 w-4", value.includes(o.id) ? "opacity-100" : "opacity-0")} />
                    {o.nome}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((id) => (
            <Badge key={id} variant="secondary" className="gap-1 font-normal max-w-full">
              <span className="truncate">{nome(id)}</span>
              <button type="button" onClick={() => alternar(id)} aria-label={`Remover ${nome(id)}`} className="shrink-0 hover:text-destructive">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
