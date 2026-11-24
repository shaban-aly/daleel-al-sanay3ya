import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";

const ALLOWED_STATIC_TAGS = new Set([
  "taxonomy:categories",
  "taxonomy:areas",
  "home:featured",
]);

/**
 * فحص صحة وسلامة الوسم لمنع إبطال عشوائي أو استغلال للذاكرة
 */
function isTagAllowed(tag: string): boolean {
  if (typeof tag !== "string") return false;
  const trimmed = tag.trim();
  if (!trimmed) return false;
  if (ALLOWED_STATIC_TAGS.has(trimmed)) return true;
  if (trimmed.startsWith("category:") && trimmed.length > "category:".length) {
    return /^[a-zA-Z0-9_\-\u0600-\u06FF]+$/.test(trimmed.slice("category:".length));
  }
  if (trimmed.startsWith("technician:") && trimmed.length > "technician:".length) {
    return /^[a-zA-Z0-9_\-]+$/.test(trimmed.slice("technician:".length));
  }
  return false;
}

export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-revalidate-secret");
  const expectedSecret =
    process.env.REVALIDATION_SECRET || "daleel-revalidate-secret-2026";

  if (!secret || secret !== expectedSecret) {
    return NextResponse.json(
      { error: "Unauthorized: Invalid or missing secret header" },
      { status: 401 }
    );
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

    const revalidatedTags: string[] = [];
    const rejectedTags: string[] = [];

    for (const rawTag of tags) {
      if (typeof rawTag === "string" && isTagAllowed(rawTag)) {
        revalidateTag(rawTag, "max");
        revalidatedTags.push(rawTag);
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
