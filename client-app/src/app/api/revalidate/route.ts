import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import crypto from "crypto";
import { safeDecodeURIComponent } from "@/lib/utils";

const ALLOWED_STATIC_TAGS = new Set([
  "taxonomy:categories",
  "taxonomy:areas",
  "home:featured",
  "settings:public",
  "settings:contact-override",
]);

/**
 * تطبيع وفحص صحة وسلامة الوسم لمنع إبطال عشوائي أو استغلال للذاكرة،
 * مع فك التشفير لدعم الوسوم العربية المشفرة
 */
function normalizeAndValidateTag(rawTag: unknown): string | null {
  if (typeof rawTag !== "string") return null;
  const trimmed = rawTag.trim();
  if (!trimmed) return null;

  const decoded = safeDecodeURIComponent(trimmed);

  if (ALLOWED_STATIC_TAGS.has(decoded)) return decoded;

  if (decoded.startsWith("category:") && decoded.length > "category:".length) {
    const slug = decoded.slice("category:".length);
    if (/^[\p{L}\p{N}_-]+$/u.test(slug)) {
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

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Bad Request: Invalid JSON body" },
      { status: 400 }
    );
  }

  try {
    const tags =
      body && typeof body === "object"
        ? (body as { tags?: unknown }).tags
        : undefined;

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
        if (
          validTag.startsWith("technician:") ||
          validTag === "settings:public" ||
          validTag === "settings:contact-override"
        ) {
          revalidateTag(validTag, { expire: 0 });
        } else {
          revalidateTag(validTag, "max");
        }
        revalidatedTags.push(validTag);
      } else {
        rejectedTags.push(String(rawTag));
      }
    }

    const shouldRevalidateSitemap = revalidatedTags.some(
      (tag) =>
        tag === "taxonomy:categories" ||
        tag.startsWith("category:") ||
        tag.startsWith("technician:")
    );
    if (shouldRevalidateSitemap) {
      revalidatePath("/sitemap.xml");
    }

    return NextResponse.json({
      revalidated: true,
      tags: revalidatedTags,
      rejected: rejectedTags.length > 0 ? rejectedTags : undefined,
      timestamp: Date.now(),
    });
  } catch (err: unknown) {
    console.error("[revalidate] Unexpected error:", err);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
