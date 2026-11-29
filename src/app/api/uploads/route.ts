import { NextResponse } from "next/server";
import { saveUploadedFile } from "@/lib/storage";
import { validateUploadedFile, rateLimit, RATE_LIMITS } from "@/lib/security";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";

  const limit = rateLimit(`upload:${ip}`, RATE_LIMITS.upload.limit, RATE_LIMITS.upload.windowMs);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Muitas tentativas. Tente novamente em instantes." }, { status: 429 });
  }

  let file: File | null = null;
  try {
    const formData = await request.formData();
    file = formData.get("file") as File | null;
  } catch {
    return NextResponse.json({ error: "Corpo da requisição inválido. Use multipart/form-data." }, { status: 400 });
  }
  if (!file) {
    return NextResponse.json({ error: "file é obrigatório" }, { status: 400 });
  }

  const validation = validateUploadedFile(file);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const url = await saveUploadedFile(file);
  return NextResponse.json({ url });
}
