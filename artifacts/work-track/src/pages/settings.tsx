import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useProfile, useUpdateProfile, useSources, useDeleteSource, type Source } from "@/lib/hooks";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2, Plus, Edit, Trash2, Sun, Moon, Monitor,
  Palette, Globe, Bell, Tag, CheckCircle2, Repeat, Target,
  AlertTriangle, Sparkles, ChevronRight,
} from "lucide-react";
import AddSourceModal from "@/components/modals/add-source-modal";
import { Skeleton } from "@/components/ui/skeleton";
import { useTheme } from "@/lib/theme";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

const CURRENCIES = [
  { code: "USD", name: "US Dollar", symbol: "$" },
  { code: "EUR", name: "Euro", symbol: "€" },
  { code: "GBP", name: "British Pound", symbol: "£" },
  { code: "CAD", name: "Canadian Dollar", symbol: "CA$" },
  { code: "AUD", name: "Australian Dollar", symbol: "A$" },
  { code: "JPY", name: "Japanese Yen", symbol: "¥" },
  { code: "INR", name: "Indian Rupee", symbol: "₹" },
  { code: "CHF", name: "Swiss Franc", symbol: "CHF" },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$" },
  { code: "HKD", name: "Hong Kong Dollar", symbol: "HK$" },
  { code: "NPR", name: "Nepalese Rupee", symbol: "₨" },
];

type Theme = "light" | "dark" | "system";

/* ── Mini UI preview for each theme ───────────────────── */
function ThemeMockup({ mode }: { mode: "light" | "dark" }) {
  const bg = mode === "light" ? "bg-white" : "bg-[#0f1117]";
  const sidebar = mode === "light" ? "bg-[#f8f9fb]" : "bg-[#161b22]";
  const card = mode === "light" ? "bg-[#f3f4f6]" : "bg-[#1c2128]";
  const line = mode === "light" ? "bg-gray-200" : "bg-[#30363d]";
  return (
    <div className={`${bg} rounded-lg overflow-hidden border ${mode === "light" ? "border-gray-200" : "border-[#30363d]"} flex h-full w-full`}>
      {/* Sidebar strip */}
      <div className={`${sidebar} w-[26%] flex flex-col gap-0.5 p-1`}>
        <div className="h-1 w-3/4 rounded-full bg-indigo-400 opacity-80 mb-1" />
        {[1,2,3].map(i => <div key={i} className={`h-1 rounded-full ${line}`} style={{ width: `${70 - i*10}%` }} />)}
      </div>
      {/* Content */}
      <div className="flex-1 p-1.5 flex flex-col gap-1">
        <div className={`${card} rounded h-4 w-full`} />
        <div className="grid grid-cols-2 gap-1 flex-1">
          <div className={`${card} rounded`} />
          <div className={`${card} rounded`} />
        </div>
        <div className={`${line} h-1 rounded-full w-3/4`} />
      </div>
    </div>
  );
}

function SystemMockup() {
  return (
    <div className="rounded-lg overflow-hidden border border-gray-200 dark:border-[#30363d] flex h-full w-full">
      <div className="flex-1"><ThemeMockup mode="light" /></div>
      <div className="w-px bg-gray-300 dark:bg-[#30363d]" />
      <div className="flex-1"><ThemeMockup mode="dark" /></div>
    </div>
  );
}

const SECTIONS = [
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "localization", label: "Localization", icon: Globe },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "sources", label: "Income Sources", icon: Tag },
];

export default function Settings() {
  const { data: profile, isLoading } = useProfile();
  const { data: sources, isLoading: sourcesLoading } = useSources();
  const updateProfile = useUpdateProfile();
  const deleteSource = useDeleteSource();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();

  const [currency, setCurrency] = useState("USD");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [sourceModal, setSourceModal] = useState(false);
  const [editSource, setEditSource] = useState<Source | null>(null);
  const [deleteSourceId, setDeleteSourceId] = useState<number | null>(null);
  const [notifRecurring, setNotifRecurring] = useState(true);
  const [notifGoals, setNotifGoals] = useState(true);
  const [activeAnchor, setActiveAnchor] = useState("appearance");

  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    if (profile?.currency) setCurrency(profile.currency);
  }, [profile?.currency]);

  /* Mark dirty on any pref change */
  const markDirty = () => { setIsDirty(true); setSaved(false); };

  /* Scroll-spy: update active anchor as user scrolls */
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(e => {
          if (e.isIntersecting) setActiveAnchor(e.target.id);
        });
      },
      { rootMargin: "-30% 0px -60% 0px", threshold: 0 }
    );
    Object.values(sectionRefs.current).forEach(el => el && observer.observe(el));
    return () => observer.disconnect();
  }, [isLoading]);

  const scrollTo = (id: string) => {
    sectionRefs.current[id]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateProfile.mutateAsync({ currency: currency || profile?.currency, theme });
      setSaved(true);
      setIsDirty(false);
      setTimeout(() => setSaved(false), 3000);
      toast({ title: "Settings saved!" });
    } catch (err: unknown) {
      toast({ title: "Error", description: (err as Error).message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSource = async () => {
    if (!deleteSourceId) return;
    try {
      await deleteSource.mutateAsync(deleteSourceId);
      toast({ title: "Source deleted" });
      setDeleteSourceId(null);
    } catch (err: unknown) {
      toast({ title: "Error", description: (err as Error).message, variant: "destructive" });
    }
  };

  if (isLoading) return (
    <div className="max-w-5xl mx-auto space-y-4 pb-24">
      <Skeleton className="h-8 w-48" />
      <div className="grid lg:grid-cols-[200px_1fr] gap-6">
        <Skeleton className="h-52 rounded-2xl" />
        <div className="space-y-4">
          {[200, 280, 180, 240].map((h, i) => <Skeleton key={i} className={`h-[${h}px] w-full rounded-2xl`} />)}
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto pb-32">

      {/* ── Page Header ───────────────────────────────── */}
      <div className="mb-6 sm:mb-8">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-sm flex-shrink-0">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Settings</h1>
        </div>
        <p className="text-sm text-muted-foreground ml-11">Manage your account preferences and configurations</p>
      </div>

      {/* ── Mobile Scroll Nav ─────────────────────────── */}
      <div className="flex gap-1 mb-5 overflow-x-auto pb-0.5 lg:hidden" style={{ scrollbarWidth: "none" }}>
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => scrollTo(id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap flex-shrink-0 transition-all border ${
              activeAnchor === id
                ? "bg-foreground text-background border-foreground"
                : "border-border/60 text-muted-foreground bg-white dark:bg-card hover:text-foreground"
            }`}>
            <Icon className="h-3 w-3" />
            {label}
          </button>
        ))}
      </div>

      {/* ── Two-Column Layout ─────────────────────────── */}
      <div className="grid lg:grid-cols-[200px_1fr] gap-6 sm:gap-8 items-start">

        {/* Desktop Sticky Nav */}
        <aside className="hidden lg:block sticky top-4">
          <div className="bg-white dark:bg-card border border-border/60 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-3 pt-3 pb-1">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest px-2 mb-1">Preferences</p>
            </div>
            <nav className="p-2 space-y-0.5">
              {SECTIONS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => scrollTo(id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-all group ${
                    activeAnchor === id
                      ? "bg-primary/8 text-primary"
                      : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 flex-shrink-0 ${activeAnchor === id ? "text-primary" : "text-muted-foreground group-hover:text-foreground"}`} />
                  <span className="flex-1 text-left">{label}</span>
                  {activeAnchor === id && <div className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />}
                </button>
              ))}
            </nav>
            <Separator className="my-1" />
            <div className="p-2 pb-3">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest px-3 mb-1">Support</p>
              {["Help Center", "Privacy Policy"].map(item => (
                <button key={item} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all">
                  <ChevronRight className="h-3 w-3" />
                  {item}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Content */}
        <div className="space-y-5 sm:space-y-6">

          {/* ══ APPEARANCE ══════════════════════════════ */}
          <section
            id="appearance"
            ref={el => { sectionRefs.current["appearance"] = el; }}
            className="bg-white dark:bg-card border border-border/60 rounded-2xl shadow-sm overflow-hidden"
          >
            <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-border/50">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/30 flex items-center justify-center">
                  <Palette className="h-3.5 w-3.5 text-indigo-500" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold">Appearance</h2>
                  <p className="text-[11px] text-muted-foreground">Customize how Work-Track looks</p>
                </div>
              </div>
            </div>

            <div className="px-5 sm:px-6 py-5">
              <p className="text-xs font-medium text-muted-foreground mb-3">Interface theme</p>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {(["light", "dark", "system"] as Theme[]).map(value => {
                  const meta = { light: { label: "Light", icon: Sun }, dark: { label: "Dark", icon: Moon }, system: { label: "System", icon: Monitor } }[value];
                  const selected = theme === value;
                  return (
                    <button
                      key={value}
                      onClick={() => { setTheme(value); markDirty(); }}
                      className={`relative flex flex-col rounded-xl border-2 overflow-hidden transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        selected
                          ? "border-primary shadow-sm shadow-primary/10"
                          : "border-border/50 hover:border-border"
                      }`}
                    >
                      {/* Mini mockup */}
                      <div className="h-16 sm:h-20 w-full p-1.5">
                        {value === "light" && <ThemeMockup mode="light" />}
                        {value === "dark" && <ThemeMockup mode="dark" />}
                        {value === "system" && <SystemMockup />}
                      </div>
                      {/* Label */}
                      <div className={`flex items-center justify-between px-2.5 py-1.5 ${selected ? "bg-primary/5" : "bg-muted/30"}`}>
                        <div className="flex items-center gap-1.5">
                          <meta.icon className={`h-3 w-3 ${selected ? "text-primary" : "text-muted-foreground"}`} />
                          <span className={`text-xs font-medium ${selected ? "text-primary" : "text-muted-foreground"}`}>{meta.label}</span>
                        </div>
                        {selected && <div className="w-1.5 h-1.5 rounded-full bg-primary" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ══ LOCALIZATION ════════════════════════════ */}
          <section
            id="localization"
            ref={el => { sectionRefs.current["localization"] = el; }}
            className="bg-white dark:bg-card border border-border/60 rounded-2xl shadow-sm overflow-hidden"
          >
            <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-border/50">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center">
                  <Globe className="h-3.5 w-3.5 text-emerald-500" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold">Localization</h2>
                  <p className="text-[11px] text-muted-foreground">Set your currency and regional preferences</p>
                </div>
              </div>
            </div>

            <div className="px-5 sm:px-6 py-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-medium text-muted-foreground">Display currency</p>
                <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                  {CURRENCIES.find(c => c.code === currency)?.symbol} {currency}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4 gap-1.5 sm:gap-2">
                {CURRENCIES.map(({ code, name, symbol }) => {
                  const selected = currency === code;
                  return (
                    <button
                      key={code}
                      onClick={() => { setCurrency(code); markDirty(); }}
                      className={`group flex items-center gap-2 px-2.5 py-2 rounded-xl border transition-all text-left ${
                        selected
                          ? "border-primary bg-primary/5 shadow-sm shadow-primary/5"
                          : "border-border/50 hover:border-border bg-muted/20 hover:bg-muted/40"
                      }`}
                    >
                      <span className={`text-base font-bold w-6 text-center leading-none flex-shrink-0 ${selected ? "text-primary" : "text-muted-foreground"}`}>
                        {symbol.length <= 2 ? symbol : code.charAt(0)}
                      </span>
                      <div className="min-w-0">
                        <p className={`text-xs font-semibold leading-tight ${selected ? "text-foreground" : "text-muted-foreground"}`}>{code}</p>
                        <p className="text-[9px] text-muted-foreground truncate leading-tight mt-px">{name.replace(/ Dollar| Franc| Rupee| Yen| Pound/, "")}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-muted-foreground mt-3">All amounts across Work-Track will display in your chosen currency.</p>
            </div>
          </section>

          {/* ══ NOTIFICATIONS ═══════════════════════════ */}
          <section
            id="notifications"
            ref={el => { sectionRefs.current["notifications"] = el; }}
            className="bg-white dark:bg-card border border-border/60 rounded-2xl shadow-sm overflow-hidden"
          >
            <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-border/50">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/30 flex items-center justify-center">
                  <Bell className="h-3.5 w-3.5 text-amber-500" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold">Notifications</h2>
                  <p className="text-[11px] text-muted-foreground">Control what alerts you receive</p>
                </div>
              </div>
            </div>

            <div className="divide-y divide-border/40">
              {[
                {
                  icon: Repeat,
                  iconBg: "bg-indigo-50 dark:bg-indigo-950/30",
                  iconColor: "text-indigo-500",
                  label: "Recurring Income Reminders",
                  desc: "Get notified when a recurring income entry is due to be processed",
                  state: notifRecurring,
                  set: (v: boolean) => { setNotifRecurring(v); markDirty(); },
                  badge: "Recommended" as string | null,
                },
                {
                  icon: Target,
                  iconBg: "bg-emerald-50 dark:bg-emerald-950/30",
                  iconColor: "text-emerald-500",
                  label: "Goal Progress Updates",
                  desc: "Receive alerts when you hit milestones toward your income goals",
                  state: notifGoals,
                  set: (v: boolean) => { setNotifGoals(v); markDirty(); },
                  badge: null,
                },
              ].map(({ icon: Icon, iconBg, iconColor, label, desc, state, set, badge }) => (
                <div key={label} className="flex items-start gap-4 px-5 sm:px-6 py-4 hover:bg-muted/20 transition-colors">
                  <div className={`w-8 h-8 rounded-lg ${iconBg} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                    <Icon className={`h-3.5 w-3.5 ${iconColor}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium">{label}</p>
                      {badge && (
                        <Badge variant="secondary" className="text-[9px] h-4 px-1.5 font-medium">{badge}</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{desc}</p>
                  </div>
                  <Switch checked={state} onCheckedChange={set} className="flex-shrink-0 mt-0.5" />
                </div>
              ))}
            </div>
            <div className="px-5 sm:px-6 py-3 bg-muted/20 border-t border-border/40">
              <p className="text-[10px] text-muted-foreground flex items-center gap-1.5">
                <AlertTriangle className="h-3 w-3 text-amber-400 flex-shrink-0" />
                Delivery depends on your browser notification permissions
              </p>
            </div>
          </section>

          {/* ══ INCOME SOURCES ══════════════════════════ */}
          <section
            id="sources"
            ref={el => { sectionRefs.current["sources"] = el; }}
            className="bg-white dark:bg-card border border-border/60 rounded-2xl shadow-sm overflow-hidden"
          >
            <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-border/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/30 flex items-center justify-center">
                    <Tag className="h-3.5 w-3.5 text-blue-500" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold">Income Sources</h2>
                    <p className="text-[11px] text-muted-foreground">
                      {sources?.length ? `${sources.length} source${sources.length !== 1 ? "s" : ""} configured` : "Categorize your income entries"}
                    </p>
                  </div>
                </div>
                <Button size="sm" onClick={() => setSourceModal(true)} className="h-8 text-xs gap-1.5 px-3">
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Add Source</span>
                  <span className="sm:hidden">Add</span>
                </Button>
              </div>
            </div>

            <div>
              {sourcesLoading ? (
                <div className="p-5 space-y-2">
                  {Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}
                </div>
              ) : sources && sources.length > 0 ? (
                <div className="divide-y divide-border/40">
                  {sources.map(source => (
                    <div key={source.id} className="flex items-center gap-3 sm:gap-4 px-5 sm:px-6 py-3.5 hover:bg-muted/20 transition-colors group">
                      {/* Avatar */}
                      <div
                        className="w-9 h-9 rounded-xl flex-shrink-0 flex items-center justify-center text-white text-sm font-bold shadow-sm"
                        style={{ backgroundColor: source.color }}
                      >
                        {source.name.charAt(0).toUpperCase()}
                      </div>
                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{source.name}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: source.color }} />
                          <p className="text-[10px] text-muted-foreground font-mono">{source.color}</p>
                        </div>
                      </div>
                      {/* Actions — always visible on mobile, hover on desktop */}
                      <div className="flex gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost" size="icon"
                          className="h-7 w-7 rounded-lg hover:bg-muted"
                          onClick={() => setEditSource(source)}
                        >
                          <Edit className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>
                        <Button
                          variant="ghost" size="icon"
                          className="h-7 w-7 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20"
                          onClick={() => setDeleteSourceId(source.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-rose-500" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-12 flex flex-col items-center gap-3 text-center px-6">
                  <div className="w-14 h-14 rounded-2xl bg-muted/50 border border-dashed border-border/60 flex items-center justify-center">
                    <Tag className="h-6 w-6 text-muted-foreground/50" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">No sources yet</p>
                    <p className="text-xs text-muted-foreground mt-0.5 max-w-[240px]">Create income sources to categorize your earnings — e.g. Freelance, Salary, Investments.</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setSourceModal(true)} className="h-8 text-xs gap-1.5 mt-1">
                    <Plus className="h-3.5 w-3.5" />Add Your First Source
                  </Button>
                </div>
              )}
            </div>
          </section>

        </div>
      </div>

      {/* ── Sticky Save Bar ───────────────────────────── */}
      <div className={`fixed bottom-0 left-0 right-0 z-50 transition-all duration-300 ${isDirty || saving ? "translate-y-0 opacity-100" : "translate-y-full opacity-0"}`}>
        <div className="sm:max-w-5xl sm:mx-auto">
          <div className="mx-0 sm:mx-6 sm:mb-4 sm:rounded-2xl bg-foreground text-background shadow-2xl border border-background/10">
            <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-3.5">
              <div className="flex items-center gap-2.5">
                <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse flex-shrink-0" />
                <p className="text-sm font-medium">You have unsaved changes</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 text-xs text-background/70 hover:text-background hover:bg-background/10"
                  onClick={() => { setIsDirty(false); if (profile?.currency) setCurrency(profile.currency); }}
                >
                  Discard
                </Button>
                <Button
                  size="sm"
                  onClick={handleSave}
                  disabled={saving}
                  className={`h-8 text-xs font-medium px-4 transition-all ${
                    saved
                      ? "bg-emerald-500 hover:bg-emerald-500 text-white"
                      : "bg-white text-foreground hover:bg-white/90"
                  }`}
                >
                  {saving
                    ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />Saving…</>
                    : saved
                    ? <><CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />Saved!</>
                    : "Save Changes"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <AddSourceModal
        open={sourceModal || !!editSource}
        onClose={() => { setSourceModal(false); setEditSource(null); }}
        source={editSource}
      />

      <AlertDialog open={!!deleteSourceId} onOpenChange={() => setDeleteSourceId(null)}>
        <AlertDialogContent className="max-w-[90vw] sm:max-w-md rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete income source?</AlertDialogTitle>
            <AlertDialogDescription>
              This cannot be undone. Income entries linked to this source may show as "Unknown Source".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse sm:flex-row gap-2">
            <AlertDialogCancel className="mt-0">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteSource} className="bg-rose-500 hover:bg-rose-600">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
