import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIncome, useSources } from "@/lib/hooks";
import { useCurrency } from "@/lib/currency";
import { format } from "date-fns";
import { Search, ArrowUpRight, Filter, Download, Calendar } from "lucide-react";

const PAGE_SIZE = 25;

export default function Transactions() {
  const { formatCurrency } = useCurrency();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const { data: sources } = useSources();
  const { data, isLoading } = useIncome({
    page, limit: PAGE_SIZE,
    search: search || undefined,
    sourceId: sourceFilter !== "all" ? Number(sourceFilter) : null,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });

  const filtered = data?.data?.filter(item => {
    if (typeFilter === "recurring") return item.isRecurring;
    if (typeFilter === "onetime") return !item.isRecurring;
    return true;
  }) ?? [];

  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 1;

  const handleExport = () => {
    const csv = ["Date,Source,Description,Type,Amount",
      ...(data?.data ?? []).map(r => `${r.date},${r.sourceName || ""},${r.description},${r.isRecurring ? "Recurring" : "One-time"},${r.amount}`)
    ].join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "transactions.csv"; a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Transactions</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Complete history of all your income transactions</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExport}>
          <Download className="h-4 w-4 mr-1.5" />Export CSV
        </Button>
      </div>

      {/* Filters */}
      <Card className="bg-white dark:bg-card border-border/60 shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-3">
            <div className="flex-1 min-w-[160px] relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search transactions..." className="pl-9 h-9" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
            </div>
            <Select value={sourceFilter} onValueChange={v => { setSourceFilter(v); setPage(1); }}>
              <SelectTrigger className="w-36 h-9"><SelectValue placeholder="Source" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                {sources?.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={v => { setTypeFilter(v); setPage(1); }}>
              <SelectTrigger className="w-32 h-9"><SelectValue placeholder="Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="recurring">Recurring</SelectItem>
                <SelectItem value="onetime">One-time</SelectItem>
              </SelectContent>
            </Select>
            <Input type="date" className="h-9 w-36" value={startDate} onChange={e => { setStartDate(e.target.value); setPage(1); }} />
            <Input type="date" className="h-9 w-36" value={endDate} onChange={e => { setEndDate(e.target.value); setPage(1); }} />
          </div>
        </CardContent>
      </Card>

      {/* Transaction List */}
      <Card className="bg-white dark:bg-card border-border/60 shadow-sm">
        <div className="divide-y divide-border">
          {isLoading ? (
            Array(8).fill(0).map((_, i) => (
              <div key={i} className="flex items-center gap-4 p-4">
                <Skeleton className="w-10 h-10 rounded-xl flex-shrink-0" />
                <div className="flex-1 space-y-1.5"><Skeleton className="h-4 w-48" /><Skeleton className="h-3 w-32" /></div>
                <Skeleton className="h-5 w-20" />
              </div>
            ))
          ) : filtered.length > 0 ? (
            filtered.map(item => (
              <div key={item.id} className="flex items-center gap-4 p-4 hover:bg-muted/20 transition-colors">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: `${item.sourceColor || "#6366f1"}20` }}>
                  <ArrowUpRight className="h-4 w-4" style={{ color: item.sourceColor || "#6366f1" }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium truncate">{item.description}</p>
                    {item.isRecurring && <Badge variant="secondary" className="text-[10px] h-4 px-1.5">Recurring</Badge>}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                    <span>{item.sourceName || "Unknown Source"}</span>
                    <span>·</span>
                    <Calendar className="h-3 w-3" />
                    <span>{format(new Date(item.date), "MMM d, yyyy")}</span>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-bold text-emerald-600">+{formatCurrency(Number(item.amount))}</p>
                </div>
              </div>
            ))
          ) : (
            <div className="py-20 text-center">
              <p className="text-muted-foreground text-sm">No transactions found</p>
              <p className="text-xs text-muted-foreground mt-1">Try adjusting your filters</p>
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t bg-muted/10">
            <p className="text-xs text-muted-foreground">Page {page} of {totalPages} · {data?.total} total</p>
            <div className="flex gap-1">
              <Button variant="outline" size="sm" className="h-7 text-xs" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</Button>
              <Button variant="outline" size="sm" className="h-7 text-xs" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
