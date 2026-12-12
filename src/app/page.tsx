import { redirect } from "next/navigation";
export default function Home() {
  if (
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
    redirect("/dashboard");
  return (
    <main className="m-auto max-w-md p-8">
      <h1 className="text-3xl font-bold">HealthTrack</h1>
      <p className="my-4">
        Account access is unavailable. The server needs Supabase configuration.
      </p>
    </main>
  );
}
