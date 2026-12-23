import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { formatNGN, type StoreOrder, type StoreOrderItem } from "@/lib/products";

export const Route = createFileRoute("/admin/orders")({ component: OrdersPage });

const FILTERS = [
  "All",
  "New orders",
  "Payment reported",
  "Confirmed",
  "Delivered",
  "Cancelled",
] as const;
const STATUS_COLORS: Record<string, string> = {
  "New order": "bg-amber-100 text-amber-900",
  "Payment reported": "bg-sky-100 text-sky-900",
  Confirmed: "bg-emerald-100 text-emerald-900",
  Delivered: "bg-slate-200 text-slate-900",
  Cancelled: "bg-rose-100 text-rose-900",
};

function OrdersPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState("All");
  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-jibens-orders"],
    queryFn: async () => {
      const { data: orders, error } = await supabase
        .from("jibens_orders")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      if (!orders.length) return [];
      const { data: items, error: itemError } = await supabase
        .from("jibens_order_items")
        .select("*")
        .in(
          "order_id",
          orders.map((order) => order.id),
        );
      if (itemError) throw itemError;
      return (orders as StoreOrder[]).map((order) => ({
        ...order,
        items: (items as StoreOrderItem[]).filter((item) => item.order_id === order.id),
      }));
    },
    refetchInterval: 10_000,
  });

  async function updateStatus(order: StoreOrder, status: "Confirmed" | "Cancelled" | "Delivered") {
    const { error } = await supabase.rpc("jibens_set_order_status", {
      p_order_id: order.id,
      p_status: status,
    });
    if (error) return toast.error(error.message);
    toast.success(`Order ${status.toLowerCase()}`);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-jibens-orders"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-jibens-stats"] }),
      queryClient.invalidateQueries({ queryKey: ["jibens-customer-orders"] }),
      queryClient.invalidateQueries({ queryKey: ["jibens-order", order.order_number] }),
    ]);
  }

  const orders = (data ?? []).filter((order) => {
    if (filter === "All") return true;
    if (filter === "New orders") return order.order_status === "New" && !order.payment_claimed_at;
    if (filter === "Payment reported")
      return order.order_status === "New" && !!order.payment_claimed_at;
    return order.order_status === filter;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl">Orders</h1>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-medium",
                filter === status
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card hover:bg-muted",
              )}
            >
              {status}
            </button>
          ))}
        </div>
      </div>
      {isLoading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-muted" />
      ) : isError ? (
        <div role="alert" className="rounded-2xl bg-card p-10 text-center text-destructive">
          Orders could not be loaded. Confirm your admin access and try again.
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl bg-card p-12 text-center text-muted-foreground">
          No orders here.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <article key={order.id} className="rounded-2xl bg-card p-5 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-lg text-primary">{order.order_number}</span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs",
                        STATUS_COLORS[
                          order.order_status === "New" && order.payment_claimed_at
                            ? "Payment reported"
                            : order.order_status === "New"
                              ? "New order"
                              : order.order_status
                        ],
                      )}
                    >
                      {order.order_status === "New" && order.payment_claimed_at
                        ? "Payment reported"
                        : order.order_status === "New"
                          ? "New order"
                          : order.order_status}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Payment: {order.payment_status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm">
                    {order.customer_name} ·{" "}
                    <a href={`tel:${order.customer_phone}`} className="hover:text-primary">
                      {order.customer_phone}
                    </a>
                  </p>
                  <p className="text-sm text-muted-foreground">{order.customer_email}</p>
                  <p className="mt-1 text-sm">
                    {order.fulfilment}
                    {order.fulfilment === "Delivery" ? ` · ${order.delivery_location}` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-display text-xl">{formatNGN(order.items_subtotal_ngn)}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(order.created_at).toLocaleString("en-NG")}
                  </p>
                </div>
              </div>
              <ul className="mt-3 space-y-1 border-t border-border pt-3 text-sm">
                {order.items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-4">
                    <span>
                      {item.quantity} × {item.product_name} ({item.size}, {item.color})
                    </span>
                    <span className="text-muted-foreground">
                      {formatNGN(item.unit_price_ngn * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
              {order.order_status === "New" && (
                <div className="mt-4 space-y-3">
                  {order.payment_claimed_at ? (
                    <p className="text-sm text-sky-800">
                      Customer reported payment{" "}
                      {new Date(order.payment_claimed_at).toLocaleString("en-NG")}. Check the
                      receipt in WhatsApp before approving.
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Waiting for the customer to pay.
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {order.payment_claimed_at && (
                      <button
                        onClick={() => updateStatus(order, "Confirmed")}
                        className="rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground hover:bg-primary hover:text-primary-foreground"
                      >
                        Approve payment
                      </button>
                    )}
                    <button
                      onClick={() => updateStatus(order, "Cancelled")}
                      className="rounded-full bg-destructive/10 px-3 py-1.5 text-xs font-medium text-destructive"
                    >
                      Cancel order
                    </button>
                  </div>
                </div>
              )}
              {order.order_status === "Confirmed" && (
                <button
                  onClick={() => updateStatus(order, "Delivered")}
                  className="mt-4 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground hover:bg-primary hover:text-primary-foreground"
                >
                  Mark delivered
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
