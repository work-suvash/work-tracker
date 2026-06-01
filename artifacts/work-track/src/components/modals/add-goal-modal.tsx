import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreateGoal, useUpdateGoal, type Goal } from "@/lib/hooks";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

interface Props { open: boolean; onClose: () => void; goal?: Goal | null; }

export default function AddGoalModal({ open, onClose, goal }: Props) {
  const createGoal = useCreateGoal();
  const updateGoal = useUpdateGoal();
  const { toast } = useToast();
  const isEdit = !!goal;

  const [form, setForm] = useState({ title: "", targetAmount: "", period: "yearly", deadline: "" });
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    if (goal) setForm({ title: goal.title, targetAmount: String(goal.targetAmount), period: goal.period, deadline: goal.deadline || "" });
    else setForm({ title: "", targetAmount: "", period: "yearly", deadline: "" });
  }, [goal]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { title: form.title, targetAmount: Number(form.targetAmount), period: form.period as "monthly" | "yearly", deadline: form.deadline || null };
      if (isEdit && goal) await updateGoal.mutateAsync({ id: goal.id, ...payload });
      else await createGoal.mutateAsync(payload);
      toast({ title: isEdit ? "Goal updated!" : "Goal created!" });
      onClose();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const isPending = createGoal.isPending || updateGoal.isPending;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>{isEdit ? "Edit Goal" : "Create Income Goal"}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Goal Title <span className="text-rose-500">*</span></Label>
            <Input placeholder="e.g. Annual Income Goal 2024" value={form.title} onChange={e => set("title", e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Target Amount ($) <span className="text-rose-500">*</span></Label>
              <Input type="number" min="0" step="0.01" placeholder="100000" value={form.targetAmount} onChange={e => set("targetAmount", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Period</Label>
              <Select value={form.period} onValueChange={v => set("period", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Deadline (optional)</Label>
            <Input type="date" value={form.deadline} onChange={e => set("deadline", e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {isEdit ? "Save Changes" : "Create Goal"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
