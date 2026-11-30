import { NextResponse } from "next/server";
import { getSearchModalData } from "@/features/search/queries";

export const revalidate = 3600;

export async function GET() {
  try {
    const data = await getSearchModalData();
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    console.error("Failed to load search data:", error);
    return NextResponse.json(
      { categories: [], areas: [], craftsmen: [] },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
