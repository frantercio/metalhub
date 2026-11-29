import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomBytes } from "node:crypto";

const UPLOAD_DIR = join(process.cwd(), "public", "uploads");

export async function saveUploadedFile(file: File): Promise<string> {
  await mkdir(UPLOAD_DIR, { recursive: true });
  const parts = file.name.split(".");
  const rawExt = parts.length > 1 ? parts.pop() : "bin";
  const ext = (rawExt ?? "bin").replace(/[^a-zA-Z0-9]/g, "").toLowerCase() || "bin";
  const safeName = `${randomBytes(16).toString("hex")}.${ext}`;
  const path = join(UPLOAD_DIR, safeName);
  const bytes = await file.arrayBuffer();
  await writeFile(path, Buffer.from(bytes));
  return `/uploads/${safeName}`;
}
