import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import SourceSelect from "@/components/ui/source-select";
import { useCreateIncome } from "@/lib/hooks";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

interface Props { open: boolean; onClose: () => void; }

export default function AddIncomeModal({ open, onClose }: Props) {
  const createIncome = useCreateIncome();
  const { toast } = useToast();

  const [form, setForm] = useState({
    sourceId: "",
    amount: "",
    date: new Date().toISOString().split("T")[0],
    description: "",
    notes: "",
    isRecurring: false,
  });

  const set = (k: string, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.sourceId || !form.amount || !form.date || !form.description) {
      toast({ title: "Missing fields", description: "Please fill all required fields.", variant: "destructive" });
      return;
    }
    try {
      await createIncome.mutateAsync({
        sourceId: Number(form.sourceId),
        amount: Number(form.amount),
        date: form.date,
        description: form.description,
        notes: form.notes || null,
        isRecurring: form.isRecurring,
      });
      toast({ title: "Income added!", description: `${form.description} has been recorded.` });
      setForm({ sourceId: "", amount: "", date: new Date().toISOString().split("T")[0], description: "", notes: "", isRecurring: false });
      onClose();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Income Entry</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Source <span className="text-rose-500">*</span></Label>
              <SourceSelect value={form.sourceId} onValueChange={v => set("sourceId", v)} placeholder="Select source" />
            </div>
            <div className="space-y-1.5">
              <Label>Amount ($) <span className="text-rose-500">*</span></Label>
              <Input type="number" min="0" step="0.01" placeholder="0.00" value={form.amount} onChange={e => set("amount", e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Description <span className="text-rose-500">*</span></Label>
            <Input placeholder="e.g. Monthly Salary" value={form.description} onChange={e => set("description", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Date <span className="text-rose-500">*</span></Label>
            <Input type="date" value={form.date} onChange={e => set("date", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Notes (optional)</Label>
            <Textarea placeholder="Any additional notes..." value={form.notes} onChange={e => set("notes", e.target.value)} rows={2} />
          </div>
          <div className="flex items-center gap-3 p-3 bg-muted/40 rounded-lg">
            <Switch checked={form.isRecurring} onCheckedChange={v => set("isRecurring", v)} id="recurring" />
            <div>
              <Label htmlFor="recurring" className="cursor-pointer">Mark as recurring</Label>
              <p className="text-xs text-muted-foreground">This income repeats monthly</p>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={createIncome.isPending}>
              {createIncome.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Add Income
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
