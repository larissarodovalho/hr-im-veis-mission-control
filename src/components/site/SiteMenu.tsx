import { useEffect, useRef } from "react";
import { NavLink } from "@/lib/router-compat";
import { SITE_MENU } from "@/lib/siteConfig";

interface Props {
  aberto: boolean;
  aoFechar: () => void;
}

/** Menu lateral do site: abre da direita, fecha no X, no véu e com Esc. */
export default function SiteMenu({ aberto, aoFechar }: Props) {
  const fecharRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;
    fecharRef.current?.focus();
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") aoFechar();
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [aberto, aoFechar]);

  return (
    <>
      <div className="site-veu" data-aberto={aberto} onClick={aoFechar} aria-hidden="true" />
      <aside id="site-menu" className="site-menu site-tipo" data-aberto={aberto} aria-label="Menu do site">
        <button ref={fecharRef} type="button" className="site-fechar" onClick={aoFechar} aria-label="Fechar menu" />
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
