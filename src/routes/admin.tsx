import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import {
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Shirt,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Jibens admin" }, { name: "robots", content: "noindex" }] }),
  component: AdminLayout,
});

const NAV: {
  to: "/admin" | "/admin/orders" | "/admin/menu" | "/admin/customers";
  label: string;
  icon: LucideIcon;
  end?: boolean;
}[] = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/orders", label: "Orders", icon: ClipboardList },
  { to: "/admin/menu", label: "Products", icon: Shirt },
  { to: "/admin/customers", label: "Customers", icon: UsersRound },
];

function AdminLayout() {
  const { user, isAdmin, isStoreAdmin, loading } = useAuth();
  const nav = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (loading) return;
    if (path === "/admin/login") {
      if (user && isAdmin) void nav({ to: "/admin" });
      return;
    }
    if (!user) void nav({ to: "/admin/login" });
    else if (isStoreAdmin && !isAdmin) void nav({ to: "/admin/login" });
  }, [loading, user, isAdmin, isStoreAdmin, path, nav]);

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) return toast.error(error.message);
    await nav({ to: "/admin/login" });
  }

  if (path === "/admin/login") return <Outlet />;

  if (loading)
    return (
      <div className="min-h-screen grid place-items-center text-muted-foreground">Loading…</div>
    );
  if (!user) return null;

  if (!isAdmin) {
    return (
      <div className="min-h-screen grid place-items-center px-4">
        <div className="rounded-3xl bg-card shadow-card p-8 max-w-md text-center">
          <h1 className="font-display text-2xl">Not authorised</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your account ({user.email}) doesn't have admin access yet. Ask the owner to grant the{" "}
            <code className="px-1.5 py-0.5 rounded bg-muted text-xs">admin</code> role from the
            database.
          </p>
          <div className="mt-5 flex justify-center">
            <button
              onClick={() => void signOut()}
              className="rounded-full bg-secondary px-5 py-2 text-sm text-secondary-foreground"
            >
              Sign out
            </button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Only an existing store owner can grant admin access.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="sticky top-0 z-30 glass border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/jibens-logo.jpg" alt="" className="size-9 rounded-md object-cover" />
            <div className="font-display text-lg font-semibold tracking-[0.16em]">
              JIBENS{" "}
              <span className="text-muted-foreground text-sm font-normal tracking-normal">
                / Admin
              </span>
            </div>
          </Link>
          <nav className="hidden md:flex items-center gap-1">
            {NAV.map((n) => {
              const active = n.end ? path === n.to : path.startsWith(n.to);
              return (
                <Link
                  key={n.to}
                  to={n.to}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm",
                    active ? "bg-primary/10 text-primary" : "hover:bg-muted",
                  )}
                >
                  <n.icon className="size-4" /> {n.label}
                </Link>
              );
            })}
          </nav>
          <button
            onClick={() => void signOut()}
            className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm text-secondary-foreground"
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
        <nav className="md:hidden border-t border-border bg-background/80 px-4 py-2 flex gap-2 overflow-x-auto">
          {NAV.map((n) => {
            const active = n.end ? path === n.to : path.startsWith(n.to);
            return (
              <Link
                key={n.to}
                to={n.to}
                className={cn(
                  "shrink-0 inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm",
                  active ? "bg-primary/10 text-primary" : "hover:bg-muted",
                )}
              >
                <n.icon className="size-4" /> {n.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}
