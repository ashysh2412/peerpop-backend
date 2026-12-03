import type { Metadata } from "next";
import { SettingsShell } from "@/components/settings-shell";
import { Suspense } from "react";
import { requireUser } from "@/lib/profile/data";
import { PasswordForm } from "./password-form";

export const metadata: Metadata = { title: "Password · Peerpop" };

export default function PasswordPage({
  searchParams,
}: PageProps<"/settings/password">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Body searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Body({
  searchParams,
}: Pick<PageProps<"/settings/password">, "searchParams">) {
  const { supabase, user } = await requireUser("/settings/password");
  const { reset } = await searchParams;
  const { data: me } = await supabase
    .from("creator_profiles")
    .select("handle, display_name, photo_path")
    .eq("user_id", user.id)
    .maybeSingle();
  return (
    <SettingsShell
      current="password"
      me={
        me
          ? { handle: me.handle, name: me.display_name, photo: me.photo_path }
          : null
      }
      title={reset ? "Set a new password" : "Change password"}
      subtitle={`For ${user.email}. After this you can sign in with your email and password.`}
    >
      <section className="card p-5 sm:p-6">
        <PasswordForm />
      </section>
    </SettingsShell>
  );
}
