import { CheckCircle2, Cpu, Layers, ShieldCheck, XCircle } from "lucide-react";
import type { AblationRow, AuditReport, ClusterSummary } from "../types";

interface Props {
  ablation: AblationRow[];
  clusters: ClusterSummary[];
  audit: AuditReport | null;
}

export function AblationAndAuditCard({ ablation, clusters, audit }: Props) {
  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {/* Ablation Proof */}
      <section className="rounded-xl border border-slate-800/90 bg-[#111827]/90 p-4 lg:col-span-5">
        <h3 className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-200 uppercase">
          <Cpu className="h-3.5 w-3.5 text-cyan-400" />
          Wave-1 Inductive Ablation (Text-Only vs Text-Blind Graph)
        </h3>
        <p className="mt-1 text-xs text-slate-400">
          Evaluated strictly on unseen Wave-1 videos &amp; accounts. AI-paraphrasing defeats Text-Only baselines, while Graph/Temporal ML preserves 0% Loyal-Fan false alarms.
        </p>

        <div className="mt-3 space-y-2.5">
          {ablation.map((row) => {
            const isTextOnly = row.model_name.includes("Text-Only");
            return (
              <div
                key={row.model_name}
                className="rounded-lg border border-slate-800 bg-[#090D16] p-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-200">{row.model_name}</span>
                  <span
                    className={`font-mono text-xs font-bold ${
                      isTextOnly ? "text-amber-400" : "text-emerald-400"
                    }`}
                  >
                    AUC {row.roc_auc.toFixed(4)}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    style={{ width: `${Math.round(row.roc_auc * 100)}%` }}
                    className={`h-full rounded-full ${isTextOnly ? "bg-amber-500" : "bg-cyan-400"}`}
                  />
                </div>
                <div className="mt-1.5 flex flex-wrap justify-between font-mono text-[10px] text-slate-400">
                  <span>PR-AUC: {row.pr_auc.toFixed(4)}</span>
                  <span>F1: {row.f1_score.toFixed(4)}</span>
                  <span className={row.loyal_fan_fpr > 0.05 ? "text-rose-400" : "text-emerald-400"}>
                    Loyal-Fan FPR: {(row.loyal_fan_fpr * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Syndicate Ring Directory */}
      <section className="rounded-xl border border-slate-800/90 bg-[#111827]/90 p-4 lg:col-span-3">
        <h3 className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-200 uppercase">
          <Layers className="h-3.5 w-3.5 text-rose-400" />
          Detected Buzzer Syndicates
        </h3>
        <div className="mt-3 space-y-2.5">
          {clusters.map((c) => (
            <div
              key={c.cluster_id}
              className="rounded-lg border border-slate-800 bg-[#090D16] p-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-rose-400">
                  {c.cluster_id}
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  {c.member_count} ACC_* · {c.targeted_videos} videos
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-200">{c.label}</p>
              <div className="mt-1.5 grid grid-cols-2 gap-1 font-mono text-[10px] text-slate-400">
                <span>Mean H_ch: {c.mean_hch.toFixed(2)}</span>
                <span>k-Core: {c.mean_k_core.toFixed(1)}</span>
                <span>Reply Lat: {c.mean_reply_latency_s.toFixed(0)}s</span>
                <span>Avg Age: {c.avg_account_age_days.toFixed(0)}d</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Automated Audit */}
      <section className="rounded-xl border border-slate-800/90 bg-[#111827]/90 p-4 lg:col-span-4">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-200 uppercase">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Automated TA &amp; VPS Audit
          </h3>
          {audit && (
            <span className="rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
              {audit.verdict} ({audit.score})
            </span>
          )}
        </div>

        {audit && (
          <>
            <div className="mt-3 space-y-1.5">
              {audit.checks.map((chk) => (
                <div
                  key={chk.id}
                  className="flex items-start gap-2 rounded-lg border border-slate-800/80 bg-[#090D16] px-2.5 py-2 text-[11px]"
                >
                  {chk.passed ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  ) : (
                    <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-slate-200">{chk.label}</div>
                    <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                      Observed:{" "}
                      <span className="text-cyan-300">
                        {typeof chk.observed === "object"
                          ? JSON.stringify(chk.observed)
                          : String(chk.observed)}
                      </span>{" "}
                      (Threshold {chk.threshold})
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/5 p-2.5 text-[11px] leading-relaxed text-amber-200/90">
              <strong className="font-semibold text-amber-300">Academic Scope Note:</strong>{" "}
              {audit.academic_caveat}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
