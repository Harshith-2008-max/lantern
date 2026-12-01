import type { ReactNode } from "react";
import { Nav, type NavMember } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { getDemoMemberId, getImpact, getReferenceData } from "@/lib/data";
import { getSessionMemberId } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function ShellLayout({ children }: { children: ReactNode }) {
  const [{ people, hoods }, impact, sessionId] = await Promise.all([
    getReferenceData(),
    getImpact(),
    getSessionMemberId(),
  ]);

  const demoId = await getDemoMemberId();
  const currentId = sessionId && people.some((p) => p.id === sessionId) ? sessionId : demoId;
  const hoodById = new Map(hoods.map((h) => [h.id, h]));

  const navPeople: NavMember[] = people.map((p) => {
    const hood = hoodById.get(p.neighborhoodId);
    return {
      id: p.id,
      name: p.name,
      handle: p.handle,
      neighborhood: hood?.name ?? "Fernbrook",
      accent: hood?.accent ?? "#ffc46b",
      hoursGiven: p.hoursGiven,
      hoursReceived: p.hoursReceived,
    };
  });

  return (
    <div className="flex min-h-screen flex-col">
      <Nav people={navPeople} currentId={currentId} />
      <main className="flex-1">{children}</main>
      <Footer
        hours={Math.round(impact.hoursExchanged)}
        exchanges={impact.exchanges}
        members={impact.members}
      />
    </div>
  );
}
