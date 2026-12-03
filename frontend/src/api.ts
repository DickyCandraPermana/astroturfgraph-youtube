import type {
  AblationRow,
  AccountExplain,
  AuditReport,
  BurstBucket,
  ClusterSummary,
  EgoGraphData,
  HealthInfo,
  VideoSummary,
} from "./types";

const BASE = (import.meta.env.VITE_API_BASE as string | undefined) || "";

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} on ${path}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () => fetchJson<HealthInfo>("/api/v1/health"),
  audit: () => fetchJson<AuditReport>("/api/v1/audit"),
  suspiciousVideos: (category = "ALL", limit = 36) =>
    fetchJson<VideoSummary[]>(
      `/api/v1/videos/suspicious?category=${encodeURIComponent(category)}&limit=${limit}`
    ),
  burstTimeline: (videoId: string) =>
    fetchJson<BurstBucket[]>(`/api/v1/videos/${encodeURIComponent(videoId)}/burst-timeline`),
  egoGraph: (videoId: string, burstOnly = false, minProb = 0.0) =>
    fetchJson<EgoGraphData>(
      `/api/v1/ego-graph?video_id=${encodeURIComponent(videoId)}&burst_only=${burstOnly}&min_prob=${minProb}`
    ),
  accountExplain: (accountHash: string) =>
    fetchJson<AccountExplain>(`/api/v1/accounts/${encodeURIComponent(accountHash)}/explain`),
  clusters: () => fetchJson<ClusterSummary[]>("/api/v1/clusters"),
  ablation: () => fetchJson<AblationRow[]>("/api/v1/ablation"),
};
