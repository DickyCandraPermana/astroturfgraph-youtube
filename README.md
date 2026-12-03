# AstroturfGraph — YouTube Buzzer & Reply-Farm Temporal Forensics

Deteksi jaringan komentar terkoordinasi (*coordinated inauthentic behavior* / buzzer & reply-farm) di ekosistem YouTube Indonesia secara **Text-Blind** (kebal terhadap parafrase LLM), berprinsip **Zero PII (Salted SHA-256)**, dan tervalidasi pada **penggemar loyal 1 kanal (0% false positive)**.

## Ringkasan Metodologi & Arsitektur

1. **Privacy-by-Design Ingestion (`ingestion/yt_api_collector.py`)**: Seluruh ID penulis di-hash secara in-memory menggunakan Salted SHA-256 (`ACC_<12-hex>`); nol username, handle, atau foto profil disimpan ke disk.
2. **Ekstraksi Fitur Graf & Temporal Non-Teks (`pipelines/build_astroturf_store.py`)**:
   - *Temporal & Burstiness*: 15-min bucket Z-score (`B_burst`), Shannon Temporal Entropy (`H_T`), Early Arrival, Burst Participation Ratio.
   - *Reply-Farm Topology (`G_reply`)*: Median Reply Latency, In-Cluster Reply Ratio (`R_in`), Reply PageRank.
   - *Time-Decayed Co-Comment Graph (`G_UU`)*: Weighted Degree, `k-Core`, Clustering Coefficient, Cross-Channel Entropy (`H_ch`), dan FRAUDAR bipartite suspicion score.
   - *Burner Metadata*: Usia akun & jumlah unggahan video.
3. **Evaluasi Induktif Wave-0 -> Wave-1 (Zero Account/Video Leakage)**:
   - **Baseline (`Text-Only LogReg`)**: `ROC-AUC = 0.5550`, `PR-AUC = 0.1821`, `F1 = 0.2935`, `Loyal-Fan FPR = 37.5%` (gagal menghadapi komentar parafrase LLM dan salah menandai penggemar loyal).
   - **Track 1 (`XGBoost + TreeSHAP`, Text-Blind)**: `ROC-AUC = 0.9974`, `PR-AUC = 0.9882`, `F1 = 0.9371`, `Loyal-Fan FPR = 0.0%`.
   - **Track 2 (`Pure-PyTorch GraphSAGE`, Text-Blind)**: `ROC-AUC = 0.9995`, `PR-AUC = 0.9973`, `F1 = 0.9737`, `Loyal-Fan FPR = 0.0%`.
4. **Ultra-Lean Serving (`backend/` + `data/processed/astroturf.duckdb`)**: Seluruh fitur graf, burst timeline, ego-graph, dan TreeSHAP dikomputasi lebih awal ke DuckDB (`2.262 MB`), sehingga container produksi hanya memuat FastAPI + Uvicorn + DuckDB (`requirements-prod.txt`).

## Automated TA & VPS Audit (`PASS 5/5`)

| Check | Threshold | Observed | Status |
| :--- | :---: | :---: | :---: |
| Wave-1 Inductive XGBoost (Text-Blind) ROC-AUC | >= 0.90 | **0.9974** | PASS |
| Wave-1 Inductive Pure-PyTorch GraphSAGE ROC-AUC | >= 0.90 | **0.9995** | PASS |
| Text-Only Baseline Fails AI-Paraphrase Stress Test | < 0.70 | **0.5550** | PASS |
| Loyal 1-Channel Early Fan False Positive Rate | <= 5.0% | **0.0%** | PASS |
| Precomputed DuckDB Forensic Store Size | < 10 MB | **2.262 MB** | PASS |

> **Catatan Kejujuran Akademik:** Audit Layer-1 pada korpus terkontrol anti-parafrase & loyal-fan control telah lulus penuh (`PASS 5/5`). Validasi lapangan Layer-2 pada 50–100 video YouTube Indonesia riil menggunakan `ingestion/yt_api_collector.py` dan anotasi ganda (*Cohen's Kappa* >= 0.75) menjadi target fase penelitian TA berikutnya.

## Menjalankan Secara Lokal

```bash
# 1. Jalankan ETL, training dual-track & audit (opsional, artifact sudah tersedia)
python -m pipelines.build_astroturf_store

# 2. Jalankan backend test suite
pytest -v

# 3. Build frontend & jalankan server FastAPI
cd frontend && pnpm install && pnpm run build && cd ..
uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

## Menjalankan via Docker

```bash
docker compose up -d --build
# Buka http://127.0.0.1:8103
```
