import { NextResponse, type NextRequest } from "next/server";

// This only checks that a session cookie exists, to avoid showing app pages to signed out visitors.
// The API still validates every request, so a fake cookie gets no data.
const COOKIE = process.env.SESSION_COOKIE ?? "sid";

export function proxy(req: NextRequest) {
  if (req.cookies.has(COOKIE)) return NextResponse.next();
  const url = new URL("/signin", req.url);
  url.searchParams.set("next", req.nextUrl.pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/courses/:path*",
    "/roadmaps/:path*",
    "/profile/:path*",
    "/lesson/:path*",
    "/exercise/:path*",
    "/projects/:path*",
    "/club/:path*",
    "/learning/:path*",
    "/certificates/:path*",
    "/settings/:path*",
    "/admin/:path*",
  ],
};
