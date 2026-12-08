import { useEffect, useRef, useState, type FormEvent } from "react";
import { limparNomeContato, linkWhatsAppComNome } from "@/lib/siteConfig";

const CHAVE = "hr-site-nome";

/** Lido só depois de um clique, nunca na renderização (a página também é montada no servidor). */
export function nomeLembrado(): string {
  try {
    return window.localStorage.getItem(CHAVE) ?? "";
  } catch {
    return "";
  }
}

/**
 * Etapa de nome antes do WhatsApp (pedido da Larissa em 08/12/2026): o nome vai escrito na mensagem
 * e o CRM o usa no cadastro quando a conversa chega. O botão final é uma âncora nativa.
 */
export default function PedirNomeWhatsapp({ href, origem, nomeInicial, aoFechar }: {
  href: string;
  origem: string;
  nomeInicial: string;
  aoFechar: () => void;
}) {
  const [nome, setNome] = useState(nomeInicial);
  const linkRef = useRef<HTMLAnchorElement>(null);
  const limpo = limparNomeContato(nome);

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") aoFechar();
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [aoFechar]);

  const aoEnviar = (e: FormEvent) => {
    e.preventDefault();
    linkRef.current?.click();
  };

  const aoContinuar = () => {
    if (!limpo) return;
    try {
      window.localStorage.setItem(CHAVE, limpo);
    } catch {
      // Sem armazenamento (modo privado): apenas não lembra o nome.
    }
    // Fecha depois que o navegador abriu o link.
    window.setTimeout(aoFechar, 0);
  };

  return (
    <div className="site-nome site-tipo" role="dialog" aria-modal="true" aria-labelledby="site-nome-titulo"
      onClick={(e) => { if (e.target === e.currentTarget) aoFechar(); }}>
      <form className="site-nome-caixa" onSubmit={aoEnviar}>
        <button type="button" className="site-fechar" onClick={aoFechar} aria-label="Fechar" />
        <h2 id="site-nome-titulo">como podemos chamar você?</h2>
        <label className="site-busca">
          <span className="sr-only">seu nome</span>
          <input type="text" name="nome" autoComplete="name" maxLength={80} placeholder="seu nome" autoFocus
            value={nome} onChange={(e) => setNome(e.target.value)} />
        </label>
        {limpo ? (
          <a ref={linkRef} data-whatsapp-final="" className="site-link" href={linkWhatsAppComNome(href, limpo, origem)}
            target="_blank" rel="noopener noreferrer" onClick={aoContinuar}>
            continuar no whatsapp
          </a>
        ) : (
          <span className="site-link site-nome-espera" aria-disabled="true">continuar no whatsapp</span>
        )}
      </form>
    </div>
  );
}
