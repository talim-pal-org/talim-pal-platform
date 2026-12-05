import { useState, type ReactNode } from "react";
import { Lock, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AuthDialog } from "./auth-dialog";

export function SignInCard({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-md border border-dashed border-primary/50 bg-primary/5 p-4 text-center">
      <Lock className="mx-auto mb-2 size-5 text-primary" />
      <p className="text-sm text-muted-foreground">{text}</p>
      <Button size="sm" className="mt-3" onClick={() => setOpen(true)}>Sign in for free</Button>
      <AuthDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}

export function RequirementScreen({ title, need, children }: { title: string; need: "signin" | "pro" | "enterprise"; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mx-auto max-w-xl rounded-lg border bg-card p-8 text-center">
      {need === "signin" ? <Lock className="mx-auto size-8 text-primary" /> : <Crown className="mx-auto size-8 text-primary" />}
      <h1 className="mt-3 text-3xl font-bold uppercase">{title}</h1>
      <p className="mt-2 text-muted-foreground">
        {need === "signin" ? "Sign in to your free TalimPal account to continue." : need === "pro" ? "This tool needs a Pro or Enterprise subscription." : "This tool needs an Enterprise subscription."}
      </p>
      {children}
      {need === "signin" ? <Button className="mt-5" onClick={() => setOpen(true)}>Sign in / Sign up</Button> : <UpgradeInfo />}
      <AuthDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}

function UpgradeInfo() {
  return (
    <div className="mt-5 grid gap-3 text-left sm:grid-cols-2">
      <div className="rounded-md border p-4"><p className="font-display text-xl font-bold text-primary">PRO</p><p className="text-sm text-muted-foreground">List equipment, submit credentials to the Verification Vault, author courses and issue voucher codes.</p></div>
      <div className="rounded-md border p-4"><p className="font-display text-xl font-bold text-secondary">ENTERPRISE</p><p className="text-sm text-muted-foreground">Everything in Pro, multi-seat teams, compliance vault, QR passports and the Site Gate Inspector.</p></div>
    </div>
  );
}

export function UpgradeModal({ open, onOpenChange, feature }: { open: boolean; onOpenChange: (o: boolean) => void; feature: string }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Upgrade to unlock {feature}</DialogTitle><DialogDescription>Contact Harihara Technical Solutions to change your subscription.</DialogDescription></DialogHeader>
        <UpgradeInfo />
      </DialogContent>
    </Dialog>
  );
}
