import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { reponseFixture } from "@/lib/fixture-publication";

function introuvable(): NextResponse {
  return new NextResponse("<!doctype html><title>Introuvable</title><h1>Introuvable</h1>", {
    status: 404,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

/** Un jour absent des vues publiées répond 404 avant le rendu de la page. */
export async function proxy(requete: NextRequest) {
  const correspondance = /^\/jour\/([^/]+)$/.exec(requete.nextUrl.pathname);
  if (!correspondance) return NextResponse.next();
  const id = decodeURIComponent(correspondance[1]);
  if (!/^[\w-]{1,80}$/.test(id)) return introuvable();

  if (process.env.NEXT_PUBLIC_KAIROS_MOCK === "1") {
    const fixe = reponseFixture(`https://kairos.test/rest/v1/v_question_elements?episode_id=eq.${encodeURIComponent(id)}`);
    const lignes = fixe ? await fixe.json() : [];
    return Array.isArray(lignes) && lignes.length > 0 ? NextResponse.next() : introuvable();
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !cle) return NextResponse.next();
  try {
    const reponse = await fetch(
      `${url}/rest/v1/v_question_elements?select=episode_id&episode_id=eq.${encodeURIComponent(id)}&limit=1`,
      { headers: { apikey: cle, Authorization: `Bearer ${cle}`, Accept: "application/json" }, signal: AbortSignal.timeout(8000) },
    );
    if (!reponse.ok) return NextResponse.next();
    const lignes: unknown = await reponse.json();
    if (!Array.isArray(lignes) || lignes.length === 0) return introuvable();
  } catch {
    return NextResponse.next();
  }
  return NextResponse.next();
}

export const config = { matcher: "/jour/:id" };
