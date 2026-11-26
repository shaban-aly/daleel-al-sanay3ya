import { NextRequest, NextResponse } from "next/server";
import { getPublicTechniciansByIds } from "@/features/favorites/queries";
import { isValidUuid } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const rawParams = request.nextUrl.searchParams.getAll("ids");
    const validIds = Array.from(
      new Set(
        rawParams
          .flatMap((value) => value.split(","))
          .map((id) => id.trim())
          .filter(isValidUuid)
      )
    ).slice(0, 100);

    if (validIds.length === 0) {
      return NextResponse.json(
        { success: true, data: [] },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    const data = await getPublicTechniciansByIds(validIds);
    return NextResponse.json(
      { success: true, data },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Failed to fetch favorite technicians:", error);
    return NextResponse.json(
      {
        success: false,
        data: [],
        error: "تعذر تحميل بيانات المفضلة حالياً.",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
