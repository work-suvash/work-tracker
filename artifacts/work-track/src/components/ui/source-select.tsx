import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import AddSourceModal from "@/components/modals/add-source-modal";
import { useSources } from "@/lib/hooks";
import { Plus } from "lucide-react";

interface Props {
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  includeAll?: boolean;
  allLabel?: string;
}

export default function SourceSelect({ value, onValueChange, placeholder = "Select source", includeAll = false, allLabel = "All Sources" }: Props) {
  const { data: sources } = useSources();
  const [addSourceOpen, setAddSourceOpen] = useState(false);

  const handleChange = (v: string) => {
    if (v === "__add_source__") {
      setAddSourceOpen(true);
      return;
    }
    onValueChange(v);
  };

  return (
    <>
      <Select value={value} onValueChange={handleChange}>
        <SelectTrigger>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {includeAll && (
            <SelectItem value="all">{allLabel}</SelectItem>
          )}
          {sources?.map(s => (
            <SelectItem key={s.id} value={String(s.id)}>
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} />
                {s.name}
              </div>
            </SelectItem>
          ))}
          <SelectItem value="__add_source__" className="text-primary font-medium border-t border-border/60 mt-1 pt-1">
            <div className="flex items-center gap-2">
              <Plus className="w-3.5 h-3.5" />
              Add Source
            </div>
          </SelectItem>
        </SelectContent>
      </Select>

      <AddSourceModal
        open={addSourceOpen}
        onClose={() => setAddSourceOpen(false)}
      />
    </>
  );
}
