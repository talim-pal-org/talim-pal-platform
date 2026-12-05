import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { UserCircle, Wrench } from "lucide-react";
import logo from "@/assets/talimpal-logo.png.asset.json";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { ohsStatus } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { AuthDialog } from "./auth-dialog";

const TABS = [
  { to: "/", label: "Equipment Rentals" },
  { to: "/training", label: "Vocational & OHS Training" },
  { to: "/vault", label: "Verification Vault" },
  { to: "/gate", label: "Site Gate Inspector" },
] as const;

export function Header() {
  const { session } = useAuth();
  const [open, setOpen] = useState(false);
  const uid = session?.user.id;
  const { data } = useQuery({
    queryKey: ["ohs", uid], enabled: !!uid,
    queryFn: async () => {
      const [p, v] = await Promise.all([
        supabase.from("osh_passports").select("is_active, valid_until").eq("operator_id", uid!),
        supabase.from("verifications").select("id").eq("user_id", uid!).eq("verification_status", "pending").limit(1),
      ]);
      return { passports: p.data ?? [], pending: (v.data ?? []).length > 0 };
    },
  });
  const status = ohsStatus(!!uid, data?.passports ?? [], data?.pending ?? false);
  const pill = {
    guest: ["OHS STATUS: GUEST • SIGN IN", "border-primary/50 text-primary"],
    unverified: ["OHS STATUS: UNVERIFIED", "border-primary/60 bg-primary/10 text-primary"],
    pending: ["OHS STATUS: PENDING REVIEW", "border-primary/60 bg-primary/10 text-primary"],
    compliant: ["OHS STATUS: COMPLIANT", "border-success/60 bg-success/15 text-success"],
  }[status];
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <img src={logo.url} alt="TalimPal logo" className="size-9 rounded" />
          <span className="font-display text-2xl font-bold">Talim<span className="text-pal">Pal</span></span>
        </Link>
        <button onClick={() => !uid && setOpen(true)} className={`rounded-full border px-3 py-1 text-[11px] font-bold tracking-wider ${pill[1]}`}>{pill[0]}</button>
        <div className="ml-auto flex items-center gap-2">
          <Button asChild variant="outline" size="sm"><Link to="/studio"><Wrench />Open Content Studio</Link></Button>
          {uid ? (
            <Button asChild variant="ghost" size="icon" aria-label="Profile & Support"><Link to="/profile"><UserCircle className="size-6!" /></Link></Button>
          ) : (
            <Button size="sm" onClick={() => setOpen(true)}>Sign In / Sign Up</Button>
          )}
        </div>
      </div>
      <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4">
        {TABS.map((t) => (
          <Link key={t.to} to={t.to} activeOptions={{ exact: true }} className="whitespace-nowrap border-b-2 border-transparent px-3 py-2 text-sm font-semibold text-muted-foreground hover:text-foreground" activeProps={{ className: "border-primary! text-foreground!" }}>{t.label}</Link>
        ))}
      </nav>
      <AuthDialog open={open} onOpenChange={setOpen} />
    </header>
  );
}
