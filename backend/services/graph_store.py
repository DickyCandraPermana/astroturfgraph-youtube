from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import duckdb

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
DB_PATH = ROOT_DIR / "data" / "processed" / "astroturf.duckdb"
AUDIT_PATH = ROOT_DIR / "models" / "audit_report.json"


def _connect_ro() -> duckdb.DuckDBPyConnection:
    if not DB_PATH.exists():
        raise FileNotFoundError(f"DuckDB store not found at {DB_PATH}")
    return duckdb.connect(str(DB_PATH), read_only=True)


def _rows_as_dicts(cur: duckdb.DuckDBPyConnection) -> list[dict[str, Any]]:
    cols = [d[0] for d in cur.description]
    return [dict(zip(cols, row)) for row in cur.fetchall()]


def get_health() -> dict[str, Any]:
    with _connect_ro() as con:
        counts = con.execute(
            """
            SELECT
                (SELECT COUNT(*) FROM videos) AS videos,
                (SELECT COUNT(*) FROM accounts) AS accounts,
                (SELECT COUNT(*) FROM buzzer_clusters) AS clusters,
                (SELECT COUNT(*) FROM graph_edges) AS edges
            """
        ).fetchone()
    audit = get_audit_report()
    return {
        "status": "ok",
        "privacy_mode": "ZERO_PII_SALTED_SHA256",
        "videos": int(counts[0]),
        "accounts": int(counts[1]),
        "clusters": int(counts[2]),
        "edges": int(counts[3]),
        "duckdb_size_mb": round(DB_PATH.stat().st_size / (1024 * 1024), 3),
        "audit_verdict": audit.get("verdict", "UNKNOWN"),
    }


def get_audit_report() -> dict[str, Any]:
    if not AUDIT_PATH.exists():
        return {"verdict": "MISSING", "checks": []}
    return json.loads(AUDIT_PATH.read_text(encoding="utf-8"))


def list_suspicious_videos(category: str = "ALL", limit: int = 36) -> list[dict[str, Any]]:
    cat = category.strip().lower()
    with _connect_ro() as con:
        if cat and cat != "all":
            cur = con.execute(
                """
                SELECT * FROM videos
                WHERE LOWER(category) = ?
                ORDER BY
                    CASE WHEN wave_key = 'test' THEN 0 ELSE 1 END,
                    is_loyal_fan_control DESC,
                    risk_score DESC,
                    max_burst_z DESC
                LIMIT ?
                """,
                [cat, limit],
            )
        else:
            cur = con.execute(
                """
                SELECT * FROM videos
                ORDER BY
                    CASE WHEN wave_key = 'test' THEN 0 ELSE 1 END,
                    is_attacked DESC,
                    is_loyal_fan_control DESC,
                    risk_score DESC,
                    max_burst_z DESC
                LIMIT ?
                """,
                [limit],
            )
        return _rows_as_dicts(cur)


def get_video_by_id(video_id: str) -> dict[str, Any] | None:
    with _connect_ro() as con:
        cur = con.execute("SELECT * FROM videos WHERE video_id = ?", [video_id])
        rows = _rows_as_dicts(cur)
    return rows[0] if rows else None


def get_video_burst_timeline(video_id: str) -> list[dict[str, Any]]:
    with _connect_ro() as con:
        cur = con.execute(
            """
            SELECT * FROM video_burst_timeline
            WHERE video_id = ?
            ORDER BY bucket_idx ASC
            """,
            [video_id],
        )
        return _rows_as_dicts(cur)


def get_ego_graph(
    video_id: str,
    min_prob: float = 0.0,
    burst_only: bool = False,
    max_nodes: int = 75,
) -> dict[str, Any] | None:
    video = get_video_by_id(video_id)
    if not video:
        return None

    with _connect_ro() as con:
        # Fetch commenters participating on this video, prioritizing flagged & loyal_fan nodes
        comments_cur = con.execute(
            """
            SELECT DISTINCT
                e.source_id AS account_hash,
                e.in_burst_window,
                a.persona,
                a.xgb_prob,
                a.graphsage_prob,
                a.text_only_prob,
                a.is_flagged,
                a.cluster_id,
                a.k_core_number,
                a.cross_channel_entropy_hch,
                a.fraudar_score
            FROM graph_edges e
            JOIN accounts a ON a.account_hash = e.source_id
            WHERE e.video_id = ?
              AND e.edge_type = 'comments_on'
              AND (? = FALSE OR e.in_burst_window = TRUE)
              AND (a.xgb_prob >= ? OR a.persona = 'loyal_fan')
            ORDER BY a.is_flagged DESC, (a.persona = 'loyal_fan') DESC, a.xgb_prob DESC, a.k_core_number DESC
            LIMIT ?
            """,
            [video_id, burst_only, min_prob, max_nodes],
        )
        acc_rows = _rows_as_dicts(comments_cur)

        selected_ids = {r["account_hash"] for r in acc_rows}
        nodes: list[dict[str, Any]] = [
            {
                "id": video["video_id"],
                "kind": "video",
                "label": video["channel_name"],
                "xgb_prob": video["risk_score"],
                "graphsage_prob": video["risk_score"],
                "text_only_prob": 0.0,
                "cluster_id": video["primary_cluster_id"],
                "k_core": 0,
                "hch": 0.0,
                "fraudar": 0.0,
                "in_burst": bool(video["is_attacked"]),
            }
        ]

        for r in acc_rows:
            if r["is_flagged"] or r["persona"] == "buzzer_syndicate":
                kind = "buzzer" if r["xgb_prob"] >= 0.5 or r["graphsage_prob"] >= 0.55 else "organic"
            elif r["persona"] == "loyal_fan":
                kind = "loyal_fan"
            else:
                kind = "organic"

            nodes.append(
                {
                    "id": r["account_hash"],
                    "kind": kind,
                    "label": r["account_hash"],
                    "xgb_prob": float(r["xgb_prob"]),
                    "graphsage_prob": float(r["graphsage_prob"]),
                    "text_only_prob": float(r["text_only_prob"]),
                    "cluster_id": r["cluster_id"],
                    "k_core": int(r["k_core_number"]),
                    "hch": float(r["cross_channel_entropy_hch"]),
                    "fraudar": float(r["fraudar_score"]),
                    "in_burst": bool(r["in_burst_window"]),
                }
            )

        edges_cur = con.execute(
            """
            SELECT source_id AS source, target_id AS target, edge_type, weight, latency_sec, in_burst_window
            FROM graph_edges
            WHERE video_id = ?
              AND (? = FALSE OR in_burst_window = TRUE)
            """,
            [video_id, burst_only],
        )
        raw_edges = _rows_as_dicts(edges_cur)

    valid_targets = selected_ids | {video["video_id"]}
    links: list[dict[str, Any]] = []
    co_count = 0
    reply_count = 0
    for e in raw_edges:
        if e["source"] in selected_ids and e["target"] in valid_targets:
            if e["edge_type"] == "co_comments_with":
                # Keep graph visually readable by capping dense clique mesh links at top-weighted ones
                if co_count >= 160:
                    continue
                co_count += 1
            elif e["edge_type"] == "replies_to":
                reply_count += 1
            links.append(
                {
                    "source": e["source"],
                    "target": e["target"],
                    "edge_type": e["edge_type"],
                    "weight": float(e["weight"]),
                    "latency_sec": float(e["latency_sec"]),
                    "in_burst_window": bool(e["in_burst_window"]),
                }
            )

    summary = {
        "total_nodes": len(nodes),
        "buzzer_nodes": sum(1 for n in nodes if n["kind"] == "buzzer"),
        "loyal_fan_nodes": sum(1 for n in nodes if n["kind"] == "loyal_fan"),
        "organic_nodes": sum(1 for n in nodes if n["kind"] == "organic"),
        "reply_chain_edges": reply_count,
        "co_comment_edges": co_count,
    }

    return {"video": video, "nodes": nodes, "links": links, "summary": summary}


def get_account_explain(account_hash: str) -> dict[str, Any] | None:
    with _connect_ro() as con:
        cur = con.execute("SELECT * FROM accounts WHERE account_hash = ?", [account_hash])
        rows = _rows_as_dicts(cur)
        if not rows:
            return None
        acc = rows[0]

        vids_cur = con.execute(
            """
            SELECT DISTINCT video_id
            FROM graph_edges
            WHERE source_id = ? AND edge_type = 'comments_on'
            ORDER BY video_id ASC
            """,
            [account_hash],
        )
        connected_videos = [r[0] for r in vids_cur.fetchall()]

    shap_items = json.loads(acc["top_shap_json"])
    return {
        "account_hash": acc["account_hash"],
        "persona": acc["persona"],
        "wave_split": acc["wave_split"],
        "xgb_prob": float(acc["xgb_prob"]),
        "graphsage_prob": float(acc["graphsage_prob"]),
        "text_only_prob": float(acc["text_only_prob"]),
        "is_flagged": bool(acc["is_flagged"]),
        "cluster_id": acc["cluster_id"],
        "burst_z_max": float(acc["burst_z_max"]),
        "temporal_entropy_ht": float(acc["temporal_entropy_ht"]),
        "early_arrival_hr": float(acc["early_arrival_hr"]),
        "burst_participation_ratio": float(acc["burst_participation_ratio"]),
        "reply_latency_median_s": float(acc["reply_latency_median_s"]),
        "in_cluster_reply_ratio": float(acc["in_cluster_reply_ratio"]),
        "reply_pagerank": float(acc["reply_pagerank"]),
        "co_weighted_degree": float(acc["co_weighted_degree"]),
        "k_core_number": int(acc["k_core_number"]),
        "clustering_coef": float(acc["clustering_coef"]),
        "cross_channel_entropy_hch": float(acc["cross_channel_entropy_hch"]),
        "fraudar_score": float(acc["fraudar_score"]),
        "account_age_days": int(acc["account_age_days"]),
        "video_upload_count": int(acc["video_upload_count"]),
        "text_3gram_sim": float(acc["text_3gram_sim"]),
        "sample_comment": acc["sample_comment"],
        "shap_contributions": shap_items,
        "connected_videos": connected_videos,
    }


def list_clusters() -> list[dict[str, Any]]:
    with _connect_ro() as con:
        cur = con.execute("SELECT * FROM buzzer_clusters ORDER BY cluster_id ASC")
        return _rows_as_dicts(cur)


def list_ablation_metrics() -> list[dict[str, Any]]:
    with _connect_ro() as con:
        cur = con.execute("SELECT * FROM ablation_metrics")
        return _rows_as_dicts(cur)
