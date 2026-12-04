import { describe, expect, it } from "vitest";
import { cabecalhoImovel, imagemCompartilhamento } from "@/lib/siteCompartilhamento";
import type { ImovelSiteDetalhe } from "@/lib/siteImoveis";

const FOTO = "https://exemplo.supabase.co/storage/v1/object/public/imoveis/abc/fachada.jpg";

const imovel: ImovelSiteDetalhe = {
  id: "abc", titulo: "Casa Tuim", tipo: "Casa", bairro: "Condomínio Tuim", cidade: "Sinop", valor: 6000000,
  area_total: 612, area_construida: 335, fotos: [FOTO, "https://exemplo.supabase.co/storage/v1/object/public/imoveis/abc/sala.jpg"],
  codigo: "HR-0001", descricao: "Casa alto padrão.", quartos: 4, suites: 4, banheiros: 5, vagas: 3, caracteristicas: [],
};

const valor = (meta: Array<Record<string, string>>, chave: string) =>
  meta.find((m) => m["property"] === chave || m["name"] === chave)?.["content"];

describe("prévia do link de um imóvel", () => {
  it("usa a foto principal do imóvel, no tamanho de compartilhamento", () => {
    const { meta } = cabecalhoImovel(imovel, "abc");
    const foto = valor(meta, "og:image");
    expect(foto).toBe(imagemCompartilhamento(FOTO));
    expect(foto).toContain("/render/image/public/imoveis/abc/fachada.jpg");
    expect(foto).toContain("width=1200");
    expect(foto).toContain("height=630");
    expect(valor(meta, "twitter:image")).toBe(foto);
  });

  it("traz o nome do imóvel no título e aponta para o endereço do próprio imóvel", () => {
    const { meta, links } = cabecalhoImovel(imovel, "abc");
    expect(valor(meta, "og:title")).toBe("Casa Tuim · HR Imóveis");
    expect(valor(meta, "og:url")).toBe("https://hrimoveis.com/imovel/abc");
    expect(links).toEqual([{ rel: "canonical", href: "https://hrimoveis.com/imovel/abc" }]);
  });

  it("sem foto ou sem imóvel, não define imagem própria", () => {
    expect(valor(cabecalhoImovel({ ...imovel, fotos: [] }, "abc").meta, "og:image")).toBeUndefined();
    expect(valor(cabecalhoImovel(null, "abc").meta, "og:image")).toBeUndefined();
  });
});
