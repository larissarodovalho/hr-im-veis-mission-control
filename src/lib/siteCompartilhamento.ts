import { localImovel, precoImovel, type ImovelSiteDetalhe } from "@/lib/siteImoveis";

/** Endereço oficial do site, usado nos links compartilhados. */
export const SITE_URL = "https://hrimoveis.com";

const PUBLIC_MARK = "/storage/v1/object/public/";
const RENDER_MARK = "/storage/v1/render/image/public/";

/** Foto no tamanho que WhatsApp e redes sociais pedem (1200 × 630), leve o bastante para aparecer na prévia. */
export function imagemCompartilhamento(url: string | null | undefined): string | null {
  if (!url) return null;
  if (!url.includes(PUBLIC_MARK)) return url;
  const base = url.split("?")[0] ?? url;
  return `${base.replace(PUBLIC_MARK, RENDER_MARK)}?width=1200&height=630&resize=cover&quality=75`;
}

/** Texto curto da prévia: local, preço e o começo da descrição. */
export function descricaoCompartilhamento(
  imovel: Pick<ImovelSiteDetalhe, "bairro" | "cidade" | "valor" | "descricao">,
): string {
  const partes = [localImovel(imovel), precoImovel(imovel.valor)].filter(Boolean);
  const descricao = imovel.descricao?.replace(/\s+/g, " ").trim();
  if (descricao) partes.push(descricao);
  const texto = partes.join(" · ");
  return texto.length > 200 ? `${texto.slice(0, 197).trimEnd()}…` : texto;
}

/** Título, descrição e foto principal do imóvel para o link compartilhado. */
export function cabecalhoImovel(imovel: ImovelSiteDetalhe | null, id: string) {
  const url = `${SITE_URL}/imovel/${id}`;
  const links = [{ rel: "canonical", href: url }];
  if (!imovel) return { meta: [{ property: "og:url", content: url }], links };

  const nome = imovel.titulo?.trim() || imovel.tipo || "Imóvel";
  const titulo = `${nome} · HR Imóveis`;
  const descricao = descricaoCompartilhamento(imovel);
  const foto = imagemCompartilhamento(imovel.fotos?.find(Boolean));
  return {
    meta: [
      { title: titulo },
      { name: "description", content: descricao },
      { property: "og:title", content: titulo },
      { property: "og:description", content: descricao },
      { property: "og:url", content: url },
      { name: "twitter:title", content: titulo },
      { name: "twitter:description", content: descricao },
      ...(foto
        ? [
            { property: "og:image", content: foto },
            { property: "og:image:width", content: "1200" },
            { property: "og:image:height", content: "630" },
            { name: "twitter:image", content: foto },
          ]
        : []),
    ],
    links,
  };
}
