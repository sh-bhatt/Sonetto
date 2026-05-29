import { TranscriptionWorkspace } from "@/components/TranscriptionWorkspace";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return <TranscriptionWorkspace userEmail={user.email ?? "Signed in"} />;
}
