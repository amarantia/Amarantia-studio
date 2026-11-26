import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    const owner = process.env.OWNER_EMAIL?.toLowerCase();
    if (!error && data.user?.email?.toLowerCase() === owner) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    await supabase.auth.signOut();
  }
  return NextResponse.redirect(new URL("/login?error=1", request.url));
}
