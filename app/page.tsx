import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function Home() {
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();

    // The public root is the brand/landing experience. Once a customer is
    // authenticated, the root becomes the commerce home (the product shop).
    if (claimsData?.claims) redirect("/shop");
  } catch {
    // Fall through to landing when Supabase env vars are not configured.
  }
  redirect("/landing");
}
