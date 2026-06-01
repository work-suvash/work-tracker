import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface Income {
  id: number;
  userId: string;
  sourceId: number;
  sourceName?: string;
  sourceColor?: string;
  amount: number;
  date: string;
  description: string;
  isRecurring: boolean;
  recurringId?: number | null;
  notes?: string | null;
  createdAt: string;
}

export interface IncomeListResponse {
  data: Income[];
  total: number;
  page: number;
  limit: number;
}

export interface Source {
  id: number;
  userId: string;
  name: string;
  color: string;
  icon: string;
  createdAt: string;
}

export interface RecurringIncome {
  id: number;
  userId: string;
  sourceId: number;
  sourceName?: string;
  sourceColor?: string;
  amount: number;
  dayOfMonth: number;
  description: string;
  isActive: boolean;
  nextDate?: string | null;
  createdAt: string;
}

export interface Goal {
  id: number;
  userId: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  period: "monthly" | "yearly";
  deadline?: string | null;
  progressPercent: number;
  createdAt: string;
}

export interface Notification {
  id: number;
  userId: string;
  title: string;
  message: string;
  type: "recurring" | "goal" | "system";
  isRead: boolean;
  createdAt: string;
}

export interface Profile {
  id: number;
  userId: string;
  displayName: string;
  email: string;
  avatarUrl?: string | null;
  currency: string;
  theme: "light" | "dark" | "system";
  createdAt: string;
}

export interface DashboardSummary {
  totalAllTime: number;
  thisMonthIncome: number;
  thisYearIncome: number;
  recurringMonthly: number;
  growthPercent: number;
  monthOverMonthPercent: number;
  projectedYearly: number;
  unreadNotifications: number;
  highestMonth?: string | null;
  highestMonthAmount?: number | null;
  averageMonthly: number;
}

export interface TrendPoint { label: string; total: number; }
export interface SourceBreakdown {
  sourceId: number;
  sourceName: string;
  color: string;
  total: number;
  percent: number;
}
export interface MonthlyBreakdown {
  month: number;
  year: number;
  label: string;
  total: number;
}

// ─── Query Keys ──────────────────────────────────────────────────────────────

export const QK = {
  dashboard: ["dashboard"] as const,
  income: (p?: object) => ["income", p] as const,
  sources: ["sources"] as const,
  recurring: ["recurring"] as const,
  goals: ["goals"] as const,
  notifications: ["notifications"] as const,
  profile: ["profile"] as const,
  trends: (p: object) => ["trends", p] as const,
  bySource: (p: string) => ["by-source", p] as const,
  monthly: (y: number) => ["monthly", y] as const,
};

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useDashboard() {
  return useQuery({
    queryKey: QK.dashboard,
    queryFn: () => api.get<DashboardSummary>("/analytics/dashboard"),
  });
}

export function useIncome(params: { page?: number; limit?: number; sourceId?: number | null; startDate?: string; endDate?: string; search?: string } = {}) {
  const qs = new URLSearchParams();
  if (params.page) qs.set("page", String(params.page));
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.sourceId) qs.set("sourceId", String(params.sourceId));
  if (params.startDate) qs.set("startDate", params.startDate);
  if (params.endDate) qs.set("endDate", params.endDate);
  if (params.search) qs.set("search", params.search);
  return useQuery({
    queryKey: QK.income(params),
    queryFn: () => api.get<IncomeListResponse>(`/income?${qs}`),
  });
}

export function useSources() {
  return useQuery({ queryKey: QK.sources, queryFn: () => api.get<Source[]>("/sources") });
}

export function useRecurring() {
  return useQuery({ queryKey: QK.recurring, queryFn: () => api.get<RecurringIncome[]>("/recurring") });
}

export function useGoals() {
  return useQuery({ queryKey: QK.goals, queryFn: () => api.get<Goal[]>("/goals") });
}

export function useNotifications() {
  return useQuery({ queryKey: QK.notifications, queryFn: () => api.get<Notification[]>("/notifications") });
}

export function useProfile() {
  return useQuery({ queryKey: QK.profile, queryFn: () => api.get<Profile>("/profile") });
}

export function useTrends(period: string, year?: number) {
  const qs = new URLSearchParams({ period });
  if (year) qs.set("year", String(year));
  return useQuery({
    queryKey: QK.trends({ period, year }),
    queryFn: () => api.get<TrendPoint[]>(`/analytics/trends?${qs}`),
  });
}

export function useBySource(period = "this_year") {
  return useQuery({
    queryKey: QK.bySource(period),
    queryFn: () => api.get<SourceBreakdown[]>(`/analytics/by-source?period=${period}`),
  });
}

export function useMonthly(year: number) {
  return useQuery({
    queryKey: QK.monthly(year),
    queryFn: () => api.get<MonthlyBreakdown[]>(`/analytics/monthly?year=${year}`),
  });
}

// ─── Mutations ───────────────────────────────────────────────────────────────

export function useCreateIncome() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<Income>) => api.post<Income>("/income", body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["income"] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); },
  });
}

export function useUpdateIncome() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: Partial<Income> & { id: number }) => api.patch<Income>(`/income/${id}`, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["income"] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); },
  });
}

export function useDeleteIncome() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/income/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["income"] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); },
  });
}

export function useCreateSource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<Source>) => api.post<Source>("/sources", body),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.sources }),
  });
}

export function useUpdateSource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: Partial<Source> & { id: number }) => api.patch<Source>(`/sources/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.sources }),
  });
}

export function useDeleteSource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/sources/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.sources }),
  });
}

export function useCreateRecurring() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<RecurringIncome>) => api.post<RecurringIncome>("/recurring", body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: QK.recurring }); qc.invalidateQueries({ queryKey: ["dashboard"] }); },
  });
}

export function useUpdateRecurring() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: Partial<RecurringIncome> & { id: number }) => api.patch<RecurringIncome>(`/recurring/${id}`, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: QK.recurring }); qc.invalidateQueries({ queryKey: ["dashboard"] }); },
  });
}

export function useDeleteRecurring() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/recurring/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.recurring }),
  });
}

export function useCreateGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<Goal>) => api.post<Goal>("/goals", body),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.goals }),
  });
}

export function useUpdateGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: Partial<Goal> & { id: number }) => api.patch<Goal>(`/goals/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.goals }),
  });
}

export function useDeleteGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/goals/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.goals }),
  });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.patch(`/notifications/${id}/read`, {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.notifications }),
  });
}

export function useMarkAllRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.patch("/notifications/read-all", {}),
    onSuccess: () => { qc.invalidateQueries({ queryKey: QK.notifications }); qc.invalidateQueries({ queryKey: ["dashboard"] }); },
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<Profile>) => api.patch<Profile>("/profile", body),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.profile }),
  });
}
