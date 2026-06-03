import { useState } from "react";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuthStore } from "@/stores/auth-store";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { REPORT_REASONS } from "@/lib/samestate-constants";
import type { ReportReason } from "@/integrations/supabase/db-types";

export function ReportMenu({
  targetStoryId, targetUserId, targetMessageId,
}: {
  targetStoryId?: string;
  targetUserId?: string;
  targetMessageId?: string;
}) {
  const user = useAuthStore((s) => s.user);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!user || !reason) return;
    setBusy(true);
    const { error } = await supabase.from("reports").insert({
      reporter_id: user.id,
      target_user_id: targetUserId ?? null,
      target_story_id: targetStoryId ?? null,
      target_message_id: targetMessageId ?? null,
      reason,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Reported. Our team will review.");
    setOpen(false);
    setReason(null);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="text-muted-foreground/60 hover:text-foreground p-1" aria-label="Report">
          <Flag className="h-3.5 w-3.5" />
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Report</DialogTitle></DialogHeader>
        <div className="space-y-2">
          {REPORT_REASONS.map((r) => (
            <button key={r.value} onClick={() => setReason(r.value)}
              className={`w-full text-left rounded-lg border p-3 text-sm ${
                reason === r.value ? "border-primary bg-accent" : "border-border"
              }`}>
              {r.label}
            </button>
          ))}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
          <Button disabled={!reason || busy} onClick={submit}>{busy ? "Sending…" : "Submit"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
