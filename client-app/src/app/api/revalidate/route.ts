import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import crypto from "crypto";

const ALLOWED_STATIC_TAGS = new Set([
  "taxonomy:categories",
  "taxonomy:areas",
  "home:featured",
]);

/**
 * تطبيع وفحص صحة وسلامة الوسم لمنع إبطال عشوائي أو استغلال للذاكرة،
 * مع فك التشفير لدعم الوسوم العربية المشفرة
 */
function normalizeAndValidateTag(rawTag: unknown): string | null {
  if (typeof rawTag !== "string") return null;
  const trimmed = rawTag.trim();
  if (!trimmed) return null;

  let decoded = trimmed;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    // الاحتفاظ بالنص الأصلي إذا فشل فك التشفير
  }

  if (ALLOWED_STATIC_TAGS.has(decoded)) return decoded;

  if (decoded.startsWith("category:") && decoded.length > "category:".length) {
    const slug = decoded.slice("category:".length);
    if (/^[a-zA-Z0-9_\-\u0600-\u06FF]+$/.test(slug)) {
      return decoded;
    }
  }

  if (decoded.startsWith("technician:") && decoded.length > "technician:".length) {
    const id = decoded.slice("technician:".length);
    if (/^[a-zA-Z0-9_\-]+$/.test(id)) {
      return decoded;
    }
  }

  return null;
}

export async function POST(req: NextRequest) {
  const expectedSecret = process.env.REVALIDATION_SECRET;
  if (!expectedSecret) {
    console.error(
      "[revalidate] Server misconfiguration: REVALIDATION_SECRET is not configured"
    );
    return NextResponse.json(
      { error: "Server misconfiguration: REVALIDATION_SECRET is not configured" },
      { status: 500 }
    );
  }

  const secret = req.headers.get("x-revalidate-secret");
  if (!secret) {
    return NextResponse.json(
      { error: "Unauthorized: Missing secret header" },
      { status: 401 }
    );
  }

  const secretBuffer = Buffer.from(secret);
  const expectedBuffer = Buffer.from(expectedSecret);
  if (
    secretBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(secretBuffer, expectedBuffer)
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const tags = body?.tags;

    if (!Array.isArray(tags) || tags.length === 0) {
      return NextResponse.json(
        { error: "Bad Request: tags must be a non-empty array of strings" },
        { status: 400 }
      );
    }

    if (tags.length > 30) {
      return NextResponse.json({ error: "Too many tags" }, { status: 400 });
    }

    const revalidatedTags: string[] = [];
    const rejectedTags: string[] = [];

    for (const rawTag of tags) {
      const validTag = normalizeAndValidateTag(rawTag);
      if (validTag) {
        if (validTag.startsWith("technician:")) {
          revalidateTag(validTag, { expire: 0 });
        } else {
          revalidateTag(validTag, "max");
        }
        revalidatedTags.push(validTag);
      } else {
        rejectedTags.push(String(rawTag));
      }
    }

    return NextResponse.json({
      revalidated: true,
      tags: revalidatedTags,
      rejected: rejectedTags.length > 0 ? rejectedTags : undefined,
      timestamp: Date.now(),
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
