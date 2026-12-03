import { EyeOff, Fingerprint, MessageSquareQuote, ShieldAlert, UserCheck } from "lucide-react";
import type { AccountExplain } from "../types";

interface Props {
  account: AccountExplain | null;
  textBlindMode: boolean;
}

export function AccountForensicDrawer({ account, textBlindMode }: Props) {
  if (!account) {
    return (
      <aside className="flex h-full min-h-[400px] items-center justify-center rounded-xl border border-slate-800/90 bg-[#111827]/90 p-6 text-center">
        <div>
          <Fingerprint className="mx-auto h-8 w-8 text-slate-600" />
          <p className="mt-2 text-xs text-slate-400">
            Klik node akun <code className="text-cyan-300">ACC_*</code> pada graf untuk membedah bukti TreeSHAP non-teks.
          </p>
        </div>
      </aside>
    );
  }

  const maxShapAbs = Math.max(
    0.5,
    ...account.shap_contributions.map((s) => Math.abs(s.shap_value))
  );

  return (
    <aside className="flex flex-col rounded-xl border border-slate-800/90 bg-[#111827]/90 p-3.5">
      <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <span className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
            Hashed Account Forensics
          </span>
          <h3 className="mt-0.5 font-mono text-sm font-semibold text-slate-100">
            {account.account_hash}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300">
              {account.wave_split === "test" ? "Wave-1 Unseen" : "Wave-0 Train"}
            </span>
            {account.cluster_id && (
              <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-rose-300">
                {account.cluster_id}
              </span>
            )}
          </div>
        </div>

        {account.is_flagged ? (
          <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/15 px-2 py-1 font-mono text-[11px] font-semibold text-rose-300">
            <ShieldAlert className="h-3.5 w-3.5" />
            BUZZER RISK
          </span>
        ) : account.persona === "loyal_fan" ? (
          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 font-mono text-[11px] font-semibold text-emerald-300">
            <UserCheck className="h-3.5 w-3.5" />
            LOYAL FAN
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2 py-1 font-mono text-[11px] text-slate-300">
            ORGANIC
          </span>
        )}
      </div>

      {/* Dual-Track Score vs Text-Only Proof */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2">
          <div className="text-[10px] text-slate-400">XGBoost Blind</div>
          <div
            className={`mt-0.5 font-mono text-sm font-bold ${
              account.xgb_prob >= 0.5 ? "text-rose-400" : "text-emerald-400"
            }`}
          >
            {(account.xgb_prob * 100).toFixed(1)}%
          </div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2">
          <div className="text-[10px] text-slate-400">GraphSAGE</div>
          <div
            className={`mt-0.5 font-mono text-sm font-bold ${
              account.graphsage_prob >= 0.55 ? "text-rose-400" : "text-emerald-400"
            }`}
          >
            {(account.graphsage_prob * 100).toFixed(1)}%
          </div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-[#090D16] p-2">
          <div className="text-[10px] text-slate-400">Text-Only Fail</div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-amber-300">
            {(account.text_only_prob * 100).toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Key Graph & Temporal Pills */}
      <div className="mt-3 grid grid-cols-2 gap-1.5 font-mono text-[11px]">
        <div className="flex justify-between rounded bg-slate-900/80 px-2 py-1">
          <span className="text-slate-400">H_ch (Cross-Ch)</span>
          <strong className="text-slate-100">{account.cross_channel_entropy_hch.toFixed(2)}</strong>
        </div>
        <div className="flex justify-between rounded bg-slate-900/80 px-2 py-1">
          <span className="text-slate-400">Graph k-Core</span>
          <strong className="text-slate-100">{account.k_core_number}</strong>
        </div>
        <div className="flex justify-between rounded bg-slate-900/80 px-2 py-1">
          <span className="text-slate-400">FRAUDAR</span>
          <strong className="text-slate-100">{account.fraudar_score.toFixed(2)}</strong>
        </div>
        <div className="flex justify-between rounded bg-slate-900/80 px-2 py-1">
          <span className="text-slate-400">Reply Lat</span>
          <strong className="text-slate-100">
            {account.reply_latency_median_s >= 3500
              ? "none"
              : `${account.reply_latency_median_s.toFixed(0)}s`}
          </strong>
        </div>
        <div className="flex justify-between rounded bg-slate-900/80 px-2 py-1">
          <span className="text-slate-400">Account Age</span>
          <strong className="text-slate-100">{account.account_age_days}d</strong>
        </div>
        <div className="flex justify-between rounded bg-slate-900/80 px-2 py-1">
          <span className="text-slate-400">Early Arrival</span>
          <strong className="text-slate-100">{(account.early_arrival_hr * 60).toFixed(0)}m</strong>
        </div>
      </div>

      {/* Exact Non-Text TreeSHAP Breakdown */}
      <div className="mt-3.5">
        <h4 className="text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
          Exact Non-Text TreeSHAP Drivers (Top 6)
        </h4>
        <div className="mt-2 space-y-2">
          {account.shap_contributions.slice(0, 6).map((item) => {
            const pct = Math.min(100, (Math.abs(item.shap_value) / maxShapAbs) * 100);
            const positive = item.shap_value >= 0;
            return (
              <div key={item.feature} className="text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">
                    {item.label}{" "}
                    <span className="font-mono text-[10px] text-slate-500">
                      ({item.value})
                    </span>
                  </span>
                  <span
                    className={`font-mono text-[10px] font-semibold ${
                      positive ? "text-rose-400" : "text-emerald-400"
                    }`}
                  >
                    {positive ? "+" : ""}
                    {item.shap_value.toFixed(2)}
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    style={{ width: `${pct}%` }}
                    className={`h-full rounded-full ${positive ? "bg-rose-500" : "bg-emerald-500"}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Paraphrased Comment Proof Box */}
      <div className="mt-4 rounded-lg border border-slate-800 bg-[#090D16] p-2.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="flex items-center gap-1.5 font-medium text-slate-300">
            <MessageSquareQuote className="h-3.5 w-3.5 text-amber-400" />
            Sample AI-Paraphrased Comment
          </span>
          <span className="font-mono text-[10px] text-slate-500">
            3-gram sim: {(account.text_3gram_sim * 100).toFixed(0)}%
          </span>
        </div>

        <p
          className={`mt-1.5 text-xs leading-relaxed text-slate-300 transition ${
            textBlindMode ? "select-none blur-[5px]" : ""
          }`}
        >
          “{account.sample_comment}”
        </p>

        {textBlindMode && (
          <div className="mt-1.5 flex items-center gap-1 font-mono text-[10px] text-amber-300">
            <EyeOff className="h-3 w-3" />
            Masked by Text-Blind Mode — Graph &amp; Temporal features alone produced verdict.
          </div>
        )}
      </div>
    </aside>
  );
}
