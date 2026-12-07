import { imagemOtimizada } from "@/lib/imagemOtimizada";
import { fichaImovel, localImovel, precoImovel, type ImovelSiteDetalhe } from "@/lib/siteImoveis";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Endereço público do site, usado nos links que as prévias (WhatsApp etc.) leem. */
export const SITE_ORIGEM = "https://hrimoveis.com";

/**
 * Lê um imóvel publicado direto da API pública, sem o cliente do navegador,
 * para funcionar igual no servidor (prévia do link) e no navegador.
 * Devolve null quando o imóvel não existe, não está publicado ou a leitura falha.
 */
export async function carregarImovelPublico(id: string): Promise<ImovelSiteDetalhe | null> {
  if (!UUID.test(id)) return null;
  const base = import.meta.env.VITE_SUPABASE_URL;
  const chave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!base || !chave) return null;
  try {
    const resposta = await fetch(`${base}/rest/v1/imoveis_public?id=eq.${id}&select=*&limit=1`, {
      headers: { apikey: chave, Accept: "application/json" },
    });
    if (!resposta.ok) return null;
    const linhas = (await resposta.json()) as ImovelSiteDetalhe[];
    return linhas[0] ?? null;
  } catch {
    return null;
  }
}

export interface PreviaLink {
  titulo: string;
  descricao: string;
  /** Foto de capa em 1200x630, ou null quando o imóvel não tem foto. */
  imagem: string | null;
}

/** Foto no tamanho que WhatsApp e redes sociais pedem para a prévia de link. */
export function imagemPrevia(foto: string | null | undefined): string | null {
  if (!foto) return null;
  return imagemOtimizada(foto, { width: 1200, height: 630, quality: 70, resize: "cover" }) || null;
}

/** Título, resumo e foto de capa que aparecem quando o link do imóvel é enviado. */
export function previaImovel(imovel: ImovelSiteDetalhe): PreviaLink {
  const nome = imovel.titulo?.trim() || imovel.tipo?.trim() || "Imóvel";
  const ficha = fichaImovel(imovel)
    .map((item) => `${item.valor} ${item.rotulo}`)
    .join(", ");
  const partes = [localImovel(imovel), ficha, imovel.valor ? precoImovel(imovel.valor) : ""].filter(Boolean);
  const resumo = partes.join(" · ") || "Imóvel de alto padrão em Sinop, MT.";
  return {
    titulo: `${nome} · HR Imóveis`,
    descricao: resumo.length > 200 ? `${resumo.slice(0, 197)}...` : resumo,
    imagem: imagemPrevia(imovel.fotos?.find(Boolean)),
  };
}
