from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from backend.schemas import (
    AblationRow,
    AccountExplainResponse,
    BurstBucket,
    ClusterSummary,
    EgoGraphResponse,
    HealthResponse,
    VideoSummary,
)
from backend.services.graph_store import (
    get_account_explain,
    get_audit_report,
    get_ego_graph,
    get_health,
    get_video_burst_timeline,
    get_video_by_id,
    list_ablation_metrics,
    list_clusters,
    list_suspicious_videos,
)

ROOT_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIST = ROOT_DIR / "frontend" / "dist"

app = FastAPI(
    title="AstroturfGraph — YouTube Buzzer & Reply-Farm Forensics API",
    version="1.0.0",
    description="Text-Blind & Zero-PII Coordinated Inauthentic Behavior forensics API backed by DuckDB.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:8000",
        "https://astroturfgraph.thearinazs.my.id",
    ],
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["*"],
)


@app.get("/api/v1/health", response_model=HealthResponse)
def health() -> dict:
    return get_health()


@app.get("/api/v1/audit")
def audit() -> dict:
    return get_audit_report()


@app.get("/api/v1/videos/suspicious", response_model=list[VideoSummary])
def suspicious_videos(
    category: str = Query("ALL"),
    limit: int = Query(36, ge=1, le=100),
) -> list[dict]:
    return list_suspicious_videos(category=category, limit=limit)


@app.get("/api/v1/videos/{video_id}/burst-timeline", response_model=list[BurstBucket])
def video_burst_timeline(video_id: str) -> list[dict]:
    if not get_video_by_id(video_id):
        raise HTTPException(status_code=404, detail=f"Video {video_id} not found")
    return get_video_burst_timeline(video_id)


@app.get("/api/v1/ego-graph", response_model=EgoGraphResponse)
def ego_graph(
    video_id: str = Query(...),
    min_prob: float = Query(0.0, ge=0.0, le=1.0),
    burst_only: bool = Query(False),
) -> dict:
    res = get_ego_graph(video_id=video_id, min_prob=min_prob, burst_only=burst_only)
    if res is None:
        raise HTTPException(status_code=404, detail=f"Video {video_id} not found")
    return res


@app.get("/api/v1/accounts/{account_hash}/explain", response_model=AccountExplainResponse)
def account_explain(account_hash: str) -> dict:
    res = get_account_explain(account_hash)
    if res is None:
        raise HTTPException(status_code=404, detail=f"Account {account_hash} not found")
    return res


@app.get("/api/v1/clusters", response_model=list[ClusterSummary])
def clusters() -> list[dict]:
    return list_clusters()


@app.get("/api/v1/ablation", response_model=list[AblationRow])
def ablation() -> list[dict]:
    return list_ablation_metrics()


# Serve Vite SPA build in production Docker / local preview when present
if (FRONTEND_DIST / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIST / "assets")), name="assets")


@app.get("/{full_path:path}")
def spa_fallback(full_path: str):
    if full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="API endpoint not found")
    index_file = FRONTEND_DIST / "index.html"
    if index_file.is_file():
        candidate = FRONTEND_DIST / full_path
        if full_path and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(index_file))
    return {"message": "AstroturfGraph API online. Build frontend/dist to view SPA."}
