import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { SiteLayout } from "@/components/site/SiteLayout";
import { useCart } from "@/lib/useCart";
import { formatNGN } from "@/lib/products";
import { useAuth } from "@/lib/useAuth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Your bag — Jibens" },
      {
        name: "description",
        content: "Review your Jibens bag and place your delivery or pickup order.",
      },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { items, setQty, remove, clear, total } = useCart();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [fulfilment, setFulfilment] = useState<"Delivery" | "Pickup">("Delivery");
  const [location, setLocation] = useState("");

  useEffect(() => {
    if (!user) return;
    void supabase
      .from("jibens_profiles")
      .select("full_name,phone")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) {
          console.error("Could not load saved checkout details:", error);
          return;
        }
        setCustomerName(data?.full_name ?? "");
        setPhone(data?.phone ?? "");
      });
  }, [user]);

  async function placeOrder(event: React.FormEvent) {
    event.preventDefault();
    if (!items.length) return toast.error("Your bag is empty.");
    if (!user) return navigate({ to: "/auth" });
    if (!customerName.trim() || !phone.trim())
      return toast.error("Enter your name and phone number.");
    if (fulfilment === "Delivery" && !location.trim())
      return toast.error("Enter your delivery address.");

    setSubmitting(true);
    try {
      const { data: orderId, error } = await supabase.rpc("jibens_place_order", {
        p_items: items.map((item) => ({ variant_id: item.id, quantity: item.quantity })),
        p_fulfilment: fulfilment,
        p_location: location.trim(),
        p_customer_name: customerName.trim(),
        p_customer_phone: phone.trim(),
      });
      if (error) throw error;

      const { data: order, error: orderError } = await supabase
        .from("jibens_orders")
        .select("order_number")
        .eq("id", orderId)
        .single();
      if (orderError) throw orderError;

      clear();
      toast.success("Order placed");
      navigate({ to: "/confirmation/$orderNumber", params: { orderNumber: order.order_number } });
    } catch (error) {
      console.error("Could not place Jibens order:", error);
      toast.error(
        error instanceof Error ? error.message : "Could not place your order. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SiteLayout>
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <p className="text-xs uppercase tracking-[0.2em] text-primary">Checkout</p>
        <h1 className="mt-2 font-display text-4xl">Your bag</h1>
        {!items.length ? (
          <div className="mt-10 rounded-3xl bg-card p-12 text-center shadow-card">
            <ShoppingBag className="mx-auto size-12 text-muted-foreground" />
            <h2 className="mt-4 font-display text-2xl">Your bag is empty</h2>
            <p className="mt-2 text-muted-foreground">
              Browse the collection to find your next favourite.
            </p>
            <Link
              to="/menu"
              className="mt-6 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground"
            >
              Shop the collection
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_390px]">
            <div className="space-y-4">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="flex items-center gap-4 rounded-2xl bg-card p-4 shadow-soft"
                >
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-medium">{item.name}</h2>
                    <p className="text-sm text-muted-foreground">
                      {item.size} · {item.color} · {formatNGN(item.price)} each
                    </p>
                  </div>
                  <div className="inline-flex items-center rounded-full border border-border">
                    <button
                      aria-label={`Decrease ${item.name} quantity`}
                      onClick={() => setQty(item.id, item.quantity - 1)}
                      className="inline-flex size-9 items-center justify-center hover:text-primary"
                    >
                      <Minus className="size-4" />
                    </button>
                    <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                    <button
                      aria-label={`Increase ${item.name} quantity`}
                      onClick={() => setQty(item.id, item.quantity + 1)}
                      className="inline-flex size-9 items-center justify-center hover:text-primary"
                    >
                      <Plus className="size-4" />
                    </button>
                  </div>
                  <div className="w-28 text-right font-semibold">
                    {formatNGN(item.price * item.quantity)}
                  </div>
                  <button
                    aria-label={`Remove ${item.name}`}
                    onClick={() => remove(item.id)}
                    className="p-2 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </article>
              ))}
              <Link to="/menu" className="inline-flex text-sm text-primary hover:underline">
                + Continue shopping
              </Link>
            </div>

            <form
              onSubmit={placeOrder}
              className="h-fit space-y-4 rounded-3xl bg-card p-6 shadow-card lg:sticky lg:top-24"
            >
              <h2 className="font-display text-2xl">Delivery details</h2>
              {!user && !loading && (
                <div className="rounded-xl bg-muted p-4 text-sm">
                  Sign in or create a Jibens account to place an order.{" "}
                  <Link to="/auth" className="font-semibold text-primary underline">
                    Continue to sign in
                  </Link>
                </div>
              )}
              <Field label="Full name">
                <input
                  required
                  maxLength={100}
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  className="input"
                />
              </Field>
              <Field label="Phone number">
                <input
                  required
                  type="tel"
                  maxLength={30}
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  className="input"
                />
              </Field>
              <Field label="How would you like to receive your order?">
                <select
                  value={fulfilment}
                  onChange={(event) => setFulfilment(event.target.value as "Delivery" | "Pickup")}
                  className="input"
                >
                  <option value="Delivery">Delivery</option>
                  <option value="Pickup">Pickup</option>
                </select>
              </Field>
              {fulfilment === "Delivery" && (
                <Field label="Delivery address">
                  <textarea
                    required
                    rows={3}
                    maxLength={500}
                    value={location}
                    onChange={(event) => setLocation(event.target.value)}
                    className="input resize-none"
                    placeholder="Street, area, city and any delivery notes"
                  />
                </Field>
              )}
              <div className="space-y-2 border-t border-border pt-4 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Items subtotal</span>
                  <span>{formatNGN(total)}</span>
                </div>
                <div className="flex justify-between text-lg font-semibold">
                  <span>Total</span>
                  <span>{formatNGN(total)}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Pay for your order by bank transfer after placing it. Any delivery fee, if
                  applicable, will be arranged separately.
                </p>
              </div>
              <button
                disabled={submitting || loading || !user}
                className="w-full rounded-full bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
              >
                {submitting ? "Placing order…" : "Place order"}
              </button>
            </form>
          </div>
        )}
      </section>
      <style>{`.input { width: 100%; padding: 0.625rem 0.875rem; border-radius: 0.625rem; border: 1px solid var(--color-border); background: var(--color-background); font-size: 0.875rem; outline: none; }
      .input:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-primary) 25%, transparent); }`}</style>
    </SiteLayout>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}
