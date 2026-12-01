import { NextResponse } from "next/server";
import { getImpact, getLiveTicker } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  const [impact, ticker] = await Promise.all([getImpact(), getLiveTicker(8)]);
  return NextResponse.json({ impact, ticker });
}
