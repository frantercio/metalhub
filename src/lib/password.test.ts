import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";

describe("hashPassword / verifyPassword", () => {
  it("verifica senha correta", async () => {
    const stored = await hashPassword("senha12345");
    expect(await verifyPassword("senha12345", stored)).toBe(true);
  });
  it("rejeita senha incorreta", async () => {
    const stored = await hashPassword("senha12345");
    expect(await verifyPassword("errada", stored)).toBe(false);
  });
  it("gera hashes diferentes para mesma senha (salt aleatório)", async () => {
    const a = await hashPassword("senha12345");
    const b = await hashPassword("senha12345");
    expect(a).not.toBe(b);
    expect(await verifyPassword("senha12345", a)).toBe(true);
    expect(await verifyPassword("senha12345", b)).toBe(true);
  });
  it("retorna false para hash malformado", async () => {
    expect(await verifyPassword("x", "não-tem-dois-pontos")).toBe(false);
    expect(await verifyPassword("x", "")).toBe(false);
  });
});
