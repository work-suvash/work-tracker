import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useIncome, useDeleteIncome, type Income } from "@/lib/hooks";
import { useCurrency } from "@/lib/currency";
import { format } from "date-fns";
import { Plus, Search, Trash2, Edit, Download, Wallet, Filter, ChevronDown, ChevronUp } from "lucide-react";
import AddIncomeModal from "@/components/modals/add-income-modal";
import EditIncomeModal from "@/components/modals/edit-income-modal";
import SourceSelect from "@/components/ui/source-select";
import { useToast } from "@/hooks/use-toast";

const PAGE_SIZE = 20;

export default function IncomePage() {
  const { formatCurrency } = useCurrency();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [editItem, setEditItem] = useState<Income | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { data, isLoading } = useIncome({
    page, limit: PAGE_SIZE,
    search: search || undefined,
    sourceId: sourceFilter !== "all" ? Number(sourceFilter) : null,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });
  const deleteIncome = useDeleteIncome();
  const { toast } = useToast();
  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 1;
  const hasFilters = search || sourceFilter !== "all" || startDate || endDate;

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteIncome.mutateAsync(deleteId);
      toast({ title: "Income deleted" });
      setDeleteId(null);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const handleExport = () => {
    const rows = data?.data ?? [];
    const csv = ["Date,Source,Description,Type,Amount",
      ...rows.map(r => `${r.date},${r.sourceName || ""},${r.description},${r.isRecurring ? "Recurring" : "One-time"},${r.amount}`)
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "income.csv"; a.click();
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Income</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Track and manage all your income entries</p>
        </div>
        <div className="flex gap-1.5 sm:gap-2">
          <Button variant="outline" size="sm" onClick={handleExport} className="hidden sm:flex h-8 sm:h-9 text-xs sm:text-sm">
            <Download className="h-3.5 w-3.5 mr-1" /> Export
          </Button>
          <Button size="sm" onClick={() => setAddOpen(true)} className="h-8 sm:h-9 text-xs sm:text-sm">
            <Plus className="h-3.5 w-3.5 mr-1" /> Add Income
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
        {[
          { label: "Total Entries", value: data?.total ?? 0, format: (v: number) => v.toLocaleString() },
          { label: "This Page", value: data?.data?.length ?? 0, format: (v: number) => v.toLocaleString() },
          { label: "Page Total", value: data?.data?.reduce((s, r) => s + Number(r.amount), 0) ?? 0, format: formatCurrency },
          { label: "Recurring", value: data?.data?.filter(r => r.isRecurring).length ?? 0, format: (v: number) => v.toLocaleString() },
        ].map(({ label, value, format: fmt }) => (
          <Card key={label} className="bg-white dark:bg-card border-border/60 shadow-sm">
            <CardContent className="p-3 sm:p-4">
              <p className="text-[10px] sm:text-xs text-muted-foreground mb-0.5">{label}</p>
              <p className="text-lg sm:text-xl font-bold">{fmt(value as number)}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters — collapsible on mobile */}
      <Card className="bg-white dark:bg-card border-border/60 shadow-sm">
        <CardContent className="p-3 sm:p-4">
          {/* Mobile: search always visible, rest toggleable */}
          <div className="flex gap-2 items-center mb-2 sm:mb-0">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search description..." className="pl-9 h-9 text-sm"
                value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
            </div>
            <Button variant="outline" size="icon" className="h-9 w-9 flex-shrink-0 sm:hidden" onClick={() => setFiltersOpen(o => !o)}>
              {filtersOpen ? <ChevronUp className="h-4 w-4" /> : <Filter className="h-4 w-4" />}
            </Button>
          </div>

          {/* Extended filters: always visible on sm+, collapsible on mobile */}
          <div className={`${filtersOpen ? "flex" : "hidden"} sm:flex flex-wrap gap-2 sm:gap-3 mt-2 sm:mt-3 items-end`}>
            <div className="w-full sm:w-40">
              <SourceSelect
                value={sourceFilter}
                onValueChange={v => { setSourceFilter(v); setPage(1); }}
                placeholder="All Sources"
                includeAll
                allLabel="All Sources"
              />
            </div>
            <div className="flex items-center gap-2 flex-1 sm:flex-none">
              <Input type="date" className="h-9 text-sm flex-1 sm:w-36" value={startDate} onChange={e => { setStartDate(e.target.value); setPage(1); }} />
              <span className="text-muted-foreground text-sm flex-shrink-0">—</span>
              <Input type="date" className="h-9 text-sm flex-1 sm:w-36" value={endDate} onChange={e => { setEndDate(e.target.value); setPage(1); }} />
            </div>
            {hasFilters && (
              <Button variant="ghost" size="sm" className="h-9 text-muted-foreground text-xs"
                onClick={() => { setSearch(""); setSourceFilter("all"); setStartDate(""); setEndDate(""); setPage(1); }}>
                Clear
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Mobile card list */}
      <div className="sm:hidden space-y-2">
        {isLoading ? Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />) :
          data?.data && data.data.length > 0 ? data.data.map(item => (
            <Card key={item.id} className="bg-white dark:bg-card border-border/60 shadow-sm">
              <CardContent className="p-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${item.sourceColor || "#6366f1"}20` }}>
                    <Wallet className="h-4 w-4" style={{ color: item.sourceColor || "#6366f1" }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{item.description}</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: item.sourceColor || "#6366f1" }} />
                      <span className="text-xs text-muted-foreground">{item.sourceName || "—"}</span>
                      <span className="text-xs text-muted-foreground">· {format(new Date(item.date), "MMM d, yyyy")}</span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-1">
                      {item.isRecurring
                        ? <Badge variant="secondary" className="text-[10px] h-4 px-1.5">Recurring</Badge>
                        : <Badge variant="outline" className="text-[10px] h-4 px-1.5">One-time</Badge>}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <span className="text-sm font-bold text-emerald-600">+{formatCurrency(Number(item.amount))}</span>
                    <div className="flex gap-0.5">
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground" onClick={() => setEditItem(item)}>
                        <Edit className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-rose-500" onClick={() => setDeleteId(item.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )) : (
            <div className="py-12 text-center border-2 border-dashed border-border rounded-xl bg-white dark:bg-card">
              <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-3">
                <Wallet className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-muted-foreground">No income entries found</p>
              <Button size="sm" className="mt-3" onClick={() => setAddOpen(true)}><Plus className="h-4 w-4 mr-1" />Add Income</Button>
            </div>
          )}
      </div>

      {/* Desktop table */}
      <Card className="hidden sm:block bg-white dark:bg-card border-border/60 shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="font-semibold text-xs uppercase tracking-wide text-muted-foreground">Date</TableHead>
              <TableHead className="font-semibold text-xs uppercase tracking-wide text-muted-foreground">Source</TableHead>
              <TableHead className="font-semibold text-xs uppercase tracking-wide text-muted-foreground">Description</TableHead>
              <TableHead className="font-semibold text-xs uppercase tracking-wide text-muted-foreground">Type</TableHead>
              <TableHead className="font-semibold text-xs uppercase tracking-wide text-muted-foreground text-right">Amount</TableHead>
              <TableHead className="font-semibold text-xs uppercase tracking-wide text-muted-foreground w-20">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? Array(8).fill(0).map((_, i) => (
              <TableRow key={i}>{Array(6).fill(0).map((_, j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}</TableRow>
            )) : data?.data && data.data.length > 0 ? data.data.map(item => (
              <TableRow key={item.id} className="hover:bg-muted/20 transition-colors">
                <TableCell className="text-sm font-medium">{format(new Date(item.date), "MMM d, yyyy")}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: item.sourceColor || "#6366f1" }} />
                    <span className="text-sm">{item.sourceName || "—"}</span>
                  </div>
                </TableCell>
                <TableCell className="text-sm max-w-[200px] truncate">{item.description}</TableCell>
                <TableCell>
                  {item.isRecurring ? <Badge variant="secondary" className="text-xs">Recurring</Badge> : <Badge variant="outline" className="text-xs">One-time</Badge>}
                </TableCell>
                <TableCell className="text-right font-bold text-emerald-600">+{formatCurrency(Number(item.amount))}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground" onClick={() => setEditItem(item)}><Edit className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-rose-500" onClick={() => setDeleteId(item.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            )) : (
              <TableRow>
                <TableCell colSpan={6} className="h-40 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center"><Wallet className="h-6 w-6 text-muted-foreground" /></div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">No income entries found</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Add your first income entry to get started</p>
                    </div>
                    <Button size="sm" onClick={() => setAddOpen(true)}><Plus className="h-4 w-4 mr-1" />Add Income</Button>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t bg-muted/10">
            <p className="text-xs text-muted-foreground">Showing {((page-1)*PAGE_SIZE)+1}–{Math.min(page*PAGE_SIZE, data?.total ?? 0)} of {data?.total ?? 0}</p>
            <div className="flex gap-1">
              <Button variant="outline" size="sm" className="h-7 text-xs" disabled={page===1} onClick={() => setPage(p => p-1)}>Prev</Button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i+1).map(p => (
                <Button key={p} variant={p===page ? "default" : "outline"} size="sm" className="h-7 w-7 text-xs p-0" onClick={() => setPage(p)}>{p}</Button>
              ))}
              <Button variant="outline" size="sm" className="h-7 text-xs" disabled={page===totalPages} onClick={() => setPage(p => p+1)}>Next</Button>
            </div>
          </div>
        )}
      </Card>

      {/* Mobile pagination */}
      {totalPages > 1 && (
        <div className="flex sm:hidden items-center justify-between px-1">
          <p className="text-xs text-muted-foreground">{page} / {totalPages} pages</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="h-8 text-xs" disabled={page===1} onClick={() => setPage(p => p-1)}>← Prev</Button>
            <Button variant="outline" size="sm" className="h-8 text-xs" disabled={page===totalPages} onClick={() => setPage(p => p+1)}>Next →</Button>
          </div>
        </div>
      )}

      <AddIncomeModal open={addOpen} onClose={() => setAddOpen(false)} />
      <EditIncomeModal open={!!editItem} onClose={() => setEditItem(null)} income={editItem} />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent className="max-w-[90vw] sm:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Income Entry</AlertDialogTitle>
            <AlertDialogDescription>This will permanently delete this income entry.</AlertDialogDescription>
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
