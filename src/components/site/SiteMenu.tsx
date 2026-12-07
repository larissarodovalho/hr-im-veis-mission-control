import { useEffect, useRef } from "react";
import { NavLink } from "@/lib/router-compat";
import CampoBusca from "./CampoBusca";
import { SITE_MENU } from "@/lib/siteConfig";

interface Props {
  aberto: boolean;
  aoFechar: () => void;
  /** Aberto pela lupa do cabeçalho: o cursor já entra no campo de busca. */
  focarBusca?: boolean;
}

/** Menu lateral do site: busca no topo; abre da direita, fecha no X, no véu e com Esc. */
export default function SiteMenu({ aberto, aoFechar, focarBusca = false }: Props) {
  const fecharRef = useRef<HTMLButtonElement>(null);
  const buscaRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!aberto) return;
    (focarBusca ? buscaRef : fecharRef).current?.focus();
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") aoFechar();
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [aberto, aoFechar, focarBusca]);

  return (
    <>
      <div className="site-veu" data-aberto={aberto} onClick={aoFechar} aria-hidden="true" />
      <aside id="site-menu" className="site-menu site-tipo" data-aberto={aberto} aria-label="Menu do site">
        <button ref={fecharRef} type="button" className="site-fechar" onClick={aoFechar} aria-label="Fechar menu" />
        <CampoBusca ref={buscaRef} id="site-menu-busca" aoBuscar={aoFechar} />
        <p className="site-busca-dica">ex.: casa com 3 quartos</p>
        <nav aria-label="Principal">
          <ul>
            {SITE_MENU.map((item) => (
              <li key={item.para}>
                <NavLink to={item.para} onClick={aoFechar}>
                  {item.rotulo}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
    </>
  );
}
