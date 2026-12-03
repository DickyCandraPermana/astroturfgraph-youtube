export interface HealthInfo {
  status: string;
  privacy_mode: string;
  videos: number;
  accounts: number;
  clusters: number;
  edges: number;
  duckdb_size_mb: number;
  audit_verdict: string;
}

export interface AuditCheck {
  id: string;
  label: string;
  passed: boolean;
  observed: unknown;
  threshold: string;
}

export interface AuditReport {
  project: string;
  generated_at: string;
  verdict: string;
  score: string;
  privacy_guarantee: string;
  corpus_summary: {
    total_videos: number;
    wave0_train_accounts: number;
    wave1_test_accounts: number;
    total_edges: number;
    duckdb_size_mb: number;
  };
  checks: AuditCheck[];
  academic_caveat: string;
  vps_suitability: string;
}

export interface VideoSummary {
  video_id: string;
  title: string;
  channel_name: string;
  category: string;
  wave: string;
  wave_key: string;
  is_attacked: boolean;
  is_loyal_fan_control: boolean;
  published_at: string;
  total_comments: number;
  suspicious_accounts: number;
  max_burst_z: number;
  peak_bucket_idx: number;
  primary_cluster_id: string;
  risk_score: number;
}

export interface BurstBucket {
  video_id: string;
  bucket_idx: number;
  bucket_label: string;
  organic_count: number;
  loyal_fan_count: number;
  suspicious_count: number;
  total_count: number;
  burst_z_score: floatOrNumber;
  is_attack_window: boolean;
}

type floatOrNumber = number;

export interface GraphNode {
  id: string;
  kind: "video" | "buzzer" | "loyal_fan" | "organic";
  label: string;
  xgb_prob: number;
  graphsage_prob: number;
  text_only_prob: number;
  cluster_id: string | null;
  k_core: number;
  hch: number;
  fraudar: number;
  in_burst: boolean;
}

export interface GraphLink {
  source: string;
  target: string;
  edge_type: "comments_on" | "replies_to" | "co_comments_with";
  weight: number;
  latency_sec: number;
  in_burst_window: boolean;
}

export interface EgoGraphData {
  video: VideoSummary;
  nodes: GraphNode[];
  links: GraphLink[];
  summary: {
    total_nodes: number;
    buzzer_nodes: number;
    loyal_fan_nodes: number;
    organic_nodes: number;
    reply_chain_edges: number;
    co_comment_edges: number;
  };
}

export interface ShapFeatureItem {
  feature: string;
  label: string;
  value: number;
  shap_value: number;
}

export interface AccountExplain {
  account_hash: string;
  persona: string;
  wave_split: string;
  xgb_prob: number;
  graphsage_prob: number;
  text_only_prob: number;
  is_flagged: boolean;
  cluster_id: string | null;
  burst_z_max: number;
  temporal_entropy_ht: number;
  early_arrival_hr: number;
  burst_participation_ratio: number;
  reply_latency_median_s: number;
  in_cluster_reply_ratio: number;
  reply_pagerank: number;
  co_weighted_degree: number;
  k_core_number: number;
  clustering_coef: number;
  cross_channel_entropy_hch: number;
  fraudar_score: number;
  account_age_days: number;
  video_upload_count: number;
  text_3gram_sim: number;
  sample_comment: string;
  shap_contributions: ShapFeatureItem[];
  connected_videos: string[];
}

export interface ClusterSummary {
  cluster_id: string;
  label: string;
  category_focus: string;
  member_count: number;
  targeted_videos: number;
  mean_hch: number;
  mean_k_core: number;
  mean_reply_latency_s: number;
  mean_xgb_prob: number;
  avg_account_age_days: number;
}

export interface AblationRow {
  model_name: string;
  feature_mode: string;
  roc_auc: number;
  pr_auc: number;
  f1_score: number;
  loyal_fan_fpr: number;
  notes: string;
}
