import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, SidebarFooter } from "@/components/ui/sidebar";
import { Link, useLocation } from "wouter";
import { LayoutDashboard, Wallet, LineChart, Target, Repeat, ArrowRightLeft, Bell, Settings, User as UserIcon, LogOut, TrendingUp, ChevronDown, ChevronRight } from "lucide-react";
import { useUser, useClerk } from "@clerk/react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const incomeSubItems = [
  { title: "All Income", url: "/income" },
  { title: "Add Income", url: "/income?action=add" },
  { title: "Income Sources", url: "/income/sources" },
  { title: "Recurring Income", url: "/recurring" },
];

const navItems = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Income", url: "/income", icon: Wallet, sub: incomeSubItems },
  { title: "Analytics", url: "/analytics", icon: LineChart },
  { title: "Goals", url: "/goals", icon: Target },
  { title: "Transactions", url: "/transactions", icon: ArrowRightLeft },
  { title: "Notifications", url: "/notifications", icon: Bell },
];

const bottomNavItems = [
  { title: "Settings", url: "/settings", icon: Settings },
];

export function AppSidebar() {
  const [location] = useLocation();
  const { user } = useUser();
  const { signOut } = useClerk();
  const [incomeOpen, setIncomeOpen] = useState(location.startsWith("/income") || location.startsWith("/recurring"));

  return (
    <Sidebar className="border-r border-border/60">
      <SidebarHeader className="px-4 py-5 border-b border-border/60">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-sm">
            <TrendingUp className="w-5 h-5 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-base leading-tight">work-track</span>
            <span className="text-[10px] text-muted-foreground leading-tight">Track. Manage. Grow.</span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2 py-2">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const isActive = location === item.url || (item.url !== "/dashboard" && location.startsWith(item.url));
                if (item.sub) {
                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        onClick={() => setIncomeOpen(o => !o)}
                        isActive={isActive}
                        className="w-full justify-between"
                      >
                        <div className="flex items-center gap-2">
                          <item.icon className="h-4 w-4" />
                          <span>{item.title}</span>
                        </div>
                        {incomeOpen ? <ChevronDown className="h-3 w-3 text-muted-foreground" /> : <ChevronRight className="h-3 w-3 text-muted-foreground" />}
                      </SidebarMenuButton>
                      {incomeOpen && (
                        <div className="mt-1 ml-6 flex flex-col gap-0.5">
                          {item.sub.map(sub => (
                            <Link key={sub.url} href={sub.url}>
                              <span className={cn(
                                "block px-3 py-1.5 text-sm rounded-md transition-colors cursor-pointer",
                                location === sub.url || (sub.url === "/income" && location === "/income")
                                  ? "text-primary font-medium bg-primary/10"
                                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                              )}>
                                {sub.title}
                              </span>
                            </Link>
                          ))}
                        </div>
                      )}
                    </SidebarMenuItem>
                  );
                }
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={isActive}>
                      <Link href={item.url}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <div className="mt-auto pt-4 border-t border-border/60 mx-2">
          <SidebarMenu>
            {bottomNavItems.map((item) => (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton asChild isActive={location === item.url}>
                  <Link href={item.url}>
                    <item.icon className="h-4 w-4" />
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
            <SidebarMenuItem>
              <SidebarMenuButton onClick={() => signOut()} className="text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20">
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </div>
      </SidebarContent>

      <SidebarFooter className="px-4 py-3 border-t border-border/60">
        <div className="flex items-center gap-3">
          {user?.imageUrl ? (
            <img src={user.imageUrl} alt="Avatar" className="w-9 h-9 rounded-full object-cover ring-2 ring-primary/20" />
          ) : (
            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
              <UserIcon className="w-4 w-4 text-primary" />
            </div>
          )}
          <div className="flex flex-col overflow-hidden min-w-0">
            <span className="text-sm font-semibold truncate">{user?.fullName || "User"}</span>
            <span className="text-xs text-muted-foreground truncate">{user?.primaryEmailAddress?.emailAddress}</span>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
