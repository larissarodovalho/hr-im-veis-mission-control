import { useState } from "react";
import FotosAmpliadas from "@/components/site/FotosAmpliadas";
import type { EmpreendimentoVitrine } from "@/lib/siteCondominios";

/** Galerias clicáveis (1 foto grande + 2 menores) que levam ao WhatsApp do chatbot; usadas em Terrenos e Lançamentos. */
export default function GaleriasEmpreendimentos({ itens, contato, origem, ampliar = false }: {
  itens: readonly EmpreendimentoVitrine[];
  contato: (nome: string) => string;
  origem: string;
  /** Lançamentos: a foto abre ampliada e só o link de baixo leva ao WhatsApp (pedido da Larissa). */
  ampliar?: boolean;
}) {
  const [aberta, setAberta] = useState<{ item: number; foto: number } | null>(null);
  const itemAberto = aberta ? itens[aberta.item] : undefined;
  return (
    <>
      <div className="site-condominios">
        {itens.map((item, indice) => (
          <article key={item.nome} className="site-condominio" aria-label={item.nome}>
            <header className="site-condominio-titulo">
              <h2>{item.nome}</h2>
              <p>{item.local}{item.entregue ? " — entregue" : ""}</p>
            </header>
            <div className="site-condominio-fotos" aria-label={`Galeria de ${item.nome}`}>
              {item.fotos.map((foto, n) => {
                const imagem = (
                  <img src={foto} alt={`${item.nome}, Sinop — foto ${n + 1}`} width={1400} height={933}
                    loading={indice === 0 && n === 0 ? "eager" : "lazy"} decoding="async" />
                );
                return ampliar ? (
                  <button key={foto} type="button" onClick={() => setAberta({ item: indice, foto: n })}
                    aria-label={`Ampliar foto ${n + 1} de ${item.nome}`}>
                    {imagem}
                  </button>
                ) : (
                  <a key={foto} href={contato(item.nome)} target="_blank" rel="noopener noreferrer"
                    aria-label={`Consultar ${item.nome} no WhatsApp — foto ${n + 1}`}>
                    {imagem}
                  </a>
                );
              })}
            </div>
            <a className="site-link site-condominio-contato" href={contato(item.nome)} target="_blank" rel="noopener noreferrer">chamar no whatsapp</a>
          </article>
        ))}
      </div>
      <p className="site-condominios-origem">{origem}</p>
      {aberta && itemAberto && (
        <FotosAmpliadas fotos={[...itemAberto.fotos]} indice={aberta.foto} descricao={itemAberto.nome}
          aoMudar={(foto) => setAberta({ item: aberta.item, foto })} aoFechar={() => setAberta(null)} />
      )}
    </>
  );
}
