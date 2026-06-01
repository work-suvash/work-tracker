import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreateRecurring, useUpdateRecurring, useSources, type RecurringIncome } from "@/lib/hooks";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

interface Props { open: boolean; onClose: () => void; recurring?: RecurringIncome | null; }

export default function AddRecurringModal({ open, onClose, recurring }: Props) {
  const { data: sources } = useSources();
  const createRecurring = useCreateRecurring();
  const updateRecurring = useUpdateRecurring();
  const { toast } = useToast();
  const isEdit = !!recurring;

  const [form, setForm] = useState({ sourceId: "", amount: "", dayOfMonth: "1", description: "", isActive: true });
  const set = (k: string, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    if (recurring) setForm({ sourceId: String(recurring.sourceId), amount: String(recurring.amount), dayOfMonth: String(recurring.dayOfMonth), description: recurring.description, isActive: recurring.isActive });
    else setForm({ sourceId: "", amount: "", dayOfMonth: "1", description: "", isActive: true });
  }, [recurring]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { sourceId: Number(form.sourceId), amount: Number(form.amount), dayOfMonth: Number(form.dayOfMonth), description: form.description, isActive: form.isActive };
      if (isEdit && recurring) await updateRecurring.mutateAsync({ id: recurring.id, ...payload });
      else await createRecurring.mutateAsync(payload);
      toast({ title: isEdit ? "Recurring income updated!" : "Recurring income created!" });
      onClose();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const isPending = createRecurring.isPending || updateRecurring.isPending;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>{isEdit ? "Edit Recurring Income" : "Add Recurring Income"}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Source <span className="text-rose-500">*</span></Label>
            <Select value={form.sourceId} onValueChange={v => set("sourceId", v)}>
              <SelectTrigger><SelectValue placeholder="Select source" /></SelectTrigger>
              <SelectContent>
                {sources?.map(s => (
                  <SelectItem key={s.id} value={String(s.id)}>
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                      {s.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Monthly Amount ($) <span className="text-rose-500">*</span></Label>
              <Input type="number" min="0" step="0.01" placeholder="0.00" value={form.amount} onChange={e => set("amount", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Day of Month</Label>
              <Input type="number" min="1" max="28" value={form.dayOfMonth} onChange={e => set("dayOfMonth", e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Description <span className="text-rose-500">*</span></Label>
            <Input placeholder="e.g. Monthly Salary" value={form.description} onChange={e => set("description", e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {isEdit ? "Save Changes" : "Add Recurring"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
