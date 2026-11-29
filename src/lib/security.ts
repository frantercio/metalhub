const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_DOC_TYPES = ["application/pdf"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export function validateUploadedFile(file: File): { ok: true; url?: never } | { ok: false; error: string } {
  if (file.size === 0) return { ok: false, error: "Arquivo vazio." };
  if (file.size > MAX_FILE_SIZE) return { ok: false, error: "Arquivo muito grande (máximo 5 MB)." };
  const allowed = [...ALLOWED_IMAGE_TYPES, ...ALLOWED_DOC_TYPES];
  if (!allowed.includes(file.type)) {
    return { ok: false, error: "Tipo de arquivo não permitido. Use PDF, JPG, PNG ou WEBP." };
  }
  return { ok: true };
}

type BucketEntry = { count: number; resetAt: number };
const buckets = new Map<string, BucketEntry>();

function pruneBuckets(now: number) {
  if (buckets.size > 200) {
    for (const [key, entry] of buckets.entries()) {
      if (now > entry.resetAt) {
        buckets.delete(key);
      }
    }
  }
}

export function rateLimit(key: string, limit: number, windowMs: number): { allowed: boolean; remaining: number } {
  const now = Date.now();
  pruneBuckets(now);
  const entry = buckets.get(key);
  if (!entry || now > entry.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1 };
  }
  if (entry.count >= limit) {
    return { allowed: false, remaining: 0 };
  }
  entry.count += 1;
  return { allowed: true, remaining: limit - entry.count };
}

export const RATE_LIMITS = {
  auth: { limit: 10, windowMs: 60 * 1000 },
  upload: { limit: 20, windowMs: 60 * 1000 },
  webhook: { limit: 100, windowMs: 60 * 1000 },
};
