import { AlertTriangle, ShieldCheck, Video } from "lucide-react";
import type { VideoSummary } from "../types";

interface Props {
  videos: VideoSummary[];
  selectedVideoId: string;
  category: string;
  onCategoryChange: (cat: string) => void;
  onSelectVideo: (vid: string) => void;
}

const CATEGORIES = ["ALL", "berita", "podcast", "gadget", "finance"];

export function VideoQueueSidebar({
  videos,
  selectedVideoId,
  category,
  onCategoryChange,
  onSelectVideo,
}: Props) {
  return (
    <aside className="flex flex-col rounded-xl border border-slate-800/90 bg-[#111827]/90">
      <div className="border-b border-slate-800 px-3.5 py-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-200 uppercase">
            <Video className="h-3.5 w-3.5 text-cyan-400" />
            Target Video Queue
          </h2>
          <span className="font-mono text-[11px] text-slate-400">{videos.length} items</span>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onCategoryChange(cat)}
              className={`rounded-md px-2 py-1 text-[11px] font-medium capitalize transition ${
                category === cat
                  ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/40"
                  : "bg-slate-800/70 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="max-h-[540px] space-y-1.5 overflow-y-auto p-2.5">
        {videos.map((v) => {
          const active = v.video_id === selectedVideoId;
          return (
            <button
              key={v.video_id}
              type="button"
              onClick={() => onSelectVideo(v.video_id)}
              className={`w-full rounded-lg border p-2.5 text-left transition ${
                active
                  ? "border-cyan-500/60 bg-cyan-500/10 shadow-[0_0_0_1px_rgba(34,211,238,0.2)]"
                  : "border-slate-800/80 bg-slate-900/50 hover:border-slate-700 hover:bg-slate-800/50"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-[11px] font-medium text-cyan-300">
                  {v.video_id}
                </span>

                {v.is_loyal_fan_control ? (
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                    <ShieldCheck className="h-3 w-3" />
                    LOYAL FAN CTRL
                  </span>
                ) : v.is_attacked ? (
                  <span className="inline-flex items-center gap-1 rounded bg-rose-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-300">
                    <AlertTriangle className="h-3 w-3" />
                    {v.primary_cluster_id}
                  </span>
                ) : (
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                    ORGANIC
                  </span>
                )}
              </div>

              <p className="mt-1 line-clamp-2 text-xs font-medium text-slate-200">
                {v.title}
              </p>

              <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-slate-400">
                <span>
                  {v.channel_name} · {v.category}
                </span>
                <span className={v.wave_key === "test" ? "text-amber-300" : "text-slate-500"}>
                  {v.wave_key === "test" ? "Wave 1" : "Wave 0"}
                </span>
              </div>

              <div className="mt-1.5 flex items-center justify-between font-mono text-[10px]">
                <span className="text-slate-400">
                  Burst Z:{" "}
                  <strong className={v.max_burst_z >= 2.2 ? "text-rose-400" : "text-slate-200"}>
                    {v.max_burst_z.toFixed(2)}σ
                  </strong>
                </span>
                <span className="text-slate-400">
                  Flagged:{" "}
                  <strong className={v.suspicious_accounts > 0 ? "text-rose-400" : "text-emerald-400"}>
                    {v.suspicious_accounts}
                  </strong>
                  /{v.total_comments}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
