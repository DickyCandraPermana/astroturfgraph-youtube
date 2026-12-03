import { useEffect, useRef, useState } from "react";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import type { EgoGraphData, GraphNode } from "../types";

interface Props {
  data: EgoGraphData | null;
  selectedAccountId: string | null;
  onSelectAccount: (accountHash: string) => void;
}

interface SimNode extends GraphNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

const NODE_COLORS: Record<GraphNode["kind"], string> = {
  video: "#22D3EE",
  buzzer: "#F43F5E",
  loyal_fan: "#10B981",
  organic: "#64748B",
};

export function ForceGraphCanvas({ data, selectedAccountId, onSelectAccount }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simNodesRef = useRef<SimNode[]>([]);
  const nodeMapRef = useRef<Map<string, SimNode>>(new Map());
  const zoomRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });
  const dragRef = useRef<{ mode: "none" | "pan" | "node"; nodeId?: string; lastX: number; lastY: number }>({
    mode: "none",
    lastX: 0,
    lastY: 0,
  });

  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);

  useEffect(() => {
    if (!data) return;
    zoomRef.current = 1;
    panRef.current = { x: 0, y: 0 };

    const buzzerIdxList = data.nodes.filter((n) => n.kind === "buzzer");
    const angleStepB = (Math.PI * 2) / Math.max(1, buzzerIdxList.length);
    let bCounter = 0;
    let oCounter = 0;

    const initialized: SimNode[] = data.nodes.map((n) => {
      if (n.kind === "video") {
        return { ...n, x: 0, y: 0, vx: 0, vy: 0, r: 16 };
      }
      if (n.kind === "buzzer") {
        const angle = bCounter * angleStepB;
        bCounter += 1;
        const rad = 105 + (bCounter % 3) * 26;
        return {
          ...n,
          x: Math.cos(angle) * rad - 45,
          y: Math.sin(angle) * rad - 15,
          vx: 0,
          vy: 0,
          r: 8.5,
        };
      }
      const angle = oCounter * 0.55;
      oCounter += 1;
      const rad = 165 + (oCounter % 5) * 24;
      return {
        ...n,
        x: Math.cos(angle) * rad,
        y: Math.sin(angle) * rad,
        vx: 0,
        vy: 0,
        r: n.kind === "loyal_fan" ? 8 : 6,
      };
    });

    simNodesRef.current = initialized;
    nodeMapRef.current = new Map(initialized.map((n) => [n.id, n]));
  }, [data]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let tickCount = 0;

    const renderFrame = () => {
      const parent = canvas.parentElement;
      const width = parent ? parent.clientWidth : 720;
      const height = 430;
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      const nodes = simNodesRef.current;
      const nMap = nodeMapRef.current;

      // Run light physics cooling for first 200 ticks
      if (tickCount < 220) {
        tickCount += 1;
        const nLen = nodes.length;
        for (let i = 0; i < nLen; i++) {
          const a = nodes[i];
          if (a.kind === "video") {
            a.vx *= 0.2;
            a.vy *= 0.2;
            a.x *= 0.85;
            a.y *= 0.85;
            continue;
          }
          // Gentle center pull
          a.vx += -a.x * 0.0028;
          a.vy += -a.y * 0.0028;

          for (let j = i + 1; j < nLen; j++) {
            const b = nodes[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const distSq = dx * dx + dy * dy + 25;
            const repulse = 620 / distSq;
            const fx = (dx / Math.sqrt(distSq)) * repulse;
            const fy = (dy / Math.sqrt(distSq)) * repulse;
            a.vx -= fx;
            a.vy -= fy;
            if (b.kind !== "video") {
              b.vx += fx;
              b.vy += fy;
            }
          }
        }

        // Spring attraction along edges
        for (const e of data.links) {
          const s = nMap.get(e.source);
          const t = nMap.get(e.target);
          if (!s || !t) continue;
          const dx = t.x - s.x;
          const dy = t.y - s.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const targetDist =
            e.edge_type === "co_comments_with"
              ? 65
              : e.edge_type === "replies_to"
              ? 52
              : 145;
          const strength =
            e.edge_type === "replies_to"
              ? 0.042
              : e.edge_type === "co_comments_with"
              ? 0.025
              : 0.008;
          const pull = (dist - targetDist) * strength;
          const fx = (dx / dist) * pull;
          const fy = (dy / dist) * pull;
          if (s.kind !== "video") {
            s.vx += fx;
            s.vy += fy;
          }
          if (t.kind !== "video") {
            t.vx -= fx;
            t.vy -= fy;
          }
        }

        for (const n of nodes) {
          if (dragRef.current.mode === "node" && dragRef.current.nodeId === n.id) {
            n.vx = 0;
            n.vy = 0;
            continue;
          }
          n.vx *= 0.82;
          n.vy *= 0.82;
          n.x += Math.max(-8, Math.min(8, n.vx));
          n.y += Math.max(-8, Math.min(8, n.vy));
        }
      }

      // Draw frame
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Subtle grid background
      ctx.fillStyle = "#090D16";
      ctx.fillRect(0, 0, width, height);

      ctx.translate(width / 2 + panRef.current.x, height / 2 + panRef.current.y);
      ctx.scale(zoomRef.current, zoomRef.current);

      // 1) Draw edges
      for (const e of data.links) {
        const s = nMap.get(e.source);
        const t = nMap.get(e.target);
        if (!s || !t) continue;

        if (e.edge_type === "comments_on") {
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(t.x, t.y);
          ctx.strokeStyle = e.in_burst_window
            ? "rgba(244, 63, 94, 0.20)"
            : "rgba(100, 116, 139, 0.14)";
          ctx.lineWidth = e.in_burst_window ? 1.1 : 0.7;
          ctx.stroke();
        } else if (e.edge_type === "co_comments_with") {
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(t.x, t.y);
          ctx.strokeStyle = "rgba(244, 63, 94, 0.34)";
          ctx.lineWidth = Math.min(2.2, 0.8 + e.weight * 0.5);
          ctx.stroke();
          ctx.restore();
        } else if (e.edge_type === "replies_to") {
          // Directed amber reply-chain arrow
          const dx = t.x - s.x;
          const dy = t.y - s.y;
          const len = Math.sqrt(dx * dx + dy * dy) || 1;
          const ux = dx / len;
          const uy = dy / len;
          const ex = t.x - ux * (t.r + 3);
          const ey = t.y - uy * (t.r + 3);

          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(ex, ey);
          ctx.strokeStyle = "rgba(245, 158, 11, 0.85)";
          ctx.lineWidth = 1.6;
          ctx.stroke();

          // Arrowhead
          const headLen = 6;
          const angle = Math.atan2(ey - s.y, ex - s.x);
          ctx.beginPath();
          ctx.moveTo(ex, ey);
          ctx.lineTo(ex - headLen * Math.cos(angle - Math.PI / 6), ey - headLen * Math.sin(angle - Math.PI / 6));
          ctx.lineTo(ex - headLen * Math.cos(angle + Math.PI / 6), ey - headLen * Math.sin(angle + Math.PI / 6));
          ctx.closePath();
          ctx.fillStyle = "#F59E0B";
          ctx.fill();
        }
      }

      // 2) Draw nodes
      for (const n of nodes) {
        const isSelected = n.id === selectedAccountId;
        const color = NODE_COLORS[n.kind];

        if (n.kind === "buzzer" || n.kind === "video" || isSelected) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r + (isSelected ? 6 : 4), 0, Math.PI * 2);
          ctx.fillStyle =
            n.kind === "video"
              ? "rgba(34, 211, 238, 0.16)"
              : n.kind === "buzzer"
              ? "rgba(244, 63, 94, 0.22)"
              : "rgba(16, 185, 129, 0.24)";
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.lineWidth = isSelected ? 2.5 : 1.2;
        ctx.strokeStyle = isSelected ? "#FFFFFF" : "#090D16";
        ctx.stroke();

        if (n.kind === "video" || isSelected) {
          ctx.font = "600 10px 'JetBrains Mono', monospace";
          ctx.textAlign = "center";
          ctx.fillStyle = "#E2E8F0";
          ctx.fillText(n.id, n.x, n.y - n.r - 6);
        }
      }

      ctx.restore();
      animId = requestAnimationFrame(renderFrame);
    };

    animId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(animId);
  }, [data, selectedAccountId]);

  const toWorld = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { wx: 0, wy: 0 };
    const rect = canvas.getBoundingClientRect();
    const cx = clientX - rect.left - rect.width / 2 - panRef.current.x;
    const cy = clientY - rect.top - rect.height / 2 - panRef.current.y;
    return { wx: cx / zoomRef.current, wy: cy / zoomRef.current };
  };

  const hitTestNode = (wx: number, wy: number): SimNode | null => {
    for (let i = simNodesRef.current.length - 1; i >= 0; i--) {
      const n = simNodesRef.current[i];
      const dx = n.x - wx;
      const dy = n.y - wy;
      if (dx * dx + dy * dy <= (n.r + 5) * (n.r + 5)) {
        return n;
      }
    }
    return null;
  };

  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-800/90 bg-[#111827]/90">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-3.5 py-2.5">
        <div>
          <h3 className="text-xs font-semibold tracking-wider text-slate-200 uppercase">
            2-Hop HeteroGraph Topology (Video + Co-Comment + Reply Chains)
          </h3>
          {data && (
            <p className="mt-0.5 font-mono text-[11px] text-slate-400">
              Nodes: {data.summary.total_nodes} (
              <span className="text-rose-400">{data.summary.buzzer_nodes} buzzers</span> ·{" "}
              <span className="text-emerald-400">{data.summary.loyal_fan_nodes} loyal fans</span> ·{" "}
              <span>{data.summary.organic_nodes} organic</span>) |{" "}
              <span className="text-amber-400">{data.summary.reply_chain_edges} reply chains</span> ·{" "}
              {data.summary.co_comment_edges} co-comment links
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => (zoomRef.current = Math.min(2.5, zoomRef.current * 1.2))}
            className="rounded-md border border-slate-700 bg-slate-800/80 p-1.5 text-slate-300 hover:bg-slate-700"
            title="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => (zoomRef.current = Math.max(0.45, zoomRef.current / 1.2))}
            className="rounded-md border border-slate-700 bg-slate-800/80 p-1.5 text-slate-300 hover:bg-slate-700"
            title="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              zoomRef.current = 1;
              panRef.current = { x: 0, y: 0 };
            }}
            className="rounded-md border border-slate-700 bg-slate-800/80 p-1.5 text-slate-300 hover:bg-slate-700"
            title="Reset camera"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="relative h-[430px] w-full select-none">
        <canvas
          ref={canvasRef}
          className="h-full w-full cursor-grab active:cursor-grabbing"
          onWheel={(e) => {
            e.preventDefault();
            const factor = e.deltaY < 0 ? 1.1 : 0.9;
            zoomRef.current = Math.max(0.45, Math.min(2.8, zoomRef.current * factor));
          }}
          onMouseDown={(e) => {
            const { wx, wy } = toWorld(e.clientX, e.clientY);
            const hit = hitTestNode(wx, wy);
            if (hit && hit.kind !== "video") {
              onSelectAccount(hit.id);
              dragRef.current = { mode: "node", nodeId: hit.id, lastX: e.clientX, lastY: e.clientY };
            } else {
              dragRef.current = { mode: "pan", lastX: e.clientX, lastY: e.clientY };
            }
          }}
          onMouseMove={(e) => {
            const { wx, wy } = toWorld(e.clientX, e.clientY);
            const hit = hitTestNode(wx, wy);
            setHoveredNode(hit);

            if (dragRef.current.mode === "pan") {
              panRef.current.x += e.clientX - dragRef.current.lastX;
              panRef.current.y += e.clientY - dragRef.current.lastY;
              dragRef.current.lastX = e.clientX;
              dragRef.current.lastY = e.clientY;
            } else if (dragRef.current.mode === "node" && dragRef.current.nodeId) {
              const target = nodeMapRef.current.get(dragRef.current.nodeId);
              if (target) {
                target.x = wx;
                target.y = wy;
              }
            }
          }}
          onMouseUp={() => {
            dragRef.current.mode = "none";
          }}
          onMouseLeave={() => {
            dragRef.current.mode = "none";
            setHoveredNode(null);
          }}
        />

        {hoveredNode && (
          <div className="pointer-events-none absolute top-3 left-3 rounded-lg border border-slate-700/90 bg-slate-950/90 px-3 py-2 font-mono text-[11px] shadow-lg backdrop-blur">
            <div className="font-semibold text-slate-100">{hoveredNode.id}</div>
            {hoveredNode.kind === "video" ? (
              <div className="text-cyan-300">Video Hub · {hoveredNode.label}</div>
            ) : (
              <div className="mt-1 space-y-0.5 text-slate-300">
                <div>
                  Persona:{" "}
                  <span
                    className={
                      hoveredNode.kind === "buzzer"
                        ? "text-rose-400"
                        : hoveredNode.kind === "loyal_fan"
                        ? "text-emerald-400"
                        : "text-slate-400"
                    }
                  >
                    {hoveredNode.kind.toUpperCase()}
                  </span>
                </div>
                <div>
                  XGB: {(hoveredNode.xgb_prob * 100).toFixed(1)}% · SAGE:{" "}
                  {(hoveredNode.graphsage_prob * 100).toFixed(1)}%
                </div>
                <div>
                  k-Core: {hoveredNode.k_core} · H_ch: {hoveredNode.hch.toFixed(2)}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 rounded-lg border border-slate-800/90 bg-slate-950/85 px-3 py-1.5 text-[11px] text-slate-300 backdrop-blur">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" /> Video Hub
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Buzzer Clique
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Loyal Fan (0% FP)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-500" /> Organic
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-400">
            → Reply-Chain
          </span>
        </div>
      </div>
    </div>
  );
}
