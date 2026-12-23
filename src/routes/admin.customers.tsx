import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { UsersRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/customers")({ component: CustomersPage });

function CustomersPage() {
  const {
    data: customers = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["admin-jibens-customers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("jibens_profiles")
        .select("user_id,email,full_name,phone,created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    refetchInterval: 30_000,
  });

  return (
    <section className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-primary">Store management</p>
        <h1 className="mt-2 font-display text-3xl">Customers</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Registered customer contact details. Passwords are never displayed or stored here.
        </p>
      </div>
      {isError ? (
        <div role="alert" className="rounded-2xl bg-card p-8 text-center text-destructive">
          Customer details could not be loaded. Confirm your admin access and try again.
        </div>
      ) : isLoading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-muted" />
      ) : customers.length === 0 ? (
        <div className="rounded-2xl bg-card p-12 text-center text-muted-foreground">
          No registered customers yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-card shadow-soft">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th scope="col" className="px-5 py-4 font-medium">
                  Name
                </th>
                <th scope="col" className="px-5 py-4 font-medium">
                  Email
                </th>
                <th scope="col" className="px-5 py-4 font-medium">
                  Phone
                </th>
                <th scope="col" className="px-5 py-4 font-medium">
                  Joined
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {customers.map((customer) => (
                <tr key={customer.user_id}>
                  <td className="px-5 py-4 font-medium">
                    {customer.full_name || "Name not provided"}
                  </td>
                  <td className="px-5 py-4">
                    <a href={`mailto:${customer.email}`} className="hover:text-primary">
                      {customer.email || "Email not available"}
                    </a>
                  </td>
                  <td className="px-5 py-4">
                    {customer.phone ? (
                      <a href={`tel:${customer.phone}`} className="hover:text-primary">
                        {customer.phone}
                      </a>
                    ) : (
                      "Not provided"
                    )}
                  </td>
                  <td className="px-5 py-4 text-muted-foreground">
                    {format(new Date(customer.created_at), "d MMM yyyy")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center gap-2 border-t border-border px-5 py-3 text-xs text-muted-foreground">
            <UsersRound className="size-4" /> {customers.length} registered account
            {customers.length === 1 ? "" : "s"}
          </div>
        </div>
      )}
    </section>
  );
}
