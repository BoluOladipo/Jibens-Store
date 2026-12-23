import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Session, User } from "@supabase/supabase-js";

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isStoreAdmin, setIsStoreAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function checkAdmin(currentUser: User | null) {
      if (!currentUser) {
        if (active) {
          setIsAdmin(false);
          setIsStoreAdmin(false);
        }
        return;
      }
      const { data: role, error: roleError } = await supabase.rpc("jibens_has_admin_role");
      if (roleError) {
        console.error("Could not check Jibens admin role:", roleError);
        if (active) {
          setIsAdmin(false);
          setIsStoreAdmin(false);
        }
        return;
      }
      const { data: elevated, error: elevatedError } = await supabase.rpc("jibens_is_admin");
      if (elevatedError) {
        console.error("Could not check elevated Jibens admin access:", elevatedError);
        if (active) {
          setIsAdmin(false);
          setIsStoreAdmin(role);
        }
        return;
      }
      if (active) {
        setIsStoreAdmin(role);
        setIsAdmin(elevated);
      }
    }

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      void checkAdmin(nextSession?.user ?? null);
    });

    void supabase.auth
      .getSession()
      .then(async ({ data, error }) => {
        if (error) throw error;
        if (!active) return;
        setSession(data.session);
        setUser(data.session?.user ?? null);
        await checkAdmin(data.session?.user ?? null);
      })
      .catch((error: unknown) => {
        console.error("Could not load the current Jibens session:", error);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  return { session, user, isAdmin, isStoreAdmin, loading };
}
