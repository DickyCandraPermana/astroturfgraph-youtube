from __future__ import annotations

import re
import time

from fastapi.testclient import TestClient

from backend.main import app

client = TestClient(app)
HASH_RE = re.compile(r"^ACC_[0-9a-f]{12}$")


def test_health_and_audit_pass():
    r_health = client.get("/api/v1/health")
    assert r_health.status_code == 200
    h = r_health.json()
    assert h["status"] == "ok"
    assert h["privacy_mode"] == "ZERO_PII_SALTED_SHA256"
    assert h["duckdb_size_mb"] < 10.0
    assert h["audit_verdict"] == "PASS"

    r_audit = client.get("/api/v1/audit")
    assert r_audit.status_code == 200
    audit = r_audit.json()
    assert audit["verdict"] == "PASS"
    assert audit["score"] == "5/5"
    assert all(c["passed"] for c in audit["checks"])


def test_videos_timeline_and_zero_pii_ego_graph():
    r_vids = client.get("/api/v1/videos/suspicious")
    assert r_vids.status_code == 200
    vids = r_vids.json()
    assert len(vids) >= 10

    attacked = [v for v in vids if v["is_attacked"]]
    controls = [v for v in vids if v["is_loyal_fan_control"]]
    assert len(attacked) >= 1
    assert len(controls) >= 1

    target_vid = attacked[0]["video_id"]

    t0 = time.perf_counter()
    r_tl = client.get(f"/api/v1/videos/{target_vid}/burst-timeline")
    r_ego = client.get(f"/api/v1/ego-graph?video_id={target_vid}")
    elapsed_ms = (time.perf_counter() - t0) * 1000.0

    assert r_tl.status_code == 200
    assert len(r_tl.json()) == 24
    assert r_ego.status_code == 200
    assert elapsed_ms < 250.0

    ego = r_ego.json()
    account_nodes = [n for n in ego["nodes"] if n["kind"] != "video"]
    assert len(account_nodes) >= 15
    for node in account_nodes:
        assert HASH_RE.match(node["id"]), f"Non-hashed account ID leaked: {node['id']}"

    reply_edges = [e for e in ego["links"] if e["edge_type"] == "replies_to"]
    assert len(reply_edges) >= 1, "Attacked video ego-graph must expose reply-chain amplification"

    # Loyal-fan control video must not trigger false-positive alarms on loyal fans
    ctrl_vid = controls[0]["video_id"]
    r_ctrl_ego = client.get(f"/api/v1/ego-graph?video_id={ctrl_vid}")
    assert r_ctrl_ego.status_code == 200
    ctrl_ego = r_ctrl_ego.json()
    assert ctrl_ego["summary"]["loyal_fan_nodes"] >= 1
    assert ctrl_ego["summary"]["buzzer_nodes"] == 0


def test_account_explain_strictly_text_blind_and_ablation():
    r_vids = client.get("/api/v1/videos/suspicious")
    attacked_vid = next(v for v in r_vids.json() if v["is_attacked"])["video_id"]
    ego = client.get(f"/api/v1/ego-graph?video_id={attacked_vid}").json()
    buzzer_node = next(n for n in ego["nodes"] if n["kind"] == "buzzer")

    r_exp = client.get(f"/api/v1/accounts/{buzzer_node['id']}/explain")
    assert r_exp.status_code == 200
    exp = r_exp.json()
    assert HASH_RE.match(exp["account_hash"])
    shap_feats = {item["feature"] for item in exp["shap_contributions"]}
    assert len(shap_feats) >= 5
    assert "text_3gram_sim" not in shap_feats
    assert "avg_comment_len" not in shap_feats

    r_ab = client.get("/api/v1/ablation")
    assert r_ab.status_code == 200
    ab = r_ab.json()
    assert len(ab) == 3
    text_row = next(r for r in ab if "Text-Only" in r["model_name"])
    xgb_row = next(r for r in ab if "XGBoost" in r["model_name"])
    sage_row = next(r for r in ab if "GraphSAGE" in r["model_name"])
    assert text_row["roc_auc"] < 0.70
    assert xgb_row["roc_auc"] >= 0.90
    assert sage_row["roc_auc"] >= 0.90
    assert xgb_row["loyal_fan_fpr"] <= 0.05
    assert sage_row["loyal_fan_fpr"] <= 0.05
