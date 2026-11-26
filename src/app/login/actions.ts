"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function sendMagicLink(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const owner = process.env.OWNER_EMAIL?.toLowerCase();
  // Misma respuesta para cualquier correo: no revelamos cuál es el autorizado.
  if (email && owner && email === owner) {
    const supabase = await createClient();
    await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`, shouldCreateUser: true },
    });
  }
  redirect("/login?sent=1");
}
