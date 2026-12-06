import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import crypto from "crypto";

const ALLOWED_STATIC_TAGS = new Set([
  "subscription-plans",
  "public-subscription-plans",
  "settings:public",
]);

function normalizeAndValidateTag(rawTag: unknown): string | null {
  if (typeof rawTag !== "string") return null;
  const trimmed = rawTag.trim();
  if (!trimmed) return null;

  let decoded = trimmed;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    decoded = trimmed;
  }

  return ALLOWED_STATIC_TAGS.has(decoded) ? decoded : null;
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
        revalidateTag(validTag, { expire: 0 });
        revalidatedTags.push(validTag);
      } else {
        rejectedTags.push(String(rawTag));
      }
    }

    if (revalidatedTags.length > 0) {
      revalidatePath("/");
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
