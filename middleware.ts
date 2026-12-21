import { NextResponse, type NextRequest } from "next/server";

// Password lock for the hosted studio. Set STUDIO_PASSWORD in Vercel → Settings →
// Environment Variables. The browser asks once; any username works.
// On Vercel with no password set, the studio stays closed instead of open to everyone.

export function middleware(request: NextRequest) {
  const password = process.env.STUDIO_PASSWORD;
  if (!password) {
    if (process.env.VERCEL) {
      return new NextResponse("Studio locked: set STUDIO_PASSWORD in Vercel, then redeploy.", { status: 503 });
    }
    return NextResponse.next();
  }
  const header = request.headers.get("authorization") ?? "";
  if (header.startsWith("Basic ")) {
    try {
      const decoded = atob(header.slice(6));
      const given = decoded.slice(decoded.indexOf(":") + 1);
      if (given === password) return NextResponse.next();
    } catch {
      /* malformed header: fall through */
    }
  }
  return new NextResponse("Password required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="AI MODEL AGENCY", charset="UTF-8"' },
  });
}

export const config = {
  matcher: ["/((?!favicon.ico).*)"],
};
