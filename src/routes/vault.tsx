import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { addDays, expiryState, isAdmin, isEnterprise, isPro } from "@/lib/access";
import { label } from "@/lib/nepal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { RequirementScreen } from "@/components/gates";

export const Route = createFileRoute("/vault")({
  head: () => ({ meta: [{ title: "Verification Vault — TalimPal" }, { name: "description", content: "Submit and manage licences, certificates and equipment compliance documents." }] }),
  component: Vault,
});
const DOCS = ["dotm_license", "ctevt_certificate", "bluebook", "osh_pass", "trainer_cert", "fitness_tax_clearance"];
const sel = "h-9 w-full rounded-md border border-input bg-background px-2 text-sm";
const statusPill = (s: string) => ({ verified: "bg-success/15 text-success", pending: "bg-primary/15 text-primary", rejected: "bg-destructive/15 text-destructive", expired: "bg-destructive/15 text-destructive" }[s] ?? "bg-muted");

function Vault() {
  const { session, profile, ready, profileLoading } = useAuth();
  if (!ready || profileLoading) return <Skeleton className="h-64" />;
  if (!session) return <RequirementScreen title="Verification Vault" need="signin" />;
  return (
    <div className="space-y-8">
      <div><h1 className="text-4xl font-bold uppercase">Verification Vault</h1><p className="text-muted-foreground">Credentials are reviewed by TalimPal before approval.</p></div>
      {isAdmin(profile) && <AdminQueue />}
      {isPro(profile) ? <SubmitForm enterprise={false} /> : <RequirementScreen title="Submit credentials" need="pro" />}
      {isEnterprise(profile) && <><EnterpriseVault /><IssuePassport /></>}
      <MyRecords />
    </div>
  );
}

function SubmitForm({ enterprise }: { enterprise: boolean }) {
  const { session } = useAuth(); const qc = useQueryClient(); const uid = session!.user.id;
  const blank = { subject_type: "person", subject_name: "", subject_dob: "", registration_number: "", document_type: "dotm_license", document_number: "", document_url: "", expires_at: "" };
  const [f, setF] = useState(blank); const set = (k: keyof typeof blank, v: string) => setF((p) => ({ ...p, [k]: v }));
  const submit = async () => {
    if (!f.subject_name.trim() || !f.document_number.trim() || !/^https?:\/\//.test(f.document_url)) { toast.error("Add name, document number and a document link"); return; }
    const { error } = await supabase.from("verifications").insert({
      user_id: uid, enterprise_id: enterprise ? uid : null, subject_type: f.subject_type, subject_name: f.subject_name.trim(), subject_dob: f.subject_dob || null,
      registration_number: f.registration_number.trim() || null, document_type: f.document_type, document_number: f.document_number.trim(), document_url: f.document_url.trim(),
      expires_at: f.expires_at || null, verification_status: "pending",
    });
    if (error) { toast.error(error.message); return; }
    toast.success("Submitted for review"); setF(blank); qc.invalidateQueries({ queryKey: ["verifications"] }); qc.invalidateQueries({ queryKey: ["ohs"] });
  };
  return (
    <section className="rounded-lg border bg-card p-5">
      <h2 className="mb-3 text-2xl font-bold uppercase">{enterprise ? "Add employee / equipment record" : "Submit a credential"}</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div><Label htmlFor={`v-st-${enterprise}`}>Subject</Label><select id={`v-st-${enterprise}`} className={sel} value={f.subject_type} onChange={(e) => set("subject_type", e.target.value)}><option value="person">Person</option><option value="equipment">Equipment</option></select></div>
        <div><Label htmlFor={`v-n-${enterprise}`}>{f.subject_type === "person" ? "Full name" : "Equipment name"}</Label><Input id={`v-n-${enterprise}`} value={f.subject_name} onChange={(e) => set("subject_name", e.target.value)} /></div>
        {f.subject_type === "person" ? <div><Label htmlFor={`v-dob-${enterprise}`}>Date of birth</Label><Input id={`v-dob-${enterprise}`} type="date" value={f.subject_dob} onChange={(e) => set("subject_dob", e.target.value)} /></div>
          : <div><Label htmlFor={`v-reg-${enterprise}`}>Registration number</Label><Input id={`v-reg-${enterprise}`} value={f.registration_number} onChange={(e) => set("registration_number", e.target.value)} /></div>}
        <div><Label htmlFor={`v-dt-${enterprise}`}>Document type</Label><select id={`v-dt-${enterprise}`} className={sel} value={f.document_type} onChange={(e) => set("document_type", e.target.value)}>{DOCS.map((d) => <option key={d} value={d}>{label(d)}</option>)}</select></div>
        <div><Label htmlFor={`v-dn-${enterprise}`}>Document number</Label><Input id={`v-dn-${enterprise}`} value={f.document_number} onChange={(e) => set("document_number", e.target.value)} /></div>
        <div className="lg:col-span-2"><Label htmlFor={`v-url-${enterprise}`}>Document link</Label><Input id={`v-url-${enterprise}`} placeholder="https://…" value={f.document_url} onChange={(e) => set("document_url", e.target.value)} /></div>
        <div><Label htmlFor={`v-exp-${enterprise}`}>Expires on</Label><Input id={`v-exp-${enterprise}`} type="date" value={f.expires_at} onChange={(e) => set("expires_at", e.target.value)} /></div>
      </div>
      <Button className="mt-4" onClick={submit}>Submit for review</Button>
    </section>
  );
}

function useRecords(filter: "mine" | "enterprise") {
  const { session } = useAuth(); const uid = session!.user.id;
  return useQuery({ queryKey: ["verifications", filter, uid], queryFn: async () => {
    const q = supabase.from("verifications").select("*").order("created_at", { ascending: false });
    const { data, error } = await (filter === "mine" ? q.eq("user_id", uid).is("enterprise_id", null) : q.eq("enterprise_id", uid));
    if (error) { toast.error(error.message); throw error; } return data; } });
}

function ExpiryPill({ date }: { date: string | null }) {
  const s = expiryState(date);
  const [t, c] = { expired: ["Expired", "bg-destructive/15 text-destructive"], missing: ["Missing expiry", "bg-destructive/15 text-destructive"], soon: ["Expiring soon", "bg-primary/15 text-primary"], ok: ["Valid", "bg-success/15 text-success"] }[s];
  return <span className={`rounded px-2 py-0.5 text-xs font-semibold ${c}`}>{t}</span>;
}

function MyRecords() {
  const { data, isLoading } = useRecords("mine");
  return (
    <section><h2 className="mb-3 text-2xl font-bold uppercase">My submissions</h2>
      {isLoading ? <Skeleton className="h-24" /> : !data?.length ? <p className="rounded-lg border border-dashed p-6 text-center text-muted-foreground">No submissions yet.</p>
        : <div className="grid gap-2">{data.map((v) => <div key={v.id} className="flex flex-wrap items-center gap-3 rounded-md border bg-card p-3 text-sm"><b>{label(v.document_type)}</b><span>{v.document_number}</span><span className="text-muted-foreground">{v.subject_name}</span><span className={`ml-auto rounded px-2 py-0.5 text-xs font-semibold uppercase ${statusPill(v.verification_status)}`}>{v.verification_status}</span>{v.reviewer_notes && <p className="w-full text-xs text-muted-foreground">Note: {v.reviewer_notes}</p>}</div>)}</div>}
    </section>
  );
}

function EnterpriseVault() {
  const { data, isLoading } = useRecords("enterprise");
  const [q, setQ] = useState(""); const [dob, setDob] = useState("");
  const list = (data ?? []).filter((v) => (!q || v.subject_name.toLowerCase().includes(q.toLowerCase()) || (v.registration_number ?? "").toLowerCase().includes(q.toLowerCase())) && (!dob || v.subject_dob === dob));
  return (
    <section className="space-y-3">
      <h2 className="text-2xl font-bold uppercase text-secondary">Enterprise Compliance Vault</h2>
      <SubmitForm enterprise />
      <div className="flex flex-wrap gap-2"><Input aria-label="Search records" className="max-w-sm" placeholder="Search name or registration number" value={q} onChange={(e) => setQ(e.target.value)} /><Input aria-label="Filter by date of birth" type="date" className="w-44" value={dob} onChange={(e) => setDob(e.target.value)} /></div>
      {isLoading ? <Skeleton className="h-24" /> : !list.length ? <p className="rounded-lg border border-dashed p-6 text-center text-muted-foreground">No compliance records found.</p>
        : <div className="overflow-x-auto rounded-lg border"><table className="w-full text-sm"><thead className="bg-muted text-left"><tr>{["Name", "DOB / Reg.", "Document", "Status", "Expiry"].map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead>
          <tbody>{list.map((v) => <tr key={v.id} className="border-t"><td className="p-2 font-semibold">{v.subject_name}</td><td className="p-2">{v.subject_dob ?? v.registration_number ?? "—"}</td><td className="p-2">{label(v.document_type)} · {v.document_number}</td><td className="p-2"><span className={`rounded px-2 py-0.5 text-xs uppercase ${statusPill(v.verification_status)}`}>{v.verification_status}</span></td><td className="p-2"><ExpiryPill date={v.expires_at} /> <span className="text-xs text-muted-foreground">{v.expires_at}</span></td></tr>)}</tbody></table></div>}
    </section>
  );
}

function IssuePassport() {
  const { session } = useAuth(); const uid = session!.user.id;
  const [op, setOp] = useState(""); const [course, setCourse] = useState(""); const [issued, setIssued] = useState<string | null>(null);
  const { data: courses } = useQuery({ queryKey: ["my-courses", uid], queryFn: async () => (await supabase.from("studio_courses").select("id,title,validity_days").eq("author_id", uid)).data ?? [] });
  const issue = async () => {
    const c = courses?.find((x) => x.id === course);
    if (!/^[0-9a-f-]{36}$/i.test(op.trim()) || !c) { toast.error("Enter the operator's TalimPal ID and choose a course"); return; }
    const { data: done } = await supabase.from("course_completions").select("id").eq("user_id", op.trim()).eq("course_id", c.id).eq("passed", true).limit(1);
    if (!done?.length) { toast.error("This operator has not passed that course yet"); return; }
    const hash = "TP-" + crypto.randomUUID().replace(/-/g, "").toUpperCase();
    const { error } = await supabase.from("osh_passports").insert({ operator_id: op.trim(), enterprise_id: uid, course_id: c.id, qr_code_hash: hash, is_active: true, valid_until: addDays(c.validity_days) });
    if (error) { toast.error(error.message); return; }
    setIssued(hash); toast.success("QR passport issued");
  };
  return (
    <section className="rounded-lg border bg-card p-5">
      <h2 className="mb-1 text-2xl font-bold uppercase">Issue QR OHS Passport</h2>
      <p className="mb-3 text-sm text-muted-foreground">Issued only after the operator passes your onboarding course. Valid for the course's validity window.</p>
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <Input aria-label="Operator ID" placeholder="Operator TalimPal ID (from their profile)" value={op} onChange={(e) => setOp(e.target.value)} />
        <select aria-label="Onboarding course" className={sel} value={course} onChange={(e) => setCourse(e.target.value)}><option value="">Choose course</option>{(courses ?? []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
        <Button onClick={issue}>Issue passport</Button>
      </div>
      {issued && <p className="mt-3 text-sm">Passport code: <code className="text-primary">{issued}</code></p>}
    </section>
  );
}

function AdminQueue() {
  const qc = useQueryClient(); const [notes, setNotes] = useState<Record<string, string>>({});
  const { data, isLoading } = useQuery({ queryKey: ["verifications", "pending"], queryFn: async () => {
    const { data, error } = await supabase.from("verifications").select("*").eq("verification_status", "pending").order("created_at");
    if (error) { toast.error(error.message); throw error; } return data; } });
  const review = async (id: string, status: "verified" | "rejected") => {
    const { error } = await supabase.from("verifications").update({ verification_status: status, reviewer_notes: notes[id]?.trim() || null }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success(`Marked ${status}`); qc.invalidateQueries({ queryKey: ["verifications"] });
  };
  return (
    <section className="rounded-lg border border-primary/50 bg-card p-5">
      <h2 className="mb-3 text-2xl font-bold uppercase text-primary">Admin Review Queue</h2>
      {isLoading ? <Skeleton className="h-24" /> : !data?.length ? <p className="text-muted-foreground">No pending verifications.</p>
        : <div className="grid gap-3">{data.map((v) => <div key={v.id} className="rounded-md border p-3 text-sm">
          <div className="flex flex-wrap gap-3"><b>{v.subject_name}</b><span>{label(v.document_type)} · {v.document_number}</span><a className="text-secondary underline" href={v.document_url} target="_blank" rel="noreferrer">View document</a><span className="text-muted-foreground">Expires {v.expires_at ?? "—"}</span></div>
          <Textarea aria-label="Reviewer notes" className="mt-2" placeholder="Reviewer notes" value={notes[v.id] ?? ""} onChange={(e) => setNotes((n) => ({ ...n, [v.id]: e.target.value }))} />
          <div className="mt-2 flex gap-2"><Button size="sm" className="bg-success text-success-foreground hover:bg-success/90" onClick={() => review(v.id, "verified")}>Verify</Button><Button size="sm" variant="destructive" onClick={() => review(v.id, "rejected")}>Reject</Button></div>
        </div>)}</div>}
    </section>
  );
}
