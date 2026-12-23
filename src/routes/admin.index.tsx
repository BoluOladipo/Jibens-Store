import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatNGN, type StoreOrderItem } from "@/lib/products";

export const Route = createFileRoute("/admin/")({ component: Dashboard });

function Dashboard() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-jibens-stats"],
    queryFn: async () => {
      const { data: orders, error } = await supabase
        .from("jibens_orders")
        .select("id,order_status,payment_status,payment_claimed_at,items_subtotal_ngn");
      if (error) throw error;
      const { data: items, error: itemError } = await supabase
        .from("jibens_order_items")
        .select("product_name,quantity");
      if (itemError) throw itemError;
      const statuses = (orders ?? []).reduce<Record<string, number>>((counts, order) => {
        counts[order.order_status] = (counts[order.order_status] ?? 0) + 1;
        return counts;
      }, {});
      const paymentReported = (orders ?? []).filter(
        (order) => order.order_status === "New" && order.payment_claimed_at,
      ).length;
      const newUnpaid = (orders ?? []).filter(
        (order) => order.order_status === "New" && !order.payment_claimed_at,
      ).length;
      const revenue = (orders ?? [])
        .filter((order) => order.payment_status === "Confirmed")
        .reduce((sum, order) => sum + order.items_subtotal_ngn, 0);
      const productCounts = (items as Pick<StoreOrderItem, "product_name" | "quantity">[]).reduce<
        Record<string, number>
      >((counts, item) => {
        counts[item.product_name] = (counts[item.product_name] ?? 0) + item.quantity;
        return counts;
      }, {});
      const bestsellers = Object.entries(productCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);
      return {
        total: orders?.length ?? 0,
        statuses,
        paymentReported,
        newUnpaid,
        revenue,
        bestsellers,
      };
    },
    refetchInterval: 15_000,
  });

  const stats = [
    { label: "Total orders", value: data?.total ?? 0 },
    { label: "New orders", value: data?.newUnpaid ?? 0 },
    { label: "Payment reported", value: data?.paymentReported ?? 0 },
    { label: "Confirmed", value: data?.statuses.Confirmed ?? 0 },
    { label: "Delivered", value: data?.statuses.Delivered ?? 0 },
    { label: "Cancelled", value: data?.statuses.Cancelled ?? 0 },
    { label: "Confirmed revenue", value: formatNGN(data?.revenue ?? 0) },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl">Dashboard</h1>
        <p className="text-muted-foreground">Overview of Jibens orders and sales.</p>
      </div>
      {isError ? (
        <div role="alert" className="rounded-2xl bg-card p-8 text-destructive">
          Dashboard data could not be loaded. Confirm your admin access and try again.
        </div>
      ) : isLoading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-muted" />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
              <article key={stat.label} className="rounded-2xl bg-card p-5 shadow-soft">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">
                  {stat.label}
                </p>
                <p className="mt-2 font-display text-3xl">{stat.value}</p>
              </article>
            ))}
          </div>
          <section className="rounded-2xl bg-card p-6 shadow-soft">
            <h2 className="font-display text-xl">Most ordered products</h2>
            {!data?.bestsellers.length ? (
              <p className="mt-4 text-sm text-muted-foreground">No orders yet.</p>
            ) : (
              <ul className="mt-4 divide-y divide-border">
                {data.bestsellers.map(([name, quantity]) => (
                  <li key={name} className="flex justify-between py-3 text-sm">
                    <span>{name}</span>
                    <strong>{quantity}</strong>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
