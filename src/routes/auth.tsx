import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { SiteLayout } from "@/components/site/SiteLayout";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in or create an account — Jibens" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        const { data: admin, error: roleError } = await supabase.rpc("jibens_has_admin_role");
        if (roleError) {
          const { error: signOutError } = await supabase.auth.signOut();
          if (signOutError) throw signOutError;
          throw roleError;
        }
        if (admin) {
          const { error: signOutError } = await supabase.auth.signOut();
          if (signOutError) throw signOutError;
          toast.error("Store administrators must use the dedicated admin sign-in.");
          return;
        }
        toast.success("Welcome back");
        nav({ to: "/account" });
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName.trim(), phone: phone.trim() } },
      });
      if (error) throw error;
      if (!data.user) throw new Error("Supabase did not return a user after signup.");
      if (!data.session) {
        if (data.user.identities?.length === 0) {
          toast.error("An account with this email already exists. Please sign in instead.");
          return;
        }
        toast.error(
          "Your account was created, but Supabase did not start a session. Check the email confirmation setting.",
        );
        return;
      }
      const { error: profileError } = await supabase.from("jibens_profiles").upsert({
        user_id: data.user.id,
        email: data.user.email ?? email.trim(),
        full_name: fullName.trim(),
        phone: phone.trim(),
      });
      if (profileError) throw profileError;
      toast.success("Your Jibens account is ready");
      nav({ to: "/account" });
    } catch (error) {
      const message =
        typeof error === "object" &&
        error !== null &&
        "message" in error &&
        typeof error.message === "string"
          ? error.message
          : "Authentication failed";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SiteLayout>
      <section className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <div className="rounded-3xl bg-card p-8 shadow-card">
          <div className="font-display text-2xl font-semibold tracking-[0.16em]">JIBENS</div>
          <h1 className="mt-4 font-display text-3xl">
            {mode === "in" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {mode === "in"
              ? "Sign in to shop and manage your orders."
              : "Use your email and a password to get started."}
          </p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode === "up" && (
              <label className="block">
                <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                  Full name
                </span>
                <input
                  type="text"
                  required
                  maxLength={100}
                  autoComplete="name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  className="input"
                />
              </label>
            )}
            <label className="block">
              <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                Email
              </span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="input"
              />
            </label>
            {mode === "up" && (
              <label className="block">
                <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                  Phone number
                </span>
                <input
                  type="tel"
                  required
                  maxLength={30}
                  autoComplete="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  className="input"
                />
              </label>
            )}
            <label className="block">
              <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                Password
              </span>
              <input
                type="password"
                required
                minLength={8}
                autoComplete={mode === "in" ? "current-password" : "new-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="input"
              />
            </label>
            <button
              disabled={loading}
              className="w-full rounded-full bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {loading ? "Please wait…" : mode === "in" ? "Sign in" : "Create account"}
            </button>
          </form>
          <button
            type="button"
            onClick={() => setMode((current) => (current === "in" ? "up" : "in"))}
            className="mt-4 text-sm text-muted-foreground hover:text-primary"
          >
            {mode === "in"
              ? "New to Jibens? Create an account"
              : "Already have an account? Sign in"}
          </button>
        </div>
      </section>
      <style>{`.input { width: 100%; padding: 0.625rem 0.875rem; border-radius: 0.625rem; border: 1px solid var(--color-border); background: var(--color-background); font-size: 0.875rem; outline: none; }
      .input:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-primary) 25%, transparent); }`}</style>
    </SiteLayout>
  );
}
