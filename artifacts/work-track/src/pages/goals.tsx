import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useGoals, useDeleteGoal, type Goal } from "@/lib/hooks";
import { useCurrency } from "@/lib/currency";
import { Target, Plus, Edit, Trash2, Trophy, Calendar } from "lucide-react";
import AddGoalModal from "@/components/modals/add-goal-modal";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

export default function Goals() {
  const { formatCurrency } = useCurrency();
  const { data: goals, isLoading } = useGoals();
  const deleteGoal = useDeleteGoal();
  const { toast } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [editGoal, setEditGoal] = useState<Goal | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteGoal.mutateAsync(deleteId);
      toast({ title: "Goal deleted" });
      setDeleteId(null);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const getStatusBadge = (pct: number) => {
    if (pct >= 100) return <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-200 text-xs">Completed 🎉</Badge>;
    if (pct >= 75) return <Badge className="bg-blue-500/10 text-blue-600 border-blue-200 text-xs">On Track</Badge>;
    if (pct >= 50) return <Badge className="bg-amber-500/10 text-amber-600 border-amber-200 text-xs">Halfway</Badge>;
    return <Badge className="bg-indigo-500/10 text-indigo-600 border-indigo-200 text-xs">In Progress</Badge>;
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Income Goals</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Set targets and track your progress</p>
        </div>
        <Button size="sm" onClick={() => setAddOpen(true)} className="h-8 sm:h-9 text-xs sm:text-sm flex-shrink-0">
          <Plus className="h-3.5 w-3.5 mr-1" /> Create Goal
        </Button>
      </div>

      {/* Stats */}
      {goals && goals.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {[
            { icon: Target, color: "bg-indigo-50 dark:bg-indigo-950/20", iconColor: "text-indigo-500", value: goals.length, label: "Total Goals" },
            { icon: Trophy, color: "bg-emerald-50 dark:bg-emerald-950/20", iconColor: "text-emerald-500", value: goals.filter(g => g.progressPercent >= 100).length, label: "Completed" },
            { icon: Calendar, color: "bg-amber-50 dark:bg-amber-950/20", iconColor: "text-amber-500", value: `${Math.round(goals.reduce((s, g) => s + g.progressPercent, 0) / goals.length)}%`, label: "Avg Progress" },
          ].map(({ icon: Icon, color, iconColor, value, label }) => (
            <Card key={label} className="bg-white dark:bg-card border-border/60 shadow-sm">
              <CardContent className="p-3 sm:p-4 flex items-center gap-2 sm:gap-3">
                <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl ${color} flex items-center justify-center flex-shrink-0`}>
                  <Icon className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${iconColor}`} />
                </div>
                <div className="min-w-0">
                  <p className="text-lg sm:text-xl font-bold">{value}</p>
                  <p className="text-[10px] sm:text-xs text-muted-foreground leading-tight">{label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Goals grid */}
      <div className="grid gap-3 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading ? Array(3).fill(0).map((_, i) => (
          <Card key={i} className="bg-white dark:bg-card border-border/60">
            <CardHeader><Skeleton className="h-5 w-3/4" /></CardHeader>
            <CardContent className="space-y-3"><Skeleton className="h-8 w-1/2" /><Skeleton className="h-2 w-full" /></CardContent>
          </Card>
        )) : goals && goals.length > 0 ? goals.map(goal => (
          <Card key={goal.id} className="bg-white dark:bg-card border-border/60 shadow-sm flex flex-col">
            <CardHeader className="pb-2 sm:pb-3 px-4 sm:px-6 pt-4 sm:pt-6">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-sm font-semibold truncate">{goal.title}</CardTitle>
                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    {getStatusBadge(goal.progressPercent)}
                    <Badge variant="outline" className="text-xs capitalize">{goal.period}</Badge>
                  </div>
                </div>
                <div className="flex gap-0.5 flex-shrink-0">
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground" onClick={() => setEditGoal(goal)}><Edit className="h-3.5 w-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-rose-500" onClick={() => setDeleteId(goal.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex-1 pb-3 px-4 sm:px-6">
              <div className="flex items-baseline gap-1.5 mb-3">
                <span className="text-xl sm:text-2xl font-bold">{formatCurrency(goal.currentAmount)}</span>
                <span className="text-xs sm:text-sm text-muted-foreground">/ {formatCurrency(goal.targetAmount)}</span>
              </div>
              <div className="space-y-1.5">
                <Progress value={Math.min(goal.progressPercent, 100)} className="h-2" />
                <div className="flex justify-between text-[10px] sm:text-xs text-muted-foreground">
                  <span>{goal.progressPercent.toFixed(1)}% done</span>
                  <span>{formatCurrency(Math.max(0, goal.targetAmount - goal.currentAmount))} left</span>
                </div>
              </div>
              {goal.progressPercent >= 100 && (
                <div className="mt-3 p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 text-center">
                  <p className="text-xs text-emerald-600 font-medium">🎉 Goal Achieved!</p>
                </div>
              )}
            </CardContent>
            {goal.deadline && (
              <CardFooter className="pt-2 border-t text-xs text-muted-foreground px-4 sm:px-6 pb-3 sm:pb-4">
                <Calendar className="h-3 w-3 mr-1.5" />
                Deadline: {format(new Date(goal.deadline), "MMM d, yyyy")}
              </CardFooter>
            )}
          </Card>
        )) : (
          <div className="col-span-full py-12 sm:py-20 text-center border-2 border-dashed border-border rounded-xl bg-white dark:bg-card">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
              <Target className="h-7 w-7 sm:h-8 sm:w-8 text-muted-foreground" />
            </div>
            <h3 className="text-base sm:text-lg font-semibold mb-1">No goals set yet</h3>
            <p className="text-muted-foreground text-xs sm:text-sm mb-4 sm:mb-5">Create your first income goal to start tracking.</p>
            <Button size="sm" onClick={() => setAddOpen(true)}><Plus className="h-4 w-4 mr-1.5" />Create First Goal</Button>
          </div>
        )}
      </div>

      <AddGoalModal open={addOpen || !!editGoal} onClose={() => { setAddOpen(false); setEditGoal(null); }} goal={editGoal} />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent className="max-w-[90vw] sm:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Goal</AlertDialogTitle>
            <AlertDialogDescription>Are you sure you want to delete this goal?</AlertDialogDescription>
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
