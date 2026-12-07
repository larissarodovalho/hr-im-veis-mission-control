import { describe, expect, it } from "vitest";
import { imagemPrevia, previaImovel } from "@/lib/siteImovelPrevia";
import type { ImovelSiteDetalhe } from "@/lib/siteImoveis";

const FOTO = "https://x.supabase.co/storage/v1/object/public/imoveis/a/capa.jpg";

const imovel: ImovelSiteDetalhe = {
  id: "1", codigo: "HR-0001", titulo: "Casa Maringá", tipo: "Casa", bairro: "Jardim Maringá", cidade: "Sinop",
  valor: 2600000, area_total: 765, area_construida: 250, fotos: [FOTO, "https://x/outra.jpg"],
  descricao: null, quartos: 3, suites: 0, banheiros: 4, vagas: 4, caracteristicas: null,
};

describe("prévia do link do imóvel", () => {
  it("usa a foto de capa do imóvel no tamanho de prévia (1200x630)", () => {
    const previa = previaImovel(imovel);
    expect(previa.titulo).toBe("Casa Maringá · HR Imóveis");
    expect(previa.imagem).toContain("/storage/v1/render/image/public/imoveis/a/capa.jpg");
    expect(previa.imagem).toContain("width=1200");
    expect(previa.imagem).toContain("height=630");
  });

  it("não inventa imagem quando o imóvel não tem foto", () => {
    expect(previaImovel({ ...imovel, fotos: [] }).imagem).toBeNull();
    expect(imagemPrevia(null)).toBeNull();
  });
});
