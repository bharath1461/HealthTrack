import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Workspace from "@/components/workspace";
import { dateKey } from "@/lib/journal";

export default async function Dashboard() {
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect("/login");
  const name = String(
    user.user_metadata?.name ||
      user.user_metadata?.full_name ||
      user.email?.split("@")[0] ||
      "there",
  );
  return (
    <Workspace
      key={user.id}
      initialDay={dateKey(new Date())}
      account={{ id: user.id, name }}
    />
  );
}
