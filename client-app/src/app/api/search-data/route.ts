import { NextResponse } from "next/server";
import { getSearchModalData } from "@/features/search/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getSearchModalData();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Failed to load search data:", error);
    return NextResponse.json(
      { categories: [], areas: [], craftsmen: [] },
      { status: 503 }
    );
  }
}
