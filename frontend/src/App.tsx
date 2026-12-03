import { useEffect, useState } from "react";
import { api } from "./api";
import { AblationAndAuditCard } from "./components/AblationAndAuditCard";
import { AccountForensicDrawer } from "./components/AccountForensicDrawer";
import { BurstTimelineCard } from "./components/BurstTimelineCard";
import { ForceGraphCanvas } from "./components/ForceGraphCanvas";
import { TopForensicsBar } from "./components/TopForensicsBar";
import { VideoQueueSidebar } from "./components/VideoQueueSidebar";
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

export function App() {
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [audit, setAudit] = useState<AuditReport | null>(null);
  const [ablation, setAblation] = useState<AblationRow[]>([]);
  const [clusters, setClusters] = useState<ClusterSummary[]>([]);

  const [category, setCategory] = useState<string>("ALL");
  const [videos, setVideos] = useState<VideoSummary[]>([]);
  const [selectedVideoId, setSelectedVideoId] = useState<string>("");

  const [timeline, setTimeline] = useState<BurstBucket[]>([]);
  const [egoGraph, setEgoGraph] = useState<EgoGraphData | null>(null);
  const [burstOnly, setBurstOnly] = useState<boolean>(false);

  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [accountExplain, setAccountExplain] = useState<AccountExplain | null>(null);

  const [textBlindMode, setTextBlindMode] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Initial global metadata load
  useEffect(() => {
    Promise.all([api.health(), api.audit(), api.ablation(), api.clusters()])
      .then(([h, a, ab, cl]) => {
        setHealth(h);
        setAudit(a);
        setAblation(ab);
        setClusters(cl);
      })
      .catch((err) => setError(String(err)));
  }, []);

  // Load filtered video queue
  useEffect(() => {
    api
      .suspiciousVideos(category, 36)
      .then((list) => {
        setVideos(list);
        if (list.length > 0 && !list.some((v) => v.video_id === selectedVideoId)) {
          setSelectedVideoId(list[0].video_id);
        }
      })
      .catch((err) => setError(String(err)));
  }, [category, selectedVideoId]);

  // Load selected video timeline & ego-graph
  useEffect(() => {
    if (!selectedVideoId) return;
    Promise.all([
      api.burstTimeline(selectedVideoId),
      api.egoGraph(selectedVideoId, burstOnly, 0.0),
    ])
      .then(([tl, eg]) => {
        setTimeline(tl);
        setEgoGraph(eg);

        // Auto-select most interesting account node on the graph (buzzer first, else loyal_fan)
        const targetNode =
          eg.nodes.find((n) => n.kind === "buzzer") ??
          eg.nodes.find((n) => n.kind === "loyal_fan") ??
          eg.nodes.find((n) => n.kind !== "video");
        if (targetNode) {
          setSelectedAccountId(targetNode.id);
        }
      })
      .catch((err) => setError(String(err)));
  }, [selectedVideoId, burstOnly]);

  // Load account TreeSHAP explanation
  useEffect(() => {
    if (!selectedAccountId || !selectedAccountId.startsWith("ACC_")) return;
    api
      .accountExplain(selectedAccountId)
      .then(setAccountExplain)
      .catch((err) => setError(String(err)));
  }, [selectedAccountId]);

  const currentVideo = videos.find((v) => v.video_id === selectedVideoId) ?? null;

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100">
      <TopForensicsBar
        health={health}
        textBlindMode={textBlindMode}
        onToggleTextBlind={() => setTextBlindMode((prev) => !prev)}
      />

      <main className="mx-auto max-w-[1600px] space-y-4 px-4 py-4">
        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            API Error: {error}
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <VideoQueueSidebar
              videos={videos}
              selectedVideoId={selectedVideoId}
              category={category}
              onCategoryChange={setCategory}
              onSelectVideo={setSelectedVideoId}
            />
          </div>

          <div className="space-y-4 lg:col-span-6">
            <BurstTimelineCard
              video={currentVideo}
              buckets={timeline}
              burstOnly={burstOnly}
              onToggleBurstOnly={() => setBurstOnly((prev) => !prev)}
            />
            <ForceGraphCanvas
              data={egoGraph}
              selectedAccountId={selectedAccountId}
              onSelectAccount={setSelectedAccountId}
            />
          </div>

          <div className="lg:col-span-3">
            <AccountForensicDrawer
              account={accountExplain}
              textBlindMode={textBlindMode}
            />
          </div>
        </div>

        <AblationAndAuditCard ablation={ablation} clusters={clusters} audit={audit} />
      </main>
    </div>
  );
}

export default App;
