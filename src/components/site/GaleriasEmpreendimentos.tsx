import type { EmpreendimentoVitrine } from "@/lib/siteCondominios";

/** Galerias clicáveis (1 foto grande + 2 menores) que levam ao WhatsApp do chatbot; usadas em Terrenos e Lançamentos. */
export default function GaleriasEmpreendimentos({ itens, contato, origem }: {
  itens: readonly EmpreendimentoVitrine[];
  contato: (nome: string) => string;
  origem: string;
}) {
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
              {item.fotos.map((foto, n) => (
                <a key={foto} href={contato(item.nome)} target="_blank" rel="noopener noreferrer"
                  aria-label={`Consultar ${item.nome} no WhatsApp — foto ${n + 1}`}>
                  <img src={foto} alt={`${item.nome}, Sinop — foto ${n + 1}`} width={1400} height={933}
                    loading={indice === 0 && n === 0 ? "eager" : "lazy"} decoding="async" />
                </a>
              ))}
            </div>
            <a className="site-link site-condominio-contato" href={contato(item.nome)} target="_blank" rel="noopener noreferrer">chamar no whatsapp</a>
          </article>
        ))}
      </div>
      <p className="site-condominios-origem">{origem}</p>
    </>
  );
}
