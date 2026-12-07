import { forwardRef, type FormEvent } from "react";
import { useNavigate } from "@/lib/router-compat";
import IconeLupa from "./IconeLupa";
import { BUSCA_TAMANHO_MAXIMO } from "@/lib/siteBusca";

interface Props {
  id: string;
  inicial?: string;
  className?: string;
  aoBuscar?: () => void;
}

/** Campo de busca do site: leva o texto para a página de resultados. */
const CampoBusca = forwardRef<HTMLInputElement, Props>(({ id, inicial = "", className = "", aoBuscar }, ref) => {
  const navigate = useNavigate();

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const texto = String(new FormData(e.currentTarget).get("q") ?? "").trim();
    if (!texto) return;
    navigate(`/busca?q=${encodeURIComponent(texto)}`);
    aoBuscar?.();
  };

  return (
    <form className={`site-busca ${className}`} role="search" onSubmit={enviar}>
      <label htmlFor={id} className="sr-only">Buscar imóvel</label>
      <input
        ref={ref}
        id={id}
        name="q"
        type="search"
        defaultValue={inicial}
        placeholder="buscar imóvel"
        maxLength={BUSCA_TAMANHO_MAXIMO}
        autoComplete="off"
        enterKeyHint="search"
      />
      <button type="submit" aria-label="Buscar">
        <IconeLupa />
      </button>
    </form>
  );
});
CampoBusca.displayName = "CampoBusca";
export default CampoBusca;
