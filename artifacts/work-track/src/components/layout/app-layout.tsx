import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./app-sidebar";
import { Bell, LayoutDashboard, Wallet, LineChart, Target, Repeat, Settings } from "lucide-react";
import { useNotifications } from "@/lib/hooks";
import { Link, useLocation } from "wouter";
import { useUser } from "@clerk/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const mobileNav = [
  { icon: LayoutDashboard, label: "Home", href: "/dashboard" },
  { icon: Wallet, label: "Income", href: "/income" },
  { icon: LineChart, label: "Analytics", href: "/analytics" },
  { icon: Target, label: "Goals", href: "/goals" },
  { icon: Settings, label: "Settings", href: "/settings" },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { data: notifications } = useNotifications();
  const unread = notifications?.filter(n => !n.isRead).length ?? 0;
  const { user } = useUser();
  const [location] = useLocation();

  return (
    <SidebarProvider>
      <AppSidebar />
      <main className="flex-1 min-h-screen bg-[#f5f6fa] dark:bg-background text-foreground overflow-y-auto flex flex-col">
        {/* Top header */}
        <header className="h-14 sm:h-16 border-b bg-white dark:bg-card px-3 sm:px-6 flex items-center gap-2 sm:gap-4 sticky top-0 z-30 shadow-sm">
          <SidebarTrigger className="text-muted-foreground flex-shrink-0" />
          <div className="flex-1" />
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link href="/notifications">
              <button className="relative p-2 rounded-full hover:bg-muted/60 transition-colors">
                <Bell className="h-5 w-5 text-muted-foreground" />
                {unread > 0 && (
                  <span className="absolute top-0.5 right-0.5 h-4 w-4 rounded-full bg-primary text-[10px] text-white flex items-center justify-center font-bold">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </button>
            </Link>
            <div className="w-px h-6 bg-border mx-0.5" />
            <Link href="/profile">
              <div className="flex items-center gap-2 cursor-pointer hover:bg-muted/40 px-1.5 sm:px-2 py-1 rounded-lg transition-colors">
                <Avatar className="h-7 w-7 sm:h-8 sm:w-8">
                  <AvatarImage src={user?.imageUrl} />
                  <AvatarFallback className="text-xs bg-primary/10 text-primary font-semibold">
                    {user?.firstName?.[0]}{user?.lastName?.[0]}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden md:flex flex-col leading-none">
                  <span className="text-sm font-semibold">{user?.fullName || "User"}</span>
                  <span className="text-xs text-primary font-medium">Premium</span>
                </div>
              </div>
            </Link>
          </div>
        </header>

        {/* Page content — extra bottom padding on mobile for the bottom nav */}
        <div className="flex-1 p-3 sm:p-6 pb-20 sm:pb-6">
          {children}
        </div>

        <footer className="hidden sm:flex px-6 py-3 border-t bg-white dark:bg-card text-xs text-muted-foreground items-center justify-between">
          <span>© 2024 Work-Track. All rights reserved.</span>
          <div className="flex gap-4">
            <a href="#" className="hover:text-foreground transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-foreground transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-foreground transition-colors">Help Center</a>
          </div>
        </footer>
      </main>

      {/* Mobile bottom navigation bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex sm:hidden bg-white/95 dark:bg-card/95 backdrop-blur-md border-t border-border safe-area-inset-bottom">
        {mobileNav.map(({ icon: Icon, label, href }) => {
          const isActive = location === href || (href !== "/dashboard" && location.startsWith(href));
          return (
            <Link key={href} href={href} className="flex-1">
              <div className="relative flex flex-col items-center justify-center pt-1 pb-2 gap-0.5 min-h-[56px] active:opacity-70 transition-opacity">
                {isActive && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-primary" />
                )}
                <div className={`p-1.5 rounded-xl transition-colors ${isActive ? "bg-primary/10" : ""}`}>
                  <Icon className={`h-5 w-5 transition-colors ${isActive ? "text-primary" : "text-muted-foreground"}`} />
                </div>
                <span className={`text-[10px] font-medium leading-none transition-colors ${isActive ? "text-primary" : "text-muted-foreground"}`}>{label}</span>
              </div>
            </Link>
          );
        })}
      </nav>
    </SidebarProvider>
  );
}
