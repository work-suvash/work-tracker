import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import SourceSelect from "@/components/ui/source-select";
import { useUpdateIncome, type Income } from "@/lib/hooks";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

interface Props { open: boolean; onClose: () => void; income: Income | null; }

export default function EditIncomeModal({ open, onClose, income }: Props) {
  const updateIncome = useUpdateIncome();
  const { toast } = useToast();

  const [form, setForm] = useState({ sourceId: "", amount: "", date: "", description: "", notes: "" });
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    if (income) {
      setForm({
        sourceId: String(income.sourceId),
        amount: String(income.amount),
        date: income.date,
        description: income.description,
        notes: income.notes || "",
      });
    }
  }, [income]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!income) return;
    try {
      await updateIncome.mutateAsync({ id: income.id, sourceId: Number(form.sourceId), amount: Number(form.amount), date: form.date, description: form.description, notes: form.notes || null });
      toast({ title: "Income updated!" });
      onClose();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Edit Income Entry</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Source</Label>
              <SourceSelect value={form.sourceId} onValueChange={v => set("sourceId", v)} placeholder="Select source" />
            </div>
            <div className="space-y-1.5">
              <Label>Amount ($)</Label>
              <Input type="number" min="0" step="0.01" value={form.amount} onChange={e => set("amount", e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Input value={form.description} onChange={e => set("description", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Date</Label>
            <Input type="date" value={form.date} onChange={e => set("date", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea value={form.notes} onChange={e => set("notes", e.target.value)} rows={2} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={updateIncome.isPending}>
              {updateIncome.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
