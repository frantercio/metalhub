import { describe, expect, it } from "vitest";
import { formatBRL, parseBRLToCents } from "./money";

describe("formatBRL", () => {
  it("formata valor em reais", () => {
    const formatted = formatBRL(123456);
    expect(formatted).toContain("R$");
    expect(formatted).toContain("1.234,56");
  });
  it("retorna 'A combinar' para valor nulo", () => {
    expect(formatBRL(null)).toBe("A combinar");
    expect(formatBRL(undefined)).toBe("A combinar");
  });
});

describe("parseBRLToCents", () => {
  it("converte string brasileira para centavos", () => {
    expect(parseBRLToCents("1.234,56")).toBe(123456);
    expect(parseBRLToCents("0,00")).toBe(0);
    expect(parseBRLToCents("R$ 450,00")).toBe(45000);
  });
  it("retorna null para entrada inválida", () => {
    expect(parseBRLToCents(null)).toBeNull();
    expect(parseBRLToCents("")).toBeNull();
    expect(parseBRLToCents("abc")).toBeNull();
  });
});
