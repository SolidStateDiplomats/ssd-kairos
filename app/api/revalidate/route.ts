import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { VERSION_LECTURE } from "@/lib/donnees";

const SANS_CACHE = { "Cache-Control": "private, no-store" };

function secretFourni(requete: Request): string {
  const autorisation = requete.headers.get("authorization") ?? "";
  const bearer = /^Bearer\s+(.+)$/i.exec(autorisation.trim());
  return bearer?.[1]?.trim() ?? "";
}

/** Purge les pages de lecture. 503 si le secret n'est pas configuré. */
export async function POST(requete: Request) {
  const attendu = process.env.KAIROS_REVALIDATE_SECRET?.trim() ?? "";
  if (!attendu) {
    return NextResponse.json({ erreur: "Revalidation non configurée." }, { status: 503, headers: SANS_CACHE });
  }
  if (secretFourni(requete) !== attendu) {
    return NextResponse.json({ erreur: "Non autorisé." }, { status: 401, headers: SANS_CACHE });
  }
  revalidateTag(`lecture-${VERSION_LECTURE}`, { expire: 0 });
  revalidatePath("/");
  revalidatePath("/themes", "layout");
  revalidatePath("/sujets", "layout");
  revalidatePath("/entites", "layout");
  revalidatePath("/evenements", "layout");
  revalidatePath("/carte");
  revalidatePath("/api/recherche");
  return NextResponse.json({ ok: true }, { headers: SANS_CACHE });
}
