import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { SiteLayout } from "@/components/site/SiteLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/useAuth";
import { formatNGN, type StoreOrder } from "@/lib/products";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [{ title: "My account — Jibens" }, { name: "robots", content: "noindex" }],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { user, loading, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  const profile = useQuery({
    queryKey: ["jibens-profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("jibens_profiles")
        .select("email,full_name,phone")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const orders = useQuery({
    queryKey: ["jibens-customer-orders", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("jibens_orders")
        .select(
          "id,order_number,user_id,customer_name,customer_email,customer_phone,fulfilment,delivery_location,items_subtotal_ngn,order_status,payment_status,created_at",
        )
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as StoreOrder[];
    },
  });

  useEffect(() => {
    setFullName(profile.data?.full_name ?? "");
    setPhone(profile.data?.phone ?? "");
    setEmail(user?.email ?? profile.data?.email ?? "");
  }, [profile.data, user?.email]);

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const nextEmail = email.trim();
      const emailChanged = nextEmail.toLowerCase() !== (user.email ?? "").toLowerCase();
      let emailNeedsConfirmation = false;
      if (emailChanged) {
        const { data, error } = await supabase.auth.updateUser({ email: nextEmail });
        if (error) throw error;
        emailNeedsConfirmation = data.user.email?.toLowerCase() !== nextEmail.toLowerCase();
      }
      if (password) {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
      }
      const { error: profileError } = await supabase.from("jibens_profiles").upsert({
        user_id: user.id,
        email: emailChanged && !emailNeedsConfirmation ? nextEmail : (user.email ?? ""),
        full_name: fullName.trim(),
        phone: phone.trim(),
      });
      if (profileError) throw profileError;
      if (emailChanged && !emailNeedsConfirmation) setEmail(nextEmail);
      setPassword("");
      toast.success(
        emailNeedsConfirmation
          ? "Details saved. Check your email to confirm the new address."
          : "Account details saved",
      );
      await profile.refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save your details");
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) return toast.error(error.message);
    navigate({ to: "/" });
  }

  if (loading || !user) {
    return (
      <div className="grid min-h-[50vh] place-items-center text-muted-foreground">
        Loading account…
      </div>
    );
  }

  return (
    <SiteLayout>
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-primary">Your Jibens account</p>
            <h1 className="mt-2 font-display text-4xl">My account</h1>
            <p className="mt-2 text-sm text-muted-foreground">{user.email}</p>
          </div>
          <div className="flex gap-2">
            {isAdmin && (
              <Link to="/admin" className="rounded-full border border-border px-4 py-2 text-sm">
                Admin dashboard
              </Link>
            )}
            <button onClick={signOut} className="rounded-full bg-secondary px-4 py-2 text-sm">
              Sign out
            </button>
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <form
            onSubmit={saveProfile}
            className="h-fit space-y-4 rounded-3xl bg-card p-6 shadow-soft"
          >
            <h2 className="font-display text-2xl">Account details</h2>
            <label className="block">
              <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                Full name
              </span>
              <input
                className="input"
                required
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                maxLength={100}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                Email
              </span>
              <input
                className="input"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                Phone
              </span>
              <input
                className="input"
                type="tel"
                required
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                maxLength={30}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted-foreground">
                New password
              </span>
              <input
                className="input"
                type="password"
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Leave blank to keep your password"
              />
            </label>
            <button
              disabled={saving}
              className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save details"}
            </button>
          </form>

          <div>
            <h2 className="font-display text-2xl">Your orders</h2>
            {orders.isLoading ? (
              <div className="mt-4 h-40 animate-pulse rounded-2xl bg-muted" />
            ) : orders.isError ? (
              <p className="mt-4 text-sm text-destructive">
                We could not load your orders. Please refresh and try again.
              </p>
            ) : !orders.data?.length ? (
              <div className="mt-4 rounded-2xl bg-card p-8 text-center shadow-soft">
                <p className="text-muted-foreground">You have not placed an order yet.</p>
                <Link
                  to="/menu"
                  className="mt-4 inline-flex rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
                >
                  Browse the collection
                </Link>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {orders.data.map((order) => (
                  <Link
                    key={order.id}
                    to="/confirmation/$orderNumber"
                    params={{ orderNumber: order.order_number }}
                    className="block rounded-2xl bg-card p-5 shadow-soft transition hover:shadow-card"
                  >
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="font-semibold">{order.order_number}</span>
                      <span className="text-sm text-muted-foreground">
                        {new Date(order.created_at).toLocaleDateString("en-NG")}
                      </span>
                    </div>
                    <div className="mt-2 flex justify-between gap-2 text-sm">
                      <span>
                        {order.fulfilment} · {order.order_status} · Payment {order.payment_status}
                      </span>
                      <span className="font-semibold">{formatNGN(order.items_subtotal_ngn)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
      <style>{`.input { width: 100%; padding: 0.625rem 0.875rem; border-radius: 0.625rem; border: 1px solid var(--color-border); background: var(--color-background); font-size: 0.875rem; outline: none; }
      .input:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-primary) 25%, transparent); }`}</style>
    </SiteLayout>
  );
}
