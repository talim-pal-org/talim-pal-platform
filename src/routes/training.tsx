import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { GraduationCap, ShieldCheck, Ticket } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { passesQuiz } from "@/lib/access";
import { embedUrl, parseModules, scoreQuiz } from "@/lib/modules";
import { label, npr } from "@/lib/nepal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { InquiryBox } from "@/components/inquiry-box";
import { SignInCard } from "@/components/gates";
import type { Database } from "@/integrations/supabase/types";

type Course = Database["public"]["Tables"]["studio_courses"]["Row"];
export const Route = createFileRoute("/training")({
  head: () => ({ meta: [{ title: "Vocational & OHS Training — TalimPal" }, { name: "description", content: "Vocational and OHS-compliant training courses for equipment operators in Nepal." }] }),
  component: Training,
});

function Training() {
  const { session } = useAuth(); const uid = session?.user.id; const qc = useQueryClient();
  const [cat, setCat] = useState(""); const [ohs, setOhs] = useState(false); const [price, setPrice] = useState<"all" | "free" | "paid">("all");
  const [open, setOpen] = useState<Course | null>(null); const [playing, setPlaying] = useState<Course | null>(null);
  const [redeem, setRedeem] = useState(false); const [code, setCode] = useState("");
  const { data, isLoading } = useQuery({ queryKey: ["courses"], queryFn: async () => {
    const { data, error } = await supabase.from("studio_courses").select("*").eq("is_published", true).order("created_at", { ascending: false });
    if (error) { toast.error(error.message); throw error; } return data; } });
  const { data: unlocked } = useQuery({ queryKey: ["unlocked", uid], enabled: !!uid, queryFn: async () => {
    const { data } = await supabase.from("training_vouchers").select("course_id").eq("redeemed_by", uid!).eq("is_redeemed", true);
    return new Set((data ?? []).map((v) => v.course_id)); } });
  const cats = [...new Set((data ?? []).map((c) => c.trade_category))];
  const list = (data ?? []).filter((c) => (!cat || c.trade_category === cat) && (!ohs || c.is_ohs_compliant) && (price === "all" || (price === "free") === c.is_free));
  const canTake = (c: Course) => c.is_free || c.author_id === uid || !!unlocked?.has(c.id);

  const doRedeem = async () => {
    const c = code.trim();
    if (!c || c.length > 100) { toast.error("Enter a valid voucher code"); return; }
    const { data, error } = await supabase.rpc("redeem_training_voucher", { p_code: c });
    if (error) { toast.error("That voucher couldn't be redeemed. Check the code and try again."); return; }
    const r = (data ?? {}) as { success?: boolean; already_owned?: boolean; course_title?: string | null; message?: string | null };
    if (!r.success) { toast.error(r.message || "That voucher code is invalid or already used"); return; }
    toast.success(r.already_owned ? `You already have access to ${r.course_title ?? "this course"}` : `Unlocked: ${r.course_title ?? "course"}`);
    setCode(""); setRedeem(false); qc.invalidateQueries({ queryKey: ["unlocked"] });
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-4xl font-bold uppercase">Vocational & OHS Training</h1><p className="text-muted-foreground">Earn completions and QR OHS passports for site access.</p></div>
        {uid && <Button variant="outline" onClick={() => setRedeem(true)}><Ticket />Redeem Voucher Code</Button>}
      </div>
      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3">
        <select aria-label="Trade category" value={cat} onChange={(e) => setCat(e.target.value)} className="h-9 rounded-md border border-input bg-background px-2 text-sm"><option value="">All trades</option>{cats.map((c) => <option key={c} value={c}>{label(c)}</option>)}</select>
        <label className="flex items-center gap-2 text-sm"><Switch checked={ohs} onCheckedChange={setOhs} />OHS compliant only</label>
        <div className="flex rounded-md border p-1">{(["all", "free", "paid"] as const).map((p) => <button key={p} onClick={() => setPrice(p)} className={`rounded px-3 py-1 text-xs font-bold uppercase ${price === p ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{p}</button>)}</div>
      </div>
      {isLoading ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-44" />)}</div>
        : list.length === 0 ? <div className="rounded-lg border border-dashed p-12 text-center text-muted-foreground">{data?.length ? "No courses match these filters." : "No courses have been published yet."}</div>
        : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((c) => (
          <button key={c.id} onClick={() => setOpen(c)} className="rounded-lg border bg-card p-4 text-left hover:border-primary">
            <div className="flex flex-wrap gap-2 text-xs"><span className="rounded bg-muted px-2 py-0.5 uppercase">{label(c.trade_category)}</span>{c.is_ohs_compliant && <span className="flex items-center gap-1 rounded bg-secondary/15 px-2 py-0.5 font-semibold text-secondary"><ShieldCheck className="size-3" />OHS</span>}{c.ctevt_code && <span className="rounded border px-2 py-0.5">CTEVT {c.ctevt_code}</span>}</div>
            <h3 className="mt-3 text-xl font-bold">{c.title}</h3>
            <p className="mt-2 text-sm"><b className="text-primary">{c.is_free ? "FREE" : npr(c.price_npr)}</b> · pass {c.passing_threshold}% · valid {c.validity_days} days</p>
          </button>))}</div>}
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent>{open && <>
          <DialogHeader><DialogTitle className="text-2xl">{open.title}</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">{parseModules(open.modules_json).length} modules · passing score {open.passing_threshold}%</p>
          {!uid ? <SignInCard text="Sign in for free to open training content and message the training provider" />
            : <>
              {canTake(open) ? <Button onClick={() => { setPlaying(open); setOpen(null); }}><GraduationCap />Start course</Button>
                : <div className="rounded-md border p-3 text-sm">This is a paid course. <Button variant="link" className="px-1" onClick={() => setRedeem(true)}>Redeem a voucher</Button>to unlock it.</div>}
              <InquiryBox providerId={open.author_id} target={{ course_id: open.id }} />
            </>}
        </>}</DialogContent>
      </Dialog>
      <Dialog open={redeem} onOpenChange={setRedeem}>
        <DialogContent><DialogHeader><DialogTitle>Redeem voucher code</DialogTitle></DialogHeader>
          <Input aria-label="Voucher code" placeholder="TP-XXXX-XXXX" value={code} onChange={(e) => setCode(e.target.value)} /><Button onClick={doRedeem}>Redeem</Button></DialogContent>
      </Dialog>
      {playing && <Player course={playing} onClose={() => setPlaying(null)} />}
    </div>
  );
}

function Player({ course, onClose }: { course: Course; onClose: () => void }) {
  const { session } = useAuth(); const qc = useQueryClient();
  const mods = parseModules(course.modules_json);
  const [i, setI] = useState(0); const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<{ score: number; passed: boolean } | null>(null);
  const m = mods[i];
  const finish = async () => {
    const score = scoreQuiz(mods, answers); const passed = passesQuiz(score, course.passing_threshold);
    setResult({ score, passed });
    if (passed) {
      const { error } = await supabase.from("course_completions").insert({ user_id: session!.user.id, course_id: course.id, score_percent: score, passed: true });
      if (error) { toast.error(error.message); return; }
      toast.success("Completion recorded");
      const { data: claim, error: cErr } = await supabase.rpc("claim_course_passport", { p_course_id: course.id });
      const c = (claim ?? {}) as { success?: boolean; message?: string | null };
      if (cErr) toast.error("Your completion was saved, but the OHS passport couldn't be issued yet.");
      else if (c.success === false) toast.info(c.message || "No passport was issued for this course.");
      else toast.success(c.message || "OHS passport issued — see your profile");
      qc.invalidateQueries({ queryKey: ["completions"] }); qc.invalidateQueries({ queryKey: ["passports"] }); qc.invalidateQueries({ queryKey: ["ohs"] });
    }
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>{course.title}</DialogTitle></DialogHeader>
        {mods.length === 0 ? <p className="text-muted-foreground">This course has no modules yet.</p>
          : result ? <div className={`rounded-md p-6 text-center ${result.passed ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}`}><p className="font-display text-4xl font-bold">{result.score}%</p><p>{result.passed ? "Passed — well done!" : `You need ${course.passing_threshold}% to pass.`}</p>{!result.passed && <Button className="mt-3" onClick={() => { setResult(null); setI(0); setAnswers({}); }}>Try again</Button>}</div>
          : <>
            <p className="text-xs text-muted-foreground">Slide {i + 1} of {mods.length}</p>
            {m?.type === "video" ? <div><h3 className="mb-2 text-lg font-bold">{m.title}</h3><div className="aspect-video overflow-hidden rounded-md bg-muted"><iframe title={m.title} src={embedUrl(m.url)} className="size-full" allowFullScreen /></div></div>
              : m?.type === "quiz" ? <div><h3 className="mb-3 text-lg font-bold">{m.question}</h3><div className="grid gap-2">{m.options.map((o, k) => <button key={k} onClick={() => setAnswers((a) => ({ ...a, [i]: k }))} className={`rounded-md border p-3 text-left text-sm ${answers[i] === k ? "border-primary bg-primary/10" : ""}`}>{o}</button>)}</div></div> : null}
            <div className="flex justify-between"><Button variant="outline" disabled={i === 0} onClick={() => setI(i - 1)}>Back</Button>{i < mods.length - 1 ? <Button onClick={() => setI(i + 1)}>Next</Button> : <Button onClick={finish}>Submit</Button>}</div>
          </>}
      </DialogContent>
    </Dialog>
  );
}
