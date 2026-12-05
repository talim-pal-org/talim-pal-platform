import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const ROLES = [["operator", "Operator"], ["institute", "Training Institute"], ["rental_provider", "Rental Provider"], ["contractor", "Contractor"]];

export function AuthDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [name, setName] = useState(""); const [role, setRole] = useState("operator");
  const signIn = async () => {
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Signed in"); onOpenChange(false);
  };
  const signUp = async () => {
    if (!name.trim()) { toast.error("Enter your full name"); return; }
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name.trim(), role }, emailRedirectTo: window.location.origin } });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success(data.session ? "Account created" : "Check your email to confirm your account"); onOpenChange(false);
  };
  const creds = (
    <>
      <div className="space-y-1"><Label htmlFor="auth-email">Email</Label><Input id="auth-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
      <div className="space-y-1"><Label htmlFor="auth-password">Password</Label><Input id="auth-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
    </>
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Welcome to TalimPal</DialogTitle></DialogHeader>
        <Tabs defaultValue="in">
          <TabsList className="w-full"><TabsTrigger value="in" className="flex-1">Sign in</TabsTrigger><TabsTrigger value="up" className="flex-1">Sign up</TabsTrigger></TabsList>
          <TabsContent value="in" className="space-y-3 pt-3">{creds}<Button className="w-full" disabled={busy} onClick={signIn}>Sign in</Button></TabsContent>
          <TabsContent value="up" className="space-y-3 pt-3">
            <div className="space-y-1"><Label htmlFor="auth-name">Full name</Label><Input id="auth-name" value={name} onChange={(e) => setName(e.target.value)} /></div>
            {creds}
            <div className="space-y-1"><Label htmlFor="auth-role">I am a</Label>
              <select id="auth-role" value={role} onChange={(e) => setRole(e.target.value)} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </div>
            <Button className="w-full" disabled={busy} onClick={signUp}>Create free account</Button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
