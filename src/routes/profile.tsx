import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { today } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { RequirementScreen } from "@/components/gates";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "Profile & Support — TalimPal" }, { name: "robots", content: "noindex" }] }),
  component: Profile,
});
const FAQ = [
  ["How do I get an OHS passport?", "Pass your employer's onboarding course. The enterprise then issues a QR passport valid for the course's validity window."],
  ["Why is my status unverified?", "Your status turns compliant only with an active, unexpired QR passport."],
  ["How do I unlock a paid course?", "Redeem a voucher code from your training provider on the training page."],
  ["How do I upgrade to Pro or Enterprise?", "Contact Harihara Technical Solutions and Enterprises to change your subscription."],
];

function Profile() {
  const { session, profile, ready, profileLoading } = useAuth(); const nav = useNavigate();
  if (!ready || profileLoading) return <Skeleton className="h-64" />;
  if (!session) return <RequirementScreen title="Profile & Support" need="signin" />;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-6"><Details /><Password /><Support /></div>
      <div className="space-y-6"><Trainings /><Passports />
        <section className="rounded-lg border bg-card p-5"><h2 className="text-2xl font-bold uppercase">Help & FAQs</h2><Accordion type="single" collapsible>{FAQ.map(([q = "", a]) => <AccordionItem key={q} value={q}><AccordionTrigger>{q}</AccordionTrigger><AccordionContent className="text-muted-foreground">{a}</AccordionContent></AccordionItem>)}</Accordion></section>
        <Button variant="outline" onClick={async () => { await supabase.auth.signOut(); nav({ to: "/" }); }}>Sign out</Button>
      </div>
      {!profile && <p className="text-destructive">Your profile record could not be loaded.</p>}
    </div>
  );
}

function Details() {
  const { profile, session } = useAuth(); const qc = useQueryClient();
  const [f, setF] = useState({ full_name: "", phone_number: "", date_of_birth: "" });
  useEffect(() => { if (profile) setF({ full_name: profile.full_name, phone_number: profile.phone_number ?? "", date_of_birth: profile.date_of_birth ?? "" }); }, [profile]);
  const save = async () => {
    if (!f.full_name.trim()) { toast.error("Name is required"); return; }
    const { error } = await supabase.from("users").update({ full_name: f.full_name.trim(), phone_number: f.phone_number.trim() || null, date_of_birth: f.date_of_birth || null }).eq("id", session!.user.id);
    if (error) { toast.error(error.message); return; }
    toast.success("Profile saved"); qc.invalidateQueries({ queryKey: ["profile"] });
  };
  const tier = profile?.subscription_tier ?? "free";
  return (
    <section className="rounded-lg border bg-card p-5">
      <div className="flex flex-wrap items-center gap-2"><h2 className="text-2xl font-bold uppercase">My profile</h2><span className={`rounded px-2 py-0.5 text-xs font-bold uppercase ${tier === "free" ? "bg-muted" : tier === "pro" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}>{tier}</span>{profile && profile.max_seats > 1 && <span className="rounded border px-2 py-0.5 text-xs">{profile.max_seats} seats</span>}<span className="rounded border px-2 py-0.5 text-xs capitalize">{profile?.role.replace("_", " ")}</span></div>
      <p className="mt-1 text-xs text-muted-foreground">{session!.user.email} · TalimPal ID <code>{session!.user.id}</code></p>
      <div className="mt-3 grid gap-3">
        <div><Label htmlFor="p-name">Full name</Label><Input id="p-name" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></div>
        <div><Label htmlFor="p-phone">Phone number</Label><Input id="p-phone" value={f.phone_number} onChange={(e) => setF({ ...f, phone_number: e.target.value })} /></div>
        <div><Label htmlFor="p-dob">Date of birth</Label><Input id="p-dob" type="date" value={f.date_of_birth} onChange={(e) => setF({ ...f, date_of_birth: e.target.value })} /></div>
        <Button onClick={save}>Save profile</Button>
      </div>
    </section>
  );
}

function Password() {
  const [pw, setPw] = useState("");
  const change = async () => {
    if (pw.length < 8) { toast.error("Use at least 8 characters"); return; }
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) { toast.error(error.message); return; }
    toast.success("Password changed"); setPw("");
  };
  return <section className="rounded-lg border bg-card p-5"><h2 className="mb-3 text-2xl font-bold uppercase">Change password</h2><div className="flex gap-2"><Input aria-label="New password" type="password" placeholder="New password" value={pw} onChange={(e) => setPw(e.target.value)} /><Button onClick={change}>Update</Button></div></section>;
}

function Support() {
  const { session } = useAuth(); const [f, setF] = useState({ category: "bug_report", subject: "", description: "" });
  const send = async () => {
    if (!f.subject.trim() || !f.description.trim()) { toast.error("Add a subject and description"); return; }
    const { error } = await supabase.from("support_tickets").insert({ user_id: session!.user.id, category: f.category, subject: f.subject.trim().slice(0, 200), description: f.description.trim().slice(0, 5000), page_path: document.referrer ? new URL(document.referrer).pathname : window.location.pathname });
    if (error) { toast.error(error.message); return; }
    toast.success("Ticket submitted — we'll be in touch"); setF({ ...f, subject: "", description: "" });
  };
  return (
    <section className="rounded-lg border bg-card p-5"><h2 className="mb-3 text-2xl font-bold uppercase">Report a bug / get support</h2>
      <div className="grid gap-2">
        <select aria-label="Ticket category" className="h-9 rounded-md border border-input bg-background px-2 text-sm" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}><option value="bug_report">Bug report</option><option value="account">Account</option><option value="billing">Billing</option><option value="other">Other</option></select>
        <Input aria-label="Subject" placeholder="Subject" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} />
        <Textarea aria-label="Description" placeholder="What happened?" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        <Button onClick={send}>Submit ticket</Button>
      </div>
    </section>
  );
}

function Trainings() {
  const { session } = useAuth(); const uid = session!.user.id;
  const { data, isLoading } = useQuery({ queryKey: ["completions", uid], queryFn: async () => (await supabase.from("course_completions").select("*, studio_courses(title)").eq("user_id", uid).order("completed_at", { ascending: false })).data ?? [] });
  return <section className="rounded-lg border bg-card p-5"><h2 className="mb-3 text-2xl font-bold uppercase">Completed trainings</h2>
    {isLoading ? <Skeleton className="h-16" /> : !data?.length ? <p className="text-sm text-muted-foreground">No completed trainings yet.</p>
      : <ul className="space-y-2">{(data ?? []).map((c) => <li key={c.id} className="flex justify-between rounded border p-2 text-sm"><span>{(c.studio_courses as { title: string } | null)?.title ?? "Course"}</span><span className="text-success">{c.score_percent}% · {c.completed_at.slice(0, 10)}</span></li>)}</ul>}</section>;
}

function Passports() {
  const { session } = useAuth(); const uid = session!.user.id;
  const { data, isLoading } = useQuery({ queryKey: ["passports", uid], queryFn: async () => (await supabase.from("osh_passports").select("*").eq("operator_id", uid).order("valid_until", { ascending: false })).data ?? [] });
  return <section className="rounded-lg border bg-card p-5"><h2 className="mb-3 text-2xl font-bold uppercase">My QR OHS passports</h2>
    {isLoading ? <Skeleton className="h-32" /> : !data?.length ? <p className="text-sm text-muted-foreground">No passports issued yet.</p>
      : <div className="grid gap-3 sm:grid-cols-2">{(data ?? []).map((p) => { const ok = p.is_active && p.valid_until >= today(); return (
        <div key={p.id} className={`rounded-md border-2 p-3 text-center ${ok ? "border-success" : "border-destructive"}`}><div className="mx-auto w-fit rounded bg-foreground p-2"><QRCodeSVG value={p.qr_code_hash} size={140} /></div><p className={`mt-2 text-sm font-bold ${ok ? "text-success" : "text-destructive"}`}>{ok ? "ACTIVE" : "INACTIVE / EXPIRED"}</p><p className="text-xs text-muted-foreground">Valid until {p.valid_until}</p></div>); })}</div>}</section>;
}
