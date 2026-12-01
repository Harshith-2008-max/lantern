import type { Metadata } from "next";
import { LedgerClient } from "@/components/LedgerClient";
import { getDemoMemberId, getImpact, getLedger } from "@/lib/data";
import { getSessionMemberId } from "@/lib/session";

export const metadata: Metadata = {
  title: "Hours ledger",
  description: "The append-only double-entry record of every hour Fernbrook has exchanged.",
};

export const dynamic = "force-dynamic";

export default async function LedgerPage() {
  const [rows, impact, sessionId, demoId] = await Promise.all([
    getLedger({ limit: 300 }),
    getImpact(),
    getSessionMemberId(),
    getDemoMemberId(),
  ]);

  return (
    <LedgerClient
      rows={rows}
      totals={impact.balanceCheck}
      viewerId={sessionId ?? demoId}
    />
  );
}
