import { Link } from "@/lib/router-compat";
import { imagemOtimizada, IMG_CARD } from "@/lib/imagemOtimizada";
import { linhaAreas, localImovel, type ImovelSite } from "@/lib/siteImoveis";
import PrecoImovel from "@/components/imoveis/PrecoImovel";

/** Cartão de imóvel: foto em quadro 3:2, nome, local, áreas e preço. */
export default function CartaoImovel({ imovel }: { imovel: ImovelSite }) {
  const nome = imovel.titulo?.trim() || imovel.tipo || "Imóvel";
  const local = localImovel(imovel);
  const areas = linhaAreas(imovel);
  const foto = imovel.fotos?.[0];

  return (
    <Link to={`/imovel/${imovel.id}`} className="site-card">
      <div className="site-card-foto">
        {foto && (
          <img
            src={imagemOtimizada(foto, IMG_CARD)}
            alt={local ? `${nome}, ${local}` : nome}
            loading="lazy"
            decoding="async"
          />
        )}
      </div>
      <div className="site-card-identificacao">
        <h3>{nome}</h3>
        {imovel.codigo?.trim() && <span className="site-card-codigo">{imovel.codigo.trim()}</span>}
      </div>
      {local && <p className="site-card-meta">{local}</p>}
      {areas && <p className="site-card-meta">{areas}</p>}
      <p className="site-card-preco"><PrecoImovel imovel={imovel} site /></p>
    </Link>
  );
}
