import { describe, expect, it } from "vitest";
import { imagemOtimizada, srcSetOtimizado, IMG_CARD, IMG_GALERIA, IMG_HERO, IMG_THUMB } from "@/lib/imagemOtimizada";

const FOTO = "https://exemplo.supabase.co/storage/v1/object/public/imoveis/pasta/casa.jpg";

describe("fotos reduzidas dos imóveis", () => {
  it("pede a foto inteira em todos os tamanhos, sem corte do servidor", () => {
    for (const tamanho of [IMG_THUMB, IMG_CARD, IMG_GALERIA, IMG_HERO]) {
      const url = new URL(imagemOtimizada(FOTO, tamanho));
      expect(url.pathname).toContain("/storage/v1/render/image/public/");
      expect(url.searchParams.get("resize")).toBe("contain");
      expect(url.searchParams.get("width")).toBe(String(tamanho.width));
      expect(url.searchParams.has("height")).toBe(false);
    }
  });

  it("mantém a foto inteira em cada versão do srcSet", () => {
    const versoes = srcSetOtimizado(FOTO, [1280, 1920])!.split(", ");
    expect(versoes).toHaveLength(3);
    expect(versoes[0]).toContain("resize=contain");
    expect(versoes[1]).toContain("resize=contain");
    expect(versoes[2]).toBe(`${FOTO} 4000w`);
  });

  it("não altera endereços de fora do armazenamento", () => {
    expect(imagemOtimizada("https://outro.site/casa.jpg")).toBe("https://outro.site/casa.jpg");
  });
});
