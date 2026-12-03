import { Activity, Filter } from "lucide-react";
import type { BurstBucket, VideoSummary } from "../types";

interface Props {
  video: VideoSummary | null;
  buckets: BurstBucket[];
  burstOnly: boolean;
  onToggleBurstOnly: () => void;
}

export function BurstTimelineCard({ video, buckets, burstOnly, onToggleBurstOnly }: Props) {
  const maxTotal = Math.max(8, ...buckets.map((b) => b.total_count));

  return (
    <section className="rounded-xl border border-slate-800/90 bg-[#111827]/90 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-200 uppercase">
            <Activity className="h-3.5 w-3.5 text-rose-400" />
            Temporal Burstiness Timeline (15-Min Buckets · 0–6h Post-Upload)
          </h3>
          {video && (
            <p className="mt-0.5 text-[11px] text-slate-400">
              {video.is_loyal_fan_control
                ? "Control Case: Early <15m spike belongs to Loyal 1-Channel Fans (H_ch ≈ 0) — 0 false buzzer flags."
                : video.is_attacked
                ? `Lockstep attack spike detected (max ${video.max_burst_z.toFixed(2)}σ above baseline).`
                : "Normal organic arrival curve across 6-hour observation window."}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleBurstOnly}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
            burstOnly
              ? "border-rose-500/50 bg-rose-500/15 text-rose-200"
              : "border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-800"
          }`}
        >
          <Filter className="h-3.5 w-3.5" />
          {burstOnly ? "Burst Window Filter: ON" : "Isolate Attack Burst"}
        </button>
      </div>

      <div className="mt-3">
        <div className="flex h-32 items-end gap-1 rounded-lg border border-slate-800/80 bg-[#090D16] px-2.5 pt-4 pb-2">
          {buckets.map((b) => {
            const orgH = (b.organic_count / maxTotal) * 100;
            const fanH = (b.loyal_fan_count / maxTotal) * 100;
            const buzzH = (b.suspicious_count / maxTotal) * 100;
            return (
              <div
                key={b.bucket_idx}
                title={`${b.bucket_label} | Total: ${b.total_count} (Organic: ${b.organic_count}, Loyal Fans: ${b.loyal_fan_count}, Syndicate: ${b.suspicious_count}) | Z = ${b.burst_z_score}`}
                className={`group relative flex h-full flex-1 flex-col justify-end rounded-sm transition ${
                  b.is_attack_window ? "bg-rose-500/10 ring-1 ring-rose-500/40" : ""
                }`}
              >
                <div className="flex w-full flex-col justify-end gap-[1px]">
                  {buzzH > 0 && (
                    <div
                      style={{ height: `${Math.max(4, buzzH)}%` }}
                      className="w-full rounded-t-[2px] bg-rose-500"
                    />
                  )}
                  {fanH > 0 && (
                    <div
                      style={{ height: `${Math.max(4, fanH)}%` }}
                      className="w-full bg-emerald-500"
                    />
                  )}
                  {orgH > 0 && (
                    <div
                      style={{ height: `${Math.max(3, orgH)}%` }}
                      className="w-full rounded-b-[2px] bg-slate-600/80"
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-slate-500">
          <span>0m (Upload)</span>
          <span>90m</span>
          <span>180m</span>
          <span>270m</span>
          <span>360m</span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> Buzzer Burst
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Loyal 1-Channel Fan
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-600" /> Organic Comments
          </span>
        </div>
      </div>
    </section>
  );
}
