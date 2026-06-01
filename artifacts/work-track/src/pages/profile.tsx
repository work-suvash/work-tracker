import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { useProfile, useUpdateProfile } from "@/lib/hooks";
import { useUser, useClerk } from "@clerk/react";
import { useToast } from "@/hooks/use-toast";
import { Loader2, User, Mail, Shield, LogOut, Camera } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export default function Profile() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const { data: profile, isLoading } = useProfile();
  const updateProfile = useUpdateProfile();
  const { toast } = useToast();

  const [form, setForm] = useState({ displayName: "", email: "" });
  const [saving, setSaving] = useState(false);
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    if (profile) setForm({ displayName: profile.displayName || user?.fullName || "", email: profile.email || user?.primaryEmailAddress?.emailAddress || "" });
  }, [profile, user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile.mutateAsync({ displayName: form.displayName, email: form.email });
      toast({ title: "Profile updated!", description: "Your profile information has been saved." });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) return (
    <div className="space-y-6 max-w-2xl">
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-48 w-full rounded-xl" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );

  const initials = (form.displayName || user?.fullName || "U").split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);

  return (
    <div className="space-y-4 sm:space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Profile</h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Manage your account and personal information</p>
      </div>

      {/* Avatar Card */}
      <Card className="bg-white dark:bg-card border-border/60 shadow-sm">
        <CardContent className="p-4 sm:p-6">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="relative">
              <Avatar className="h-16 w-16 sm:h-20 sm:w-20 ring-4 ring-primary/10">
                <AvatarImage src={user?.imageUrl} />
                <AvatarFallback className="text-lg sm:text-xl font-bold bg-primary/10 text-primary">{initials}</AvatarFallback>
              </Avatar>
              <button className="absolute bottom-0 right-0 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-primary flex items-center justify-center shadow-md hover:bg-primary/90 transition-colors">
                <Camera className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-white" />
              </button>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold truncate">{user?.fullName || form.displayName || "User"}</h2>
                <Badge className="bg-amber-500/10 text-amber-600 border-amber-200 text-xs">Premium</Badge>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground truncate">{user?.primaryEmailAddress?.emailAddress || form.email}</p>
              <p className="text-xs text-muted-foreground mt-1">Member since {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "recently"}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Personal Info */}
      <Card className="bg-white dark:bg-card border-border/60 shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/20 flex items-center justify-center"><User className="h-4 w-4 text-indigo-500" /></div>
            <div><CardTitle className="text-sm font-semibold">Personal Information</CardTitle><CardDescription className="text-xs">Update your profile details</CardDescription></div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-sm">Display Name</Label>
                <Input value={form.displayName} onChange={e => set("displayName", e.target.value)} placeholder="Your full name" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm">Email Address</Label>
                <Input type="email" value={form.email} onChange={e => set("email", e.target.value)} placeholder="your@email.com" />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <Button type="submit" size="sm" disabled={saving} className="px-6">
                {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Save Changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Account */}
      <Card className="bg-white dark:bg-card border-border/60 shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-950/20 flex items-center justify-center"><Shield className="h-4 w-4 text-slate-500" /></div>
            <div><CardTitle className="text-sm font-semibold">Account</CardTitle><CardDescription className="text-xs">Managed by Clerk — secure authentication</CardDescription></div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/40">
            <div className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs font-medium">Email</p>
                <p className="text-xs text-muted-foreground">{user?.primaryEmailAddress?.emailAddress}</p>
              </div>
            </div>
            <Badge variant="secondary" className="text-xs">Verified</Badge>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/40">
            <div className="flex items-center gap-2.5">
              <Shield className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs font-medium">Authentication</p>
                <p className="text-xs text-muted-foreground">Secured with Clerk</p>
              </div>
            </div>
            <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-200 text-xs">Active</Badge>
          </div>
          <Separator className="my-2" />
          <Button variant="outline" className="w-full text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 border-rose-200" onClick={() => signOut()}>
            <LogOut className="h-4 w-4 mr-2" />Sign Out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
