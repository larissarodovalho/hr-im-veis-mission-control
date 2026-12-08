import { describe, expect, it } from "vitest";
import { codigoDaBusca, filtrarBusca, FILTROS_VAZIOS, interpretarBuscaLocal, type ImovelBusca } from "@/lib/siteBusca";

const imovel = (dados: Partial<ImovelBusca>): ImovelBusca => ({
  id: "x", codigo: null, titulo: null, descricao: null, tipo: "Casa", bairro: null, cidade: "Sinop", valor: null,
  area_total: null, area_construida: null, quartos: 0, suites: 0, banheiros: 0, vagas: 0, caracteristicas: [], fotos: [],
  oportunidade: false, lancamento: false, ...dados,
});

const itens = [
  imovel({ id: "casa3", tipo: "Casa", quartos: 3, valor: 1_500_000, bairro: "Condomínio Carpe Diem " }),
  imovel({ id: "casa2", tipo: "Casa", quartos: 2, valor: 1_100_000, bairro: "Centro" }),
  imovel({ id: "sobrado4", tipo: "Sobrado", quartos: 4, valor: 3_900_000, bairro: "Aquarela das Artes,", caracteristicas: ["Piscina"] }),
  imovel({ id: "ap3", tipo: "Apartamento", quartos: 0, suites: 3, valor: 2_000_000, bairro: "Centro" }),
  imovel({ id: "casa-sem-valor", tipo: "Casa", quartos: 5, valor: null, bairro: "Centro" }),
];
const ids = (filtros: Partial<typeof FILTROS_VAZIOS>) => filtrarBusca(itens, { ...FILTROS_VAZIOS, ...filtros }).map(i => i.id);

describe("busca do site", () => {
  it('"casa com 3 quartos" filtra casas e sobrados com exatamente 3 quartos', () => {
    const filtros = interpretarBuscaLocal("casa com 3 quartos");
    expect(filtros.tipos).toEqual(["Casa", "Sobrado"]);
    expect(filtros.quartos).toBe(3);
    expect(filtros.palavras).toEqual([]);
    expect(filtrarBusca(itens, filtros).map(i => i.id)).toEqual(["casa3"]);
  });

  it('"3 suítes" não traz imóveis de 4 ou mais', () => {
    const filtros = interpretarBuscaLocal("3 suítes");
    expect(filtros.quartos).toBe(3);
    expect(filtrarBusca(itens, filtros).map(i => i.id)).toEqual(["casa3", "ap3"]);
    expect(filtrarBusca(itens, interpretarBuscaLocal("3 ou mais quartos")).map(i => i.id)).toEqual(["casa3", "ap3"]);
  });

  it("banheiros e vagas também são quantidade exata", () => {
    const lista = [
      imovel({ id: "v2", banheiros: 2, vagas: 2 }),
      imovel({ id: "v3", banheiros: 3, vagas: 3 }),
      imovel({ id: "v4", banheiros: 4, vagas: 4 }),
    ];
    const achar = (texto: string) => filtrarBusca(lista, interpretarBuscaLocal(texto)).map(i => i.id);
    expect(achar("3 banheiros")).toEqual(["v3"]);
    expect(achar("2 vagas")).toEqual(["v2"]);
    expect(achar("garagem para 3 carros")).toEqual(["v3"]);
  });

  it("conta suítes como quartos", () => {
    expect(ids({ tipos: ["Apartamento"], quartos: 3 })).toEqual(["ap3"]);
    expect(interpretarBuscaLocal("apartamento 3 suítes").quartos).toBe(3);
  });

  it("lê o teto de valor e deixa de fora imóveis sem preço", () => {
    const filtros = interpretarBuscaLocal("sobrado até 4 milhões");
    expect(filtros).toMatchObject({ tipos: ["Sobrado"], valorMax: 4_000_000, valorMin: null });
    expect(interpretarBuscaLocal("casa a partir de 1,5 milhão").valorMin).toBe(1_500_000);
    expect(interpretarBuscaLocal("até 800 mil").valorMax).toBe(800_000);
    expect(ids({ valorMax: 1_500_000 })).toEqual(["casa3", "casa2"]);
  });

  it("compara bairro sem depender de espaços, vírgulas e acentos", () => {
    expect(ids({ bairros: ["Condominio Carpe Diem"] })).toEqual(["casa3"]);
    expect(ids({ bairros: ["Aquarela das Artes"] })).toEqual(["sobrado4"]);
  });

  it("procura as palavras restantes no anúncio", () => {
    expect(interpretarBuscaLocal("casa com piscina no aquarela").palavras).toEqual(["piscina", "aquarela"]);
    expect(ids({ palavras: ["piscina", "aquarela"] })).toEqual(["sobrado4"]);
  });

  it("reconhece somente códigos de imóvel", () => {
    expect(codigoDaBusca("hr-128")).toBe("HR-0128");
    expect(codigoDaBusca(" HR 0007 ")).toBe("HR-0007");
    expect(codigoDaBusca("0128")).toBe("HR-0128");
    expect(codigoDaBusca("casa com 3 quartos")).toBeNull();
    expect(codigoDaBusca("3")).toBeNull();
  });
});

describe("busca por metragem", () => {
  it("considera a área útil do apartamento que só tem essa metragem", () => {
    const aps = [
      imovel({ id: "ap144", tipo: "Apartamento", area_util: 144.1 }),
      imovel({ id: "ap90", tipo: "Apartamento", area_util: 90 }),
    ];
    expect(filtrarBusca(aps, { ...FILTROS_VAZIOS, areaMin: 120 }).map(i => i.id)).toEqual(["ap144"]);
  });
});
