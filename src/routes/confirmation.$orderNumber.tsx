import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Download, Printer } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { SiteLayout } from "@/components/site/SiteLayout";
import { supabase } from "@/integrations/supabase/client";
import { JIBENS_PAYMENT_ACCOUNT, JIBENS_WHATSAPP_NUMBER } from "@/lib/payment";
import { formatNGN, type StoreOrder, type StoreOrderItem } from "@/lib/products";

export const Route = createFileRoute("/confirmation/$orderNumber")({
  head: () => ({
    meta: [{ title: "Order details — Jibens" }, { name: "robots", content: "noindex" }],
  }),
  component: ConfirmationPage,
});

function ConfirmationPage() {
  const { orderNumber } = Route.useParams();
  const [claimingPayment, setClaimingPayment] = useState(false);
  const { data, isLoading, isError } = useQuery({
    queryKey: ["jibens-order", orderNumber],
    queryFn: async () => {
      const { data: order, error } = await supabase
        .from("jibens_orders")
        .select("*")
        .eq("order_number", orderNumber)
        .maybeSingle();
      if (error) throw error;
      if (!order) return null;
      const { data: items, error: itemsError } = await supabase
        .from("jibens_order_items")
        .select("*")
        .eq("order_id", order.id);
      if (itemsError) throw itemsError;
      return { order: order as StoreOrder, items: items as StoreOrderItem[] };
    },
  });

  function downloadReceipt() {
    if (!data) return;
    const lines = [
      "JIBENS — ORDER RECEIPT",
      "=======================",
      `Order: ${data.order.order_number}`,
      `Name: ${data.order.customer_name}`,
      `Email: ${data.order.customer_email}`,
      `Phone: ${data.order.customer_phone}`,
      `Fulfilment: ${data.order.fulfilment}`,
      ...(data.order.fulfilment === "Delivery" ? [`Address: ${data.order.delivery_location}`] : []),
      `Order status: ${data.order.order_status}`,
      `Payment status: ${data.order.payment_status}`,
      "",
      "Items:",
      ...data.items.map(
        (item) =>
          `  ${item.quantity} × ${item.product_name} (${item.size}, ${item.color}) — ${formatNGN(item.unit_price_ngn * item.quantity)}`,
      ),
      "",
      `TOTAL: ${formatNGN(data.order.items_subtotal_ngn)}`,
      "",
      "Thank you for shopping with Jibens.",
    ].join("\n");
    const blob = new Blob([lines], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${data.order.order_number}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function reportPayment() {
    if (!data || claimingPayment) return;
    setClaimingPayment(true);
    try {
      const { error } = await supabase.rpc("jibens_claim_payment", {
        p_order_id: data.order.id,
      });
      if (error) throw error;

      const itemLines = data.items
        .map(
          (item) =>
            `${item.quantity} x ${item.product_name} (${item.size}, ${item.color}) - ${formatNGN(item.unit_price_ngn * item.quantity)}`,
        )
        .join("\n");
      const message = [
        `Hello Jibens, I have made payment for order ${data.order.order_number}.`,
        "",
        itemLines,
        "",
        `Total: ${formatNGN(data.order.items_subtotal_ngn)}`,
        "",
        "I will attach my payment receipt here.",
      ].join("\n");
      window.location.assign(
        `https://wa.me/${JIBENS_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`,
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not report your payment");
      setClaimingPayment(false);
    }
  }

  return (
    <SiteLayout>
      <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        {isLoading ? (
          <div className="h-96 animate-pulse rounded-3xl bg-muted" />
        ) : isError ? (
          <div role="alert" className="rounded-3xl bg-card p-10 text-center shadow-card">
            <h1 className="font-display text-3xl">Could not load this order</h1>
            <p className="mt-2 text-muted-foreground">
              Please sign in to the account that placed it and try again.
            </p>
            <Link
              to="/account"
              className="mt-5 inline-flex rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Go to my account
            </Link>
          </div>
        ) : !data ? (
          <div className="text-center">
            <h1 className="font-display text-3xl">Order not found</h1>
            <Link to="/" className="mt-4 inline-flex text-primary hover:underline">
              Go home
            </Link>
          </div>
        ) : (
          <div className="rounded-3xl bg-card p-8 shadow-card sm:p-10">
            <div className="flex items-center gap-3">
              <div className="grid size-14 place-items-center rounded-full bg-primary text-primary-foreground">
                <CheckCircle2 className="size-7" />
              </div>
              <div>
                <h1 className="font-display text-3xl">Thank you!</h1>
                <p className="text-muted-foreground">Your Jibens order has been received.</p>
              </div>
            </div>
            <div className="mt-8 rounded-2xl bg-muted/50 p-5">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Order number</p>
              <p className="font-display text-3xl text-primary">{data.order.order_number}</p>
            </div>
            <div className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
              <Info label="Name" value={data.order.customer_name} />
              <Info label="Phone" value={data.order.customer_phone} />
              <Info label="Fulfilment" value={data.order.fulfilment} />
              <Info label="Order status" value={data.order.order_status} />
              <Info label="Payment status" value={data.order.payment_status} />
              {data.order.fulfilment === "Delivery" && (
                <Info label="Delivery address" value={data.order.delivery_location} />
              )}
            </div>
            <div className="mt-6 border-t border-border pt-4">
              <p className="mb-3 text-xs uppercase tracking-wider text-muted-foreground">Items</p>
              <ul className="space-y-2 text-sm">
                {data.items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-4">
                    <span>
                      {item.quantity} × {item.product_name} ({item.size}, {item.color})
                    </span>
                    <span className="whitespace-nowrap text-muted-foreground">
                      {formatNGN(item.unit_price_ngn * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex justify-between border-t border-border pt-3 text-lg font-semibold">
                <span>Items total</span>
                <span>{formatNGN(data.order.items_subtotal_ngn)}</span>
              </div>
            </div>
            {data.order.payment_status === "Awaiting payment" && (
              <section className="mt-6 rounded-2xl border border-primary/20 bg-primary/5 p-5">
                <p className="text-xs uppercase tracking-[0.18em] text-primary">
                  Pay by bank transfer
                </p>
                <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-muted-foreground">Bank</dt>
                    <dd className="font-semibold">{JIBENS_PAYMENT_ACCOUNT.bank}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Account name</dt>
                    <dd className="font-semibold">{JIBENS_PAYMENT_ACCOUNT.accountName}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Account number</dt>
                    <dd className="font-semibold">{JIBENS_PAYMENT_ACCOUNT.accountNumber}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Order total</dt>
                    <dd className="font-semibold">{formatNGN(data.order.items_subtotal_ngn)}</dd>
                  </div>
                </dl>
                {data.order.payment_claimed_at ? (
                  <p className="mt-4 text-sm text-muted-foreground">
                    Payment reported. An admin will check your receipt in WhatsApp.
                  </p>
                ) : (
                  <>
                    <p className="mt-4 text-sm text-muted-foreground">
                      After transferring, tap the button and attach your payment receipt in
                      WhatsApp.
                    </p>
                    <button
                      onClick={() => void reportPayment()}
                      disabled={claimingPayment}
                      className="mt-4 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
                    >
                      {claimingPayment ? "Opening WhatsApp…" : "I've made the payment"}
                    </button>
                  </>
                )}
              </section>
            )}
            {data.order.payment_status === "Confirmed" && (
              <p className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">
                Your payment has been approved. We’ll update your order when it is delivered.
              </p>
            )}
            <div className="mt-6 flex flex-wrap gap-3 print:hidden">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-full bg-secondary px-5 py-2.5 text-sm"
              >
                <Printer className="size-4" />
                Print
              </button>
              <button
                onClick={downloadReceipt}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground"
              >
                <Download className="size-4" />
                Download receipt
              </button>
              <Link
                to="/menu"
                className="inline-flex items-center rounded-full border border-border px-5 py-2.5 text-sm"
              >
                Continue shopping
              </Link>
            </div>
          </div>
        )}
      </section>
    </SiteLayout>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-medium">{value}</p>
    </div>
  );
}
