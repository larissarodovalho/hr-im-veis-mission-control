import { describe, expect, it } from "vitest";
import { limparBairro, padronizarBairro } from "@/lib/bairros";

const existentes = ["Condomínio Alameda das Cores", "Aquarela das Artes", "Jardim Maringá", "Jardim Maringá ll", "Residencial Paris", "Edifício Paris"];

describe("padronização de bairros", () => {
  it("remove espaços e vírgulas sobrando e expande abreviações", () => {
    expect(limparBairro(" Aquarela das  Artes, ")).toBe("Aquarela das Artes");
    expect(limparBairro("Jd. Portinari")).toBe("Jardim Portinari");
    expect(limparBairro("Res. Recanto Suíço")).toBe("Residencial Recanto Suíço");
  });
  it("usa o nome completo já cadastrado quando falta o prefixo", () => {
    expect(padronizarBairro("Alameda das Cores ", existentes)).toBe("Condomínio Alameda das Cores");
    expect(padronizarBairro("maringa", existentes)).toBe("Jardim Maringá");
  });
  it("ignora maiúsculas e acentos ao reconhecer um nome cadastrado", () => {
    expect(padronizarBairro("condominio alameda das cores", existentes)).toBe("Condomínio Alameda das Cores");
    expect(padronizarBairro("Jd. Maringá", existentes)).toBe("Jardim Maringá");
  });
  it("não junta bairros diferentes", () => {
    expect(padronizarBairro("Jardim Maringá ll", existentes)).toBe("Jardim Maringá ll");
    expect(padronizarBairro("Jardim Paris", existentes)).toBe("Jardim Paris");
    expect(padronizarBairro("Paris", existentes)).toBe("Paris");
    expect(padronizarBairro("Bairro Novo", existentes)).toBe("Bairro Novo");
  });
});
