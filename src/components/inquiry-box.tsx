import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SignInCard } from "./gates";

export function InquiryBox({ providerId, target }: { providerId: string; target: { equipment_id: string } | { course_id: string } }) {
  const { session } = useAuth();
  const [message, setMessage] = useState(""); const [phone, setPhone] = useState(""); const [busy, setBusy] = useState(false);
  if (!session) return <SignInCard text="Sign in for free to message provider" />;
  const send = async () => {
    if (message.trim().length < 5) { toast.error("Write a short message to the provider"); return; }
    setBusy(true);
    const { error } = await supabase.from("inquiries").insert({
      sender_id: session.user.id, provider_id: providerId, target_type: "equipment_id" in target ? "equipment" : "course",
      ...target, message: message.trim().slice(0, 2000), contact_phone: phone.trim() || null,
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Inquiry sent to provider"); setMessage("");
  };
  return (
    <div className="space-y-2">
      <Textarea aria-label="Message to provider" placeholder="Dates, site location, duration…" value={message} onChange={(e) => setMessage(e.target.value)} />
      <Input aria-label="Contact phone" placeholder="Contact phone (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <Button className="w-full" disabled={busy} onClick={send}>Send inquiry</Button>
    </div>
  );
}
