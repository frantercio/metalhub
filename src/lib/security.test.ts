import { describe, expect, it } from "vitest";
import { rateLimit, validateUploadedFile } from "./security";

describe("validateUploadedFile", () => {
  it("valida arquivos permitidos (PDF, JPG, PNG, WEBP)", () => {
    const pdf = new File(["dummy content"], "doc.pdf", { type: "application/pdf" });
    const jpg = new File(["dummy content"], "photo.jpg", { type: "image/jpeg" });
    const png = new File(["dummy content"], "photo.png", { type: "image/png" });
    const webp = new File(["dummy content"], "photo.webp", { type: "image/webp" });

    expect(validateUploadedFile(pdf)).toEqual({ ok: true });
    expect(validateUploadedFile(jpg)).toEqual({ ok: true });
    expect(validateUploadedFile(png)).toEqual({ ok: true });
    expect(validateUploadedFile(webp)).toEqual({ ok: true });
  });

  it("rejeita arquivo vazio", () => {
    const empty = new File([], "empty.pdf", { type: "application/pdf" });
    const result = validateUploadedFile(empty);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe("Arquivo vazio.");
    }
  });

  it("rejeita tipo não permitido", () => {
    const exe = new File(["dummy content"], "virus.exe", { type: "application/x-msdownload" });
    const result = validateUploadedFile(exe);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("Tipo de arquivo não permitido");
    }
  });

  it("rejeita arquivos maiores que 5MB", () => {
    const largeBuffer = new Uint8Array(5 * 1024 * 1024 + 10);
    const largeFile = new File([largeBuffer], "large.pdf", { type: "application/pdf" });
    const result = validateUploadedFile(largeFile);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("Arquivo muito grande");
    }
  });
});

describe("rateLimit", () => {
  it("controla limite de requisições por chave", () => {
    const key = `test-${Date.now()}`;
    const limit = 3;
    const windowMs = 5000;

    const res1 = rateLimit(key, limit, windowMs);
    expect(res1.allowed).toBe(true);
    expect(res1.remaining).toBe(2);

    const res2 = rateLimit(key, limit, windowMs);
    expect(res2.allowed).toBe(true);
    expect(res2.remaining).toBe(1);

    const res3 = rateLimit(key, limit, windowMs);
    expect(res3.allowed).toBe(true);
    expect(res3.remaining).toBe(0);

    const res4 = rateLimit(key, limit, windowMs);
    expect(res4.allowed).toBe(false);
    expect(res4.remaining).toBe(0);
  });
});
