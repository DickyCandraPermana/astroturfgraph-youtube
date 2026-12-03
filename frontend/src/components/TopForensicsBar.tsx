import { Eye, EyeOff, Lock, Network, ShieldCheck } from "lucide-react";
import type { HealthInfo } from "../types";

interface Props {
  health: HealthInfo | null;
  textBlindMode: boolean;
  onToggleTextBlind: () => void;
}

export function TopForensicsBar({ health, textBlindMode, onToggleTextBlind }: Props) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#090D16]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
            <Network className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-semibold tracking-tight text-slate-100">
                AstroturfGraph
              </h1>
              <span className="rounded border border-slate-700 bg-slate-800/70 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                TEMPORAL HETEROGNN
              </span>
            </div>
            <p className="text-xs text-slate-400">
              YouTube Buzzer &amp; Reply-Farm Forensics — Text-Blind Inductive Audit
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {health && (
            <div className="hidden items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5 font-mono text-[11px] text-slate-400 xl:flex">
              <span>{health.videos} videos</span>
              <span className="text-slate-700">|</span>
              <span>{health.accounts} ACC_* hashes</span>
              <span className="text-slate-700">|</span>
              <span>{health.edges.toLocaleString()} graph edges</span>
              <span className="text-slate-700">|</span>
              <span className="text-cyan-400">{health.duckdb_size_mb} MB DuckDB</span>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleTextBlind}
            title="Toggle Text-Blind Mode to mask raw comments and prove detection relies 0% on text n-grams"
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              textBlindMode
                ? "border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/20"
                : "border-slate-700 bg-slate-800/80 text-slate-300 hover:bg-slate-800"
            }`}
          >
            {textBlindMode ? <EyeOff className="h-3.5 w-3.5 text-amber-400" /> : <Eye className="h-3.5 w-3.5 text-cyan-400" />}
            <span>Text-Blind Mode: {textBlindMode ? "ON (0% Text)" : "Inspect Text"}</span>
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 font-mono text-[11px] font-medium text-emerald-300">
            <Lock className="h-3.5 w-3.5" />
            ZERO PII · SALTED SHA-256
          </span>

          {health && (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-cyan-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              AUDIT {health.audit_verdict}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
