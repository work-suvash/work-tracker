import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useRecurring, useUpdateRecurring, useDeleteRecurring, type RecurringIncome } from "@/lib/hooks";
import { useCurrency } from "@/lib/currency";
import { Plus, Edit, Trash2, Repeat, Calendar, DollarSign } from "lucide-react";
import AddRecurringModal from "@/components/modals/add-recurring-modal";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";

export default function Recurring() {
  const { formatCurrency } = useCurrency();
  const { data: recurring, isLoading } = useRecurring();
  const updateRecurring = useUpdateRecurring();
  const deleteRecurring = useDeleteRecurring();
  const { toast } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [editItem, setEditItem] = useState<RecurringIncome | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const activeItems = recurring?.filter(r => r.isActive) ?? [];
  const inactiveItems = recurring?.filter(r => !r.isActive) ?? [];
  const monthlyTotal = activeItems.reduce((s, r) => s + Number(r.amount), 0);

  const handleToggle = async (item: RecurringIncome) => {
    try {
      await updateRecurring.mutateAsync({ id: item.id, isActive: !item.isActive });
      toast({ title: !item.isActive ? "Activated" : "Paused" });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteRecurring.mutateAsync(deleteId);
      toast({ title: "Deleted" });
      setDeleteId(null);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const ordinal = (n: number) => {
    const s = ["th","st","nd","rd"], v = n % 100;
    return n + (s[(v-20)%10] || s[v] || s[0]);
  };

  function RecurringCard({ item }: { item: RecurringIncome }) {
    return (
      <Card className={`bg-white dark:bg-card border-border/60 shadow-sm hover:shadow-md transition-shadow ${!item.isActive ? "opacity-60" : ""}`}>
        <CardContent className="p-3 sm:p-4">
          <div className="flex items-start gap-3">
            <div
              style={{ backgroundColor: item.isActive ? `${item.sourceColor || "#6366f1"}20` : undefined }}
              className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${!item.isActive ? "bg-muted/50" : ""}`}>
              <Repeat
                style={{ color: item.isActive ? (item.sourceColor || "#6366f1") : undefined }}
                className={`h-4 w-4 sm:h-5 sm:w-5 ${!item.isActive ? "text-muted-foreground" : ""}`} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-semibold truncate">{item.description}</p>
                    {item.isActive && <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-200 text-[10px] h-4 px-1.5">Active</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{item.sourceName} · {ordinal(item.dayOfMonth)} of each month</p>
                  {item.isActive && item.nextDate && (
                    <p className="text-xs text-primary mt-0.5">Next: {formatDistanceToNow(new Date(item.nextDate), { addSuffix: true })}</p>
                  )}
                </div>
                <div className="flex-shrink-0 text-right">
                  <p className="text-base sm:text-lg font-bold">{formatCurrency(Number(item.amount))}</p>
                  <p className="text-[10px] text-muted-foreground">/ month</p>
                </div>
              </div>
              {/* Controls row */}
              <div className="flex items-center justify-between mt-2.5 pt-2.5 border-t border-border/40">
                <Switch checked={item.isActive} onCheckedChange={() => handleToggle(item)} />
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground" onClick={() => setEditItem(item)}><Edit className="h-3.5 w-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-rose-500" onClick={() => setDeleteId(item.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Recurring Income</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Manage your automatic monthly income</p>
        </div>
        <Button size="sm" onClick={() => setAddOpen(true)} className="h-8 sm:h-9 text-xs sm:text-sm flex-shrink-0">
          <Plus className="h-3.5 w-3.5 mr-1" /> Add
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {[
          { icon: Repeat, color: "bg-indigo-50 dark:bg-indigo-950/20", iconColor: "text-indigo-500", value: recurring?.length ?? 0, label: "Total Rules" },
          { icon: DollarSign, color: "bg-emerald-50 dark:bg-emerald-950/20", iconColor: "text-emerald-500", value: formatCurrency(monthlyTotal), label: "Monthly Total" },
          { icon: Calendar, color: "bg-amber-50 dark:bg-amber-950/20", iconColor: "text-amber-500", value: formatCurrency(monthlyTotal * 12), label: "Projected Annual" },
        ].map(({ icon: Icon, color, iconColor, value, label }) => (
          <Card key={label} className="bg-white dark:bg-card border-border/60 shadow-sm">
            <CardContent className="p-3 sm:p-5 flex items-center gap-2 sm:gap-3">
              <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl ${color} flex items-center justify-center flex-shrink-0`}>
                <Icon className={`h-4 w-4 sm:h-5 sm:w-5 ${iconColor}`} />
              </div>
              <div className="min-w-0">
                <p className="text-base sm:text-2xl font-bold truncate">{value}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground leading-tight">{label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}</div>
      ) : recurring && recurring.length > 0 ? (
        <div className="space-y-4 sm:space-y-5">
          {activeItems.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 sm:mb-3">Active ({activeItems.length})</h2>
              <div className="space-y-2 sm:space-y-3">
                {activeItems.map(item => <RecurringCard key={item.id} item={item} />)}
              </div>
            </div>
          )}
          {inactiveItems.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 sm:mb-3">Paused ({inactiveItems.length})</h2>
              <div className="space-y-2 sm:space-y-3">
                {inactiveItems.map(item => <RecurringCard key={item.id} item={item} />)}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="py-12 sm:py-20 text-center border-2 border-dashed border-border rounded-xl bg-white dark:bg-card">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
            <Repeat className="h-7 w-7 sm:h-8 sm:w-8 text-muted-foreground" />
          </div>
          <h3 className="text-base sm:text-lg font-semibold mb-1">No recurring income set up</h3>
          <p className="text-muted-foreground text-xs sm:text-sm mb-4 sm:mb-5">Add rules to automate monthly income tracking.</p>
          <Button size="sm" onClick={() => setAddOpen(true)}><Plus className="h-4 w-4 mr-1.5" />Add First Recurring</Button>
        </div>
      )}

      <AddRecurringModal open={addOpen || !!editItem} onClose={() => { setAddOpen(false); setEditItem(null); }} recurring={editItem} />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent className="max-w-[90vw] sm:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Recurring Income</AlertDialogTitle>
            <AlertDialogDescription>This will stop auto-tracking this income stream.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-rose-500 hover:bg-rose-600">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
