import type { Metadata } from "next";
import { MapClient } from "@/components/MapClient";
import { getDemoMemberId, getMapData } from "@/lib/data";
import { getSessionMemberId } from "@/lib/session";

export const metadata: Metadata = {
  title: "Town map",
  description: "Six districts, every neighbour, every open need, and the hours that travelled between them.",
};

export const dynamic = "force-dynamic";

export default async function MapPage() {
  const [map, sessionId, demoId] = await Promise.all([getMapData(), getSessionMemberId(), getDemoMemberId()]);

  const people = map.people.map((p) => ({ ...p, skills: map.skillsByMember[p.id] ?? [] }));

  const needs = map.open
    .filter((p) => p.kind === "request")
    .map((p) => ({
      id: p.id,
      x: p.member.x,
      y: p.member.y,
      title: p.title,
      skill: p.skill.name,
      hours: p.hours,
      urgency: p.urgency,
      accent: p.member.accent,
      memberName: p.member.name,
    }));

  const arcs = map.arcs.map((m) => ({
    id: m.id,
    from: { x: m.request.member.x, y: m.request.member.y },
    to: { x: m.offer.member.x, y: m.offer.member.y },
    hours: m.request.hours,
    giver: m.offer.member.name,
    receiver: m.request.member.name,
    accent: m.offer.member.accent,
  }));

  return (
    <MapClient
      hoods={map.hoods}
      people={people}
      needs={needs}
      arcs={arcs}
      openPosts={map.open}
      viewerId={sessionId ?? demoId}
    />
  );
}
