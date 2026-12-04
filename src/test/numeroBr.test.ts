import { describe, expect, it } from "vitest";
import { formatarNumeroBr, parseNumeroBr } from "@/lib/numeroBr";

describe("metragem no padrão brasileiro", () => {
  it("lê metragens acima de mil com ponto de milhar e vírgula decimal", () => {
    expect(parseNumeroBr("1.718,30")).toBe(1718.3);
    expect(parseNumeroBr("1.138,96")).toBe(1138.96);
    expect(parseNumeroBr("1718,30")).toBe(1718.3);
  });

  it("trata ponto sozinho com três dígitos como milhar, não como decimal", () => {
    expect(parseNumeroBr("1.718")).toBe(1718);
    expect(parseNumeroBr("12.500.000")).toBe(12500000);
  });

  it("aceita valores simples e decimais com ponto", () => {
    expect(parseNumeroBr("370")).toBe(370);
    expect(parseNumeroBr("370,91")).toBe(370.91);
    expect(parseNumeroBr("250.5")).toBe(250.5);
  });

  it("devolve null para vazio ou inválido", () => {
    expect(parseNumeroBr("")).toBeNull();
    expect(parseNumeroBr(null)).toBeNull();
    expect(parseNumeroBr("1,2,3")).toBeNull();
    expect(parseNumeroBr("abc")).toBeNull();
  });

  it("mostra a metragem com ponto e vírgula", () => {
    expect(formatarNumeroBr(1718.3)).toBe("1.718,30");
    expect(formatarNumeroBr(1138.96)).toBe("1.138,96");
    expect(formatarNumeroBr(558)).toBe("558");
    expect(formatarNumeroBr(null)).toBe("");
  });
});
