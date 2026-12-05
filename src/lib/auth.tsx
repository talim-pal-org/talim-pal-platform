import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Profile } from "./access";

type AuthCtx = { session: Session | null; ready: boolean; profile: Profile | null; profileLoading: boolean };
const Ctx = createContext<AuthCtx>({ session: null, ready: false, profile: null, profileLoading: false });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const qc = useQueryClient();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); qc.invalidateQueries(); });
    supabase.auth.getSession().then(({ data: d }) => { setSession(d.session); setReady(true); });
    return () => data.subscription.unsubscribe();
  }, [qc]);
  const uid = session?.user.id;
  const { data, isLoading } = useQuery({
    queryKey: ["profile", uid],
    enabled: !!uid,
    queryFn: async () => {
      const { data, error } = await supabase.from("users").select("*").eq("id", uid!).maybeSingle();
      if (error) throw error;
      return data as Profile | null;
    },
  });
  return <Ctx.Provider value={{ session, ready, profile: data ?? null, profileLoading: !!uid && isLoading }}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);
