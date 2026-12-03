from __future__ import annotations

from typing import Any

from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str
    privacy_mode: str
    videos: int
    accounts: int
    clusters: int
    edges: int
    duckdb_size_mb: float
    audit_verdict: str


class VideoSummary(BaseModel):
    video_id: str
    title: str
    channel_name: str
    category: str
    wave: str
    wave_key: str
    is_attacked: bool
    is_loyal_fan_control: bool
    published_at: str
    total_comments: int
    suspicious_accounts: int
    max_burst_z: float
    peak_bucket_idx: int
    primary_cluster_id: str
    risk_score: float


class BurstBucket(BaseModel):
    video_id: str
    bucket_idx: int
    bucket_label: str
    organic_count: int
    loyal_fan_count: int
    suspicious_count: int
    total_count: int
    burst_z_score: float
    is_attack_window: bool


class GraphNode(BaseModel):
    id: str
    kind: str  # 'video' | 'buzzer' | 'loyal_fan' | 'organic'
    label: str
    xgb_prob: float
    graphsage_prob: float
    text_only_prob: float
    cluster_id: str | None = None
    k_core: int = 0
    hch: float = 0.0
    fraudar: float = 0.0
    in_burst: bool = False


class GraphLink(BaseModel):
    source: str
    target: str
    edge_type: str  # 'comments_on' | 'replies_to' | 'co_comments_with'
    weight: float
    latency_sec: float
    in_burst_window: bool


class EgoGraphResponse(BaseModel):
    video: VideoSummary
    nodes: list[GraphNode]
    links: list[GraphLink]
    summary: dict[str, Any]


class ShapFeatureItem(BaseModel):
    feature: str
    label: str
    value: float
    shap_value: float


class AccountExplainResponse(BaseModel):
    account_hash: str
    persona: str
    wave_split: str
    xgb_prob: float
    graphsage_prob: float
    text_only_prob: float
    is_flagged: bool
    cluster_id: str | None
    burst_z_max: float
    temporal_entropy_ht: float
    early_arrival_hr: float
    burst_participation_ratio: float
    reply_latency_median_s: float
    in_cluster_reply_ratio: float
    reply_pagerank: float
    co_weighted_degree: float
    k_core_number: int
    clustering_coef: float
    cross_channel_entropy_hch: float
    fraudar_score: float
    account_age_days: int
    video_upload_count: int
    text_3gram_sim: float
    sample_comment: str
    shap_contributions: list[ShapFeatureItem]
    connected_videos: list[str]


class ClusterSummary(BaseModel):
    cluster_id: str
    label: str
    category_focus: str
    member_count: int
    targeted_videos: int
    mean_hch: float
    mean_k_core: float
    mean_reply_latency_s: float
    mean_xgb_prob: float
    avg_account_age_days: float


class AblationRow(BaseModel):
    model_name: str
    feature_mode: str
    roc_auc: float
    pr_auc: float
    f1_score: float
    loyal_fan_fpr: float
    notes: str
