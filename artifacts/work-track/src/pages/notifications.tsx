import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useNotifications, useMarkNotificationRead, useMarkAllRead, type Notification } from "@/lib/hooks";
import { Bell, CheckCheck, Repeat, Target, Info } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const iconMap = {
  recurring: { icon: Repeat, color: "text-indigo-500 bg-indigo-50 dark:bg-indigo-950/20" },
  goal: { icon: Target, color: "text-emerald-500 bg-emerald-50 dark:bg-emerald-950/20" },
  system: { icon: Info, color: "text-blue-500 bg-blue-50 dark:bg-blue-950/20" },
};

function NotifCard({ n, onRead }: { n: Notification; onRead: (id: number) => void }) {
  const type = (n.type || "system") as keyof typeof iconMap;
  const { icon: Icon, color } = iconMap[type] ?? iconMap.system;
  return (
    <div
      className={cn(
        "flex items-start gap-3 p-3 sm:p-4 rounded-xl border transition-all cursor-pointer hover:shadow-sm",
        n.isRead
          ? "bg-white dark:bg-card border-border/40 opacity-70"
          : "bg-indigo-50/50 dark:bg-indigo-950/10 border-indigo-100 dark:border-indigo-900/30"
      )}
      onClick={() => !n.isRead && onRead(n.id)}
    >
      <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
        <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className={cn("text-sm font-medium", !n.isRead && "font-semibold")}>{n.title}</p>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {!n.isRead && <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-1" />}
            <span className="text-[10px] sm:text-xs text-muted-foreground whitespace-nowrap">
              {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
            </span>
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{n.message}</p>
        <Badge variant="outline" className="text-[10px] mt-1.5 capitalize">{n.type}</Badge>
      </div>
    </div>
  );
}

export default function Notifications() {
  const { data: notifications, isLoading } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllRead();
  const { toast } = useToast();

  const unread = (notifications ?? []).filter(n => !n.isRead);
  const read = (notifications ?? []).filter(n => n.isRead);

  const handleMarkAll = async () => {
    try {
      await markAllRead.mutateAsync();
      toast({ title: "All notifications marked as read" });
    } catch (err: unknown) {
      toast({ title: "Error", description: (err as Error).message, variant: "destructive" });
    }
  };

  const handleRead = (id: number) => markRead.mutate(id);

  return (
    <div className="space-y-4 sm:space-y-6 max-w-3xl">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            {unread.length > 0 ? `${unread.length} unread notification${unread.length > 1 ? "s" : ""}` : "All caught up!"}
          </p>
        </div>
        {unread.length > 0 && (
          <Button variant="outline" size="sm" onClick={handleMarkAll} disabled={markAllRead.isPending} className="h-8 text-xs sm:text-sm flex-shrink-0">
            <CheckCheck className="h-3.5 w-3.5 sm:mr-1.5" /><span className="hidden sm:inline">Mark All Read</span><span className="sm:hidden">Mark Read</span>
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
        </div>
      ) : (notifications ?? []).length > 0 ? (
        <div className="space-y-6">
          {unread.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-2">
                <span>Unread</span>
                <Badge className="text-[10px] h-4 px-1.5">{unread.length}</Badge>
              </h2>
              <div className="space-y-2">
                {unread.map(n => <NotifCard key={n.id} n={n} onRead={handleRead} />)}
              </div>
            </div>
          )}
          {read.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Read</h2>
              <div className="space-y-2">
                {read.map(n => <NotifCard key={n.id} n={n} onRead={handleRead} />)}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="py-12 sm:py-20 text-center border-2 border-dashed border-border rounded-xl bg-white dark:bg-card">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
            <Bell className="h-7 w-7 sm:h-8 sm:w-8 text-muted-foreground" />
          </div>
          <h3 className="text-base sm:text-lg font-semibold mb-1">No notifications yet</h3>
          <p className="text-xs sm:text-sm text-muted-foreground">You're all caught up!</p>
        </div>
      )}
    </div>
  );
}
