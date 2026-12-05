import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, MapPin, Plus, Star, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { isPro } from "@/lib/access";
import { EQUIPMENT_TYPES, NEPAL, label, npr } from "@/lib/nepal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { InquiryBox } from "@/components/inquiry-box";
import { UpgradeModal } from "@/components/gates";
import type { Database } from "@/integrations/supabase/types";

type Listing = Database["public"]["Tables"]["equipment_listings"]["Row"];

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Equipment Rentals — TalimPal" }, { name: "description", content: "Browse heavy equipment for rent across Nepal by location, type, rating and rate." }] }),
  component: Rentals,
});

const sel = "h-9 w-full rounded-md border border-input bg-background px-2 text-sm";

function Rentals() {
  const { profile, session } = useAuth();
  const [prov, setProv] = useState(""); const [dist, setDist] = useState(""); const [city, setCity] = useState("");
  const [type, setType] = useState(""); const [rating, setRating] = useState(0);
  const [mode, setMode] = useState<"daily" | "hourly">("daily"); const [maxRate, setMaxRate] = useState<number | null>(null);
  const [opInc, setOpInc] = useState(false);
  const [open, setOpen] = useState<Listing | null>(null);
  const [listOpen, setListOpen] = useState(false); const [upgrade, setUpgrade] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["listings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("equipment_listings").select("*").eq("is_active", true).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const rateOf = (l: Listing) => (mode === "daily" ? l.rate_daily_npr : l.rate_hourly_npr);
  const top = useMemo(() => Math.max(1000, ...(data ?? []).map((l) => Number(rateOf(l) ?? 0))), [data, mode]);
  const cap = maxRate ?? top;
  const list = (data ?? []).filter((l) =>
    (!prov || l.state_province === prov) && (!dist || l.district === dist) && (!city || l.city === city) &&
    (!type || l.equipment_type === type) && Number(l.provider_rating) >= rating && (!opInc || l.operator_included) &&
    rateOf(l) != null && Number(rateOf(l)) <= cap);

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="h-fit space-y-4 rounded-lg border bg-card p-4">
        <h2 className="text-xl font-bold uppercase">Filters</h2>
        <div className="space-y-1"><Label htmlFor="f-prov">State / Province</Label>
          <select id="f-prov" className={sel} value={prov} onChange={(e) => { setProv(e.target.value); setDist(""); setCity(""); }}><option value="">All provinces</option>{Object.keys(NEPAL).map((p) => <option key={p}>{p}</option>)}</select></div>
        <div className="space-y-1"><Label htmlFor="f-dist">District</Label>
          <select id="f-dist" className={sel} value={dist} disabled={!prov} onChange={(e) => { setDist(e.target.value); setCity(""); }}><option value="">All districts</option>{Object.keys(NEPAL[prov] ?? {}).map((d) => <option key={d}>{d}</option>)}</select></div>
        <div className="space-y-1"><Label htmlFor="f-city">City</Label>
          <select id="f-city" className={sel} value={city} disabled={!dist} onChange={(e) => setCity(e.target.value)}><option value="">All cities</option>{(NEPAL[prov]?.[dist] ?? []).map((c) => <option key={c}>{c}</option>)}</select></div>
        <div className="space-y-1"><Label htmlFor="f-type">Equipment type</Label>
          <select id="f-type" className={sel} value={type} onChange={(e) => setType(e.target.value)}><option value="">All types</option>{EQUIPMENT_TYPES.map((t) => <option key={t} value={t}>{label(t)}</option>)}</select></div>
        <div className="space-y-1"><Label htmlFor="f-rating">Minimum rating</Label>
          <select id="f-rating" className={sel} value={rating} onChange={(e) => setRating(Number(e.target.value))}>{[0, 3, 3.5, 4, 4.5].map((r) => <option key={r} value={r}>{r ? `${r}+ stars` : "Any rating"}</option>)}</select></div>
        <div className="space-y-2">
          <div className="grid grid-cols-2 rounded-md border p-1">{(["hourly", "daily"] as const).map((m) => <button key={m} onClick={() => { setMode(m); setMaxRate(null); }} className={`rounded px-2 py-1 text-xs font-bold uppercase ${mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{m} NPR</button>)}</div>
          <p className="text-sm">Up to <b>{npr(cap)}</b></p>
          <Slider aria-label="Maximum rate" min={0} max={top} step={100} value={[cap]} onValueChange={(v) => setMaxRate(v[0] ?? top)} />
        </div>
        <label className="flex items-center justify-between text-sm">Operator included <Switch checked={opInc} onCheckedChange={setOpInc} /></label>
      </aside>
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div><h1 className="text-4xl font-bold uppercase">Equipment Rentals</h1><p className="text-muted-foreground">Verified machines and operators across Nepal.</p></div>
          <Button onClick={() => (session && isPro(profile) ? setListOpen(true) : setUpgrade(true))}><Plus />List Equipment</Button>
        </div>
        {error && <p className="text-destructive">Couldn't load listings: {(error as Error).message}</p>}
        {isLoading ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-52" />)}</div>
          : list.length === 0 ? <div className="rounded-lg border border-dashed p-12 text-center text-muted-foreground">{data?.length ? "No equipment matches these filters." : "No equipment has been listed yet."}</div>
          : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{list.map((l) => (
            <button key={l.id} onClick={() => setOpen(l)} className="rounded-lg border bg-card p-4 text-left transition hover:border-primary">
              <div className="flex items-center justify-between gap-2"><span className="rounded bg-muted px-2 py-0.5 text-xs uppercase">{label(l.equipment_type)}</span>{l.is_compliance_verified && <span className="flex items-center gap-1 rounded bg-secondary/15 px-2 py-0.5 text-xs font-semibold text-secondary"><BadgeCheck className="size-3" />Verified</span>}</div>
              <h3 className="mt-3 font-sans text-lg font-bold text-pal">{l.title}</h3>
              <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-3" />{l.city}, {l.district}</p>
              <div className="mt-3 flex items-center justify-between text-sm"><span className="font-semibold">{npr(rateOf(l))}<span className="text-muted-foreground">/{mode === "daily" ? "day" : "hr"}</span></span><span className="flex items-center gap-1"><Star className="size-3 fill-primary text-primary" />{Number(l.provider_rating).toFixed(1)}</span></div>
              {l.operator_included && <p className="mt-2 flex items-center gap-1 text-xs text-secondary"><UserCheck className="size-3" />Operator included</p>}
            </button>))}</div>}
      </section>
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent>{open && <>
          <DialogHeader><DialogTitle className="text-2xl font-bold text-pal">{open.title}</DialogTitle></DialogHeader>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <dt className="text-muted-foreground">Type</dt><dd>{label(open.equipment_type)}</dd>
            <dt className="text-muted-foreground">Registration</dt><dd>{open.registration_number}</dd>
            <dt className="text-muted-foreground">Location</dt><dd>{open.city}, {open.district}, {open.state_province}</dd>
            <dt className="text-muted-foreground">Hourly</dt><dd>{npr(open.rate_hourly_npr)}</dd>
            <dt className="text-muted-foreground">Daily</dt><dd>{npr(open.rate_daily_npr)}</dd>
            <dt className="text-muted-foreground">Compliance</dt><dd>{open.is_compliance_verified ? "Verified" : "Not yet verified"}</dd>
          </dl>
          <InquiryBox providerId={open.provider_id} target={{ equipment_id: open.id }} />
        </>}</DialogContent>
      </Dialog>
      <ListForm open={listOpen} onOpenChange={setListOpen} />
      <UpgradeModal open={upgrade} onOpenChange={setUpgrade} feature="equipment listings" />
    </div>
  );
}

function ListForm({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { session } = useAuth(); const qc = useQueryClient();
  const [f, setF] = useState({ title: "", equipment_type: "excavator", registration_number: "", state_province: "", district: "", city: "", rate_hourly_npr: "", rate_daily_npr: "", operator_included: false });
  const set = (k: string, v: unknown) => setF((p) => ({ ...p, [k]: v }));
  const submit = async () => {
    if (!f.title.trim() || !f.registration_number.trim() || !f.city || !Number(f.rate_daily_npr)) { toast.error("Fill title, registration, location and daily rate"); return; }
    const { error } = await supabase.from("equipment_listings").insert({
      provider_id: session!.user.id, title: f.title.trim(), equipment_type: f.equipment_type, registration_number: f.registration_number.trim(),
      state_province: f.state_province, district: f.district, city: f.city, rate_daily_npr: Number(f.rate_daily_npr),
      rate_hourly_npr: f.rate_hourly_npr ? Number(f.rate_hourly_npr) : null, operator_included: f.operator_included, is_compliance_verified: false,
    });
    if (error) { toast.error(error.message); return; }
    toast.success("Listing published"); qc.invalidateQueries({ queryKey: ["listings"] }); onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>List equipment</DialogTitle></DialogHeader>
        <div className="grid gap-3">
          <div><Label htmlFor="l-title">Equipment name & model</Label><Input id="l-title" placeholder="e.g. Hyundai R210 Excavator" value={f.title} onChange={(e) => set("title", e.target.value)} /></div>
          <div><Label htmlFor="l-type">Type</Label><select id="l-type" className={sel} value={f.equipment_type} onChange={(e) => set("equipment_type", e.target.value)}>{EQUIPMENT_TYPES.map((t) => <option key={t} value={t}>{label(t)}</option>)}</select></div>
          <div><Label htmlFor="l-reg">Registration number</Label><Input id="l-reg" value={f.registration_number} onChange={(e) => set("registration_number", e.target.value)} /></div>
          <div className="grid grid-cols-3 gap-2">
            <select aria-label="Province" className={sel} value={f.state_province} onChange={(e) => setF((p) => ({ ...p, state_province: e.target.value, district: "", city: "" }))}><option value="">Province</option>{Object.keys(NEPAL).map((p) => <option key={p}>{p}</option>)}</select>
            <select aria-label="District" className={sel} value={f.district} onChange={(e) => setF((p) => ({ ...p, district: e.target.value, city: "" }))}><option value="">District</option>{Object.keys(NEPAL[f.state_province] ?? {}).map((p) => <option key={p}>{p}</option>)}</select>
            <select aria-label="City" className={sel} value={f.city} onChange={(e) => set("city", e.target.value)}><option value="">City</option>{(NEPAL[f.state_province]?.[f.district] ?? []).map((p) => <option key={p}>{p}</option>)}</select>
          </div>
          <div className="grid grid-cols-2 gap-2"><Input aria-label="Hourly rate" type="number" placeholder="Hourly NPR" value={f.rate_hourly_npr} onChange={(e) => set("rate_hourly_npr", e.target.value)} /><Input aria-label="Daily rate" type="number" placeholder="Daily NPR" value={f.rate_daily_npr} onChange={(e) => set("rate_daily_npr", e.target.value)} /></div>
          <label className="flex items-center justify-between text-sm">Operator included <Switch checked={f.operator_included} onCheckedChange={(v) => set("operator_included", v)} /></label>
          <p className="text-xs text-muted-foreground">The verified badge appears only after linked compliance documents are approved.</p>
          <Button onClick={submit}>Publish listing</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
