import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/** Les anciennes adresses renvoient vers la trame des thèmes. */
export function proxy(requete: NextRequest) {
  const url = requete.nextUrl.clone();
  url.pathname = "/";
  url.search = "";
  return NextResponse.redirect(url, 307);
}

export const config = { matcher: ["/jour/:id", "/question/:id"] };
