import { NextResponse, type NextRequest } from "next/server";

const COOKIE = "nd_admin";

/**
 * Barreira otimista: sem cookie de sessão, nenhuma rota do painel é renderizada.
 * A validação real da sessão acontece no servidor (requireAdmin) em cada página e action.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();
  if (!request.cookies.has(COOKIE)) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/api/admin/:path*"] };
