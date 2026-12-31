import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const requestedNext = requestUrl.searchParams.get("next") ?? "/app";
  const next =
    requestedNext.startsWith("/") && !requestedNext.startsWith("//")
      ? requestedNext
      : "/app";

  if (!code) {
    const destination = new URL("/login", requestUrl.origin);
    destination.searchParams.set("authError", "missing_code");
    return NextResponse.redirect(destination);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    const destination = new URL(next, requestUrl.origin);
    destination.searchParams.set("authError", "link_expired");
    return NextResponse.redirect(destination);
  }

  const destination = new URL(next, requestUrl.origin);
  if (next === "/reset-password") {
    destination.searchParams.set("recovery", "1");
  }
  return NextResponse.redirect(destination);
}
