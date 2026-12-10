import { useState } from "react";
import FotosAmpliadas from "@/components/site/FotosAmpliadas";
import type { EmpreendimentoVitrine } from "@/lib/siteCondominios";

/** Galerias (1 foto grande + 2 menores): a foto abre ampliada e só o link de baixo leva ao WhatsApp do chatbot (pedido da Larissa); usadas em Terrenos e Lançamentos. */
export default function GaleriasEmpreendimentos({ itens, contato, origem, fotoPrincipalInteira = false }: {
  itens: readonly EmpreendimentoVitrine[];
  contato: (nome: string) => string;
  origem: string;
  fotoPrincipalInteira?: boolean;
}) {
  const [aberta, setAberta] = useState<{ item: number; foto: number } | null>(null);
  const itemAberto = aberta ? itens[aberta.item] : undefined;
  return (
    <>
      <div className="site-condominios">
        {itens.map((item, indice) => (
          <article key={item.nome} className="site-condominio" aria-label={item.nome} data-origem-whatsapp={item.nome}>
            <header className="site-condominio-titulo">
              <h2>{item.nome}</h2>
              <p>{item.local}{item.entregue ? " — entregue" : ""}</p>
            </header>
            <div className={`site-condominio-fotos${fotoPrincipalInteira ? " site-condominio-capa-inteira" : ""}`} aria-label={`Galeria de ${item.nome}`}>
              {item.fotos.map((foto, n) => {
                const imagem = (
                  <img src={foto} style={n === 0 && item.posicaoCapa ? { objectPosition: item.posicaoCapa } : undefined} alt={`${item.nome}, ${item.cidade} — foto ${n + 1}`} width={1400} height={933}
                    loading={indice === 0 && n === 0 ? "eager" : "lazy"} decoding="async" />
                );
                const mais = n === item.fotos.length - 1 ? item.fotosExtras.length : 0;
                return (
                  <button key={foto} type="button" onClick={() => setAberta({ item: indice, foto: n })}
                    aria-label={mais ? `Ver mais ${mais} fotos de ${item.nome}` : `Ampliar foto ${n + 1} de ${item.nome}`}>
                    {imagem}
                    {mais > 0 && <span className="site-condominio-mais" aria-hidden="true">+</span>}
                  </button>
                );
              })}
            </div>
            <a className="site-link site-condominio-contato" href={contato(item.nome)} target="_blank" rel="noopener noreferrer">chamar no whatsapp</a>
          </article>
        ))}
      </div>
      <p className="site-condominios-origem">{origem}</p>
      {aberta && itemAberto && (
        <FotosAmpliadas fotos={[...itemAberto.fotos, ...itemAberto.fotosExtras]} indice={aberta.foto} descricao={itemAberto.nome}
          aoMudar={(foto) => setAberta({ item: aberta.item, foto })} aoFechar={() => setAberta(null)} />
      )}
    </>
  );
}
