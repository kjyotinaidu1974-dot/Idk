import { Progress } from "@/components/ui/progress";

export function ScoreMeter({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-xs font-semibold">
        <span className="text-muted-foreground">{label}</span>
        <span className="text-foreground">{value}/10</span>
      </div>
      <Progress value={value * 10} className="h-2" />
    </div>
  );
}

export function StatPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-muted/60 px-3 py-2">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="font-display text-sm font-bold text-foreground">{value}</p>
    </div>
  );
}
