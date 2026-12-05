import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { isPro } from "@/lib/access";
import type { CourseModule } from "@/lib/modules";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { RequirementScreen } from "@/components/gates";
import type { Json } from "@/integrations/supabase/types";

export const Route = createFileRoute("/studio")({
  head: () => ({ meta: [{ title: "Content Studio — TalimPal" }, { name: "description", content: "Author vocational and OHS courses and generate voucher codes." }] }),
  component: Studio,
});

function Studio() {
  const { session, profile, ready, profileLoading } = useAuth();
  if (!ready || profileLoading) return <Skeleton className="h-64" />;
  if (!session) return <RequirementScreen title="Content Studio" need="signin" />;
  if (!isPro(profile)) return <RequirementScreen title="Content Studio" need="pro" />;
  return <div className="space-y-8"><h1 className="text-4xl font-bold uppercase">Content Studio</h1><Builder /><Vouchers /></div>;
}

function Builder() {
  const { session } = useAuth(); const qc = useQueryClient();
  const blank = { title: "", trade_category: "", ctevt_code: "", is_ohs_compliant: false, is_free: true, price_npr: "0", passing_threshold: "80", validity_days: "365" };
  const [f, setF] = useState(blank); const [mods, setMods] = useState<CourseModule[]>([]);
  const set = (k: string, v: unknown) => setF((p) => ({ ...p, [k]: v }));
  const upd = (i: number, m: CourseModule) => setMods((a) => a.map((x, k) => (k === i ? m : x)));
  const save = async (publish: boolean) => {
    const th = Number(f.passing_threshold), vd = Number(f.validity_days);
    if (!f.title.trim() || !f.trade_category.trim()) { toast.error("Add a title and trade category"); return; }
    if (!(th >= 1 && th <= 100) || !(vd >= 1)) { toast.error("Passing score must be 1–100 and validity at least 1 day"); return; }
    if (mods.some((m) => (m.type === "video" ? !m.url.trim() : !m.question.trim() || m.options.some((o) => !o.trim())))) { toast.error("Complete every module"); return; }
    const { error } = await supabase.from("studio_courses").insert({
      author_id: session!.user.id, title: f.title.trim(), trade_category: f.trade_category.trim().toLowerCase().replace(/\s+/g, "_"), ctevt_code: f.ctevt_code.trim() || null,
      is_ohs_compliant: f.is_ohs_compliant, is_free: f.is_free, price_npr: f.is_free ? 0 : Number(f.price_npr) || 0, passing_threshold: th, validity_days: vd,
      modules_json: mods as unknown as NonNullable<Json>, is_published: publish,
    });
    if (error) { toast.error(error.message); return; }
    toast.success(publish ? "Course published" : "Draft saved"); setF(blank); setMods([]); qc.invalidateQueries({ queryKey: ["courses"] }); qc.invalidateQueries({ queryKey: ["my-courses"] });
  };
  return (
    <section className="rounded-lg border bg-card p-5">
      <h2 className="mb-3 text-2xl font-bold uppercase">New course</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2"><Label htmlFor="s-title">Title</Label><Input id="s-title" value={f.title} onChange={(e) => set("title", e.target.value)} /></div>
        <div><Label htmlFor="s-cat">Trade category</Label><Input id="s-cat" placeholder="excavator_operation" value={f.trade_category} onChange={(e) => set("trade_category", e.target.value)} /></div>
        <div><Label htmlFor="s-ctevt">CTEVT code</Label><Input id="s-ctevt" value={f.ctevt_code} onChange={(e) => set("ctevt_code", e.target.value)} /></div>
        <div><Label htmlFor="s-th">Passing score %</Label><Input id="s-th" type="number" value={f.passing_threshold} onChange={(e) => set("passing_threshold", e.target.value)} /></div>
        <div><Label htmlFor="s-vd">Validity (days)</Label><Input id="s-vd" type="number" value={f.validity_days} onChange={(e) => set("validity_days", e.target.value)} /></div>
        <label className="flex items-center gap-2 text-sm"><Switch checked={f.is_ohs_compliant} onCheckedChange={(v) => set("is_ohs_compliant", v)} />OHS compliant</label>
        <div className="flex items-center gap-2 text-sm"><Switch checked={f.is_free} onCheckedChange={(v) => set("is_free", v)} />Free{!f.is_free && <Input aria-label="Price NPR" type="number" className="w-28" value={f.price_npr} onChange={(e) => set("price_npr", e.target.value)} />}</div>
      </div>
      <div className="mt-5 space-y-3">
        {mods.map((m, i) => (
          <div key={i} className="rounded-md border p-3">
            <div className="mb-2 flex items-center justify-between"><b className="text-sm uppercase text-secondary">{i + 1}. {m.type}</b><Button size="icon" variant="ghost" aria-label="Remove module" onClick={() => setMods((a) => a.filter((_, k) => k !== i))}><Trash2 /></Button></div>
            {m.type === "video" ? <div className="grid gap-2 sm:grid-cols-2"><Input aria-label="Video title" placeholder="Video title" value={m.title} onChange={(e) => upd(i, { ...m, title: e.target.value })} /><Input aria-label="Video link" placeholder="YouTube or video link" value={m.url} onChange={(e) => upd(i, { ...m, url: e.target.value })} /></div>
              : <div className="space-y-2"><Input aria-label="Question" placeholder="Question" value={m.question} onChange={(e) => upd(i, { ...m, question: e.target.value })} />
                {m.options.map((o, k) => <div key={k} className="flex items-center gap-2"><input type="radio" aria-label={`Correct answer ${k + 1}`} checked={m.answer === k} onChange={() => upd(i, { ...m, answer: k })} /><Input aria-label={`Option ${k + 1}`} placeholder={`Option ${k + 1}`} value={o} onChange={(e) => upd(i, { ...m, options: m.options.map((x, j) => (j === k ? e.target.value : x)) })} /></div>)}
                <p className="text-xs text-muted-foreground">Select the correct answer.</p></div>}
          </div>))}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setMods((a) => [...a, { type: "video", title: "", url: "" }])}><Plus />Video card</Button>
          <Button variant="outline" onClick={() => setMods((a) => [...a, { type: "quiz", question: "", options: ["", "", "", ""], answer: 0 }])}><Plus />Quiz card</Button>
        </div>
      </div>
      <div className="mt-5 flex gap-2"><Button onClick={() => save(true)}>Publish course</Button><Button variant="secondary" onClick={() => save(false)}>Save draft</Button></div>
    </section>
  );
}

function Vouchers() {
  const { session } = useAuth(); const uid = session!.user.id; const qc = useQueryClient();
  const [course, setCourse] = useState(""); const [count, setCount] = useState("5"); const [exp, setExp] = useState("");
  const { data: courses } = useQuery({ queryKey: ["my-courses", uid], queryFn: async () => (await supabase.from("studio_courses").select("id,title,validity_days").eq("author_id", uid)).data ?? [] });
  const { data: vouchers, isLoading } = useQuery({ queryKey: ["vouchers", uid], queryFn: async () => (await supabase.from("training_vouchers").select("*").eq("created_by", uid).order("created_at", { ascending: false }).limit(100)).data ?? [] });
  const gen = async () => {
    const n = Math.min(100, Math.max(1, Number(count) || 0));
    if (!course) { toast.error("Choose a course"); return; }
    const rows = Array.from({ length: n }, () => ({ code: "TP-" + crypto.randomUUID().slice(0, 8).toUpperCase(), course_id: course, created_by: uid, expires_at: exp ? new Date(exp + "T23:59:59").toISOString() : null }));
    const { error } = await supabase.from("training_vouchers").insert(rows);
    if (error) { toast.error(error.message); return; }
    toast.success(`${n} voucher codes created`); qc.invalidateQueries({ queryKey: ["vouchers"] });
  };
  const title = (id: string) => courses?.find((c) => c.id === id)?.title ?? "Course";
  return (
    <section className="rounded-lg border bg-card p-5">
      <h2 className="mb-3 text-2xl font-bold uppercase">Training voucher codes</h2>
      <div className="grid gap-2 sm:grid-cols-[1fr_100px_160px_auto]">
        <select aria-label="Voucher course" className="h-9 rounded-md border border-input bg-background px-2 text-sm" value={course} onChange={(e) => setCourse(e.target.value)}><option value="">Choose course</option>{(courses ?? []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
        <Input aria-label="Number of codes" type="number" value={count} onChange={(e) => setCount(e.target.value)} />
        <Input aria-label="Voucher expiry" type="date" value={exp} onChange={(e) => setExp(e.target.value)} />
        <Button onClick={gen}>Generate</Button>
      </div>
      {isLoading ? <Skeleton className="mt-4 h-20" /> : !vouchers?.length ? <p className="mt-4 text-sm text-muted-foreground">No voucher codes yet.</p>
        : <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{vouchers.map((v) => <div key={v.id} className="rounded border p-2 text-sm"><code className="font-bold text-primary">{v.code}</code><p className="truncate text-xs text-muted-foreground">{title(v.course_id)} · {v.is_redeemed ? "Redeemed" : "Available"}</p></div>)}</div>}
    </section>
  );
}
