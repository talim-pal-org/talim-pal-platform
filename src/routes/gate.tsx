import { useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { isEnterprise } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { RequirementScreen } from "@/components/gates";
import { QrScanner } from "@/components/qr-scanner";

export const Route = createFileRoute("/gate")({
  head: () => ({ meta: [{ title: "Site Gate Inspector — TalimPal" }, { name: "description", content: "Scan TalimPal QR OHS passports at the site gate." }] }),
  component: Gate,
});
type Result = { access_granted: boolean; verdict: string; operator_name: string | null; valid_until: string | null; missing_compliance_details: string[] };

function Gate() {
  const { session, profile, ready, profileLoading } = useAuth();
  if (!ready || profileLoading) return <Skeleton className="h-64" />;
  if (!session) return <RequirementScreen title="Site Gate Inspector" need="signin" />;
  if (!isEnterprise(profile)) return <RequirementScreen title="Site Gate Inspector" need="enterprise" />;
  return <Inspector />;
}

function Inspector() {
  const { session } = useAuth(); const qc = useQueryClient();
  const [site, setSite] = useState("Main Work Zone"); const [hash, setHash] = useState(""); const [cam, setCam] = useState(false);
  const [busy, setBusy] = useState(false); const [result, setResult] = useState<Result | null>(null); const last = useRef("");
  const { data: logs, isLoading } = useQuery({ queryKey: ["gate-logs"], refetchInterval: 15000, queryFn: async () => {
    const { data, error } = await supabase.from("site_gate_logs").select("*").eq("inspector_id", session!.user.id).order("scanned_at", { ascending: false }).limit(20);
    if (error) throw error; return data; } });
  const check = async (code: string) => {
    const c = code.trim(); if (!c || !site.trim()) { toast.error("Enter a site name and QR code"); return; }
    setBusy(true);
    const { data, error } = await supabase.rpc("verify_site_gate_qr", { p_qr_code_hash: c, p_site_name: site.trim() });
    setBusy(false);
    if (error) { setResult({ access_granted: false, verdict: "ACCESS DENIED", operator_name: null, valid_until: null, missing_compliance_details: [error.message] }); return; }
    const r = data as unknown as Result;
    setResult({ ...r, access_granted: r?.access_granted === true, missing_compliance_details: Array.isArray(r?.missing_compliance_details) ? r.missing_compliance_details : [] });
    qc.invalidateQueries({ queryKey: ["gate-logs"] });
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-4">
        <h1 className="text-4xl font-bold uppercase">Site Gate Inspector</h1>
        <div className="space-y-3 rounded-lg border bg-card p-4">
          <div><Label htmlFor="g-site">Site name</Label><Input id="g-site" value={site} onChange={(e) => setSite(e.target.value)} /></div>
          <Button variant="outline" onClick={() => setCam(!cam)}><Camera />{cam ? "Stop camera" : "Scan with camera"}</Button>
          {cam && <QrScanner onScan={(t) => { if (t !== last.current) { last.current = t; setHash(t); check(t); } }} />}
          <div className="flex gap-2"><Input aria-label="QR passport code" placeholder="Or type the QR passport code" value={hash} onChange={(e) => setHash(e.target.value)} /><Button disabled={busy} onClick={() => check(hash)}>Verify</Button></div>
        </div>
        {result && (result.access_granted
          ? <div className="rounded-lg bg-success p-6 text-success-foreground"><CheckCircle2 className="size-10" /><p className="font-display text-5xl font-bold">ACCESS GRANTED</p><p className="mt-2 text-lg font-semibold">{result.operator_name}</p><p>Valid until {result.valid_until}</p></div>
          : <div className="rounded-lg bg-destructive p-6 text-destructive-foreground"><XCircle className="size-10" /><p className="font-display text-5xl font-bold">ACCESS DENIED</p>{result.operator_name && <p className="mt-2 text-lg font-semibold">{result.operator_name}</p>}<ul className="mt-3 list-disc space-y-1 pl-5">{result.missing_compliance_details.length ? result.missing_compliance_details.map((m, i) => <li key={i}>{m}</li>) : <li>Compliance could not be confirmed</li>}</ul></div>)}
      </div>
      <aside className="h-fit rounded-lg border bg-card p-4">
        <h2 className="mb-3 text-xl font-bold uppercase">Recent scans</h2>
        {isLoading ? <Skeleton className="h-32" /> : !logs?.length ? <p className="text-sm text-muted-foreground">No scans yet.</p>
          : <ul className="space-y-2">{logs.map((l) => <li key={l.id} className="rounded border p-2 text-sm"><span className={`font-bold ${l.access_granted ? "text-success" : "text-destructive"}`}>{l.verdict}</span><p className="truncate text-xs text-muted-foreground">{l.site_name} · {new Date(l.scanned_at).toLocaleString()}</p></li>)}</ul>}
      </aside>
    </div>
  );
}
