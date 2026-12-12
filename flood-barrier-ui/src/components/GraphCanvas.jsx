import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

function getCurvePoint(p1, p2, t) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const mx = (p1.x + p2.x) / 2 + nx * 24;
  const my = (p1.y + p2.y) / 2 + ny * 24;
  const x = (1 - t) * (1 - t) * p1.x + 2 * (1 - t) * t * mx + t * t * p2.x;
  const y = (1 - t) * (1 - t) * p1.y + 2 * (1 - t) * t * my + t * t * p2.y;
  return { x, y, mx, my };
}

export default function GraphCanvas({ data, simPhase }) {
  const svgRef = useRef(null);
  const [positions, setPositions] = useState([]);
  const [draggedIdx, setDraggedIdx] = useState(null);
  const [particles, setParticles] = useState([]);

  // Initialize circular layout when node count changes
  useEffect(() => {
    if (!data) return;
    const svg = svgRef.current;
    const w = svg?.clientWidth || 760;
    const h = svg?.clientHeight || 540;
    const cx = w / 2;
    const cy = h / 2;
    const rx = Math.min(w * 0.34, 270);
    const ry = Math.min(h * 0.34, 200);

    setPositions((prev) => {
      if (prev.length === data.n) return prev;
      return Array.from({ length: data.n }, (_, i) => {
        const angle = (2 * Math.PI * i) / data.n - Math.PI;
        return {
          x: cx + rx * Math.cos(angle),
          y: cy + ry * Math.sin(angle),
        };
      });
    });
  }, [data?.n]);

  // 60fps Water Particle Simulation
  useEffect(() => {
    if (!data || simPhase === "idle" || positions.length !== data.n) {
      setParticles([]);
      return;
    }

    const cutSet = new Set(data.cutEdges.map((e) => `${e.u}->${e.v}`));
    const pool = [];
    for (const e of data.edges) {
      const isCut = cutSet.has(`${e.u}->${e.v}`);
      if (simPhase === "protected" && !data.reachable[e.u]) continue;
      for (let k = 0; k < 3; k++) {
        pool.push({
          id: `${e.u}-${e.v}-${k}`,
          u: e.u,
          v: e.v,
          t: k / 3,
          speed: 0.0055 + Math.random() * 0.0035,
          blocked: simPhase === "protected" && isCut,
        });
      }
    }

    let rafId;
    const tick = () => {
      for (const p of pool) {
        p.t += p.speed;
        const maxT = p.blocked ? 0.44 : 1.0;
        if (p.t >= maxT) p.t = 0;
      }
      setParticles(pool.map((p) => ({ ...p })));
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [data, simPhase, positions.length]);

  const handleMouseMove = (e) => {
    if (draggedIdx === null || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = Math.max(36, Math.min(rect.width - 36, e.clientX - rect.left));
    const y = Math.max(36, Math.min(rect.height - 36, e.clientY - rect.top));
    setPositions((prev) => prev.map((pos, idx) => (idx === draggedIdx ? { x, y } : pos)));
  };

  if (!data || positions.length !== data.n) return null;

  const cutSet = new Set(data.cutEdges.map((e) => `${e.u}->${e.v}`));

  return (
    <div
      className="relative w-full h-full bg-white overflow-hidden select-none"
      style={{
        backgroundImage: "radial-gradient(#cbd5e1 1.25px, transparent 1.25px)",
        backgroundSize: "24px 24px",
      }}
      onMouseMove={handleMouseMove}
      onMouseUp={() => setDraggedIdx(null)}
      onMouseLeave={() => setDraggedIdx(null)}
    >
      {/* Top HUD */}
      <div className="absolute top-4 left-4 right-4 flex justify-between items-center pointer-events-none z-10">
        <motion.div
          key={simPhase}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-md border border-slate-200 shadow-sm text-xs font-semibold text-slate-700 flex items-center gap-2"
        >
          <span
            className={`w-2 h-2 rounded-full ${
              simPhase === "flooding"
                ? "bg-rose-500 animate-ping"
                : simPhase === "protected"
                ? "bg-emerald-500"
                : "bg-slate-400"
            }`}
          />
          {simPhase === "idle" && "Standby — Ready to simulate"}
          {simPhase === "flooding" && "Phase 1: Uncontrolled Flood Surge"}
          {simPhase === "protected" && "Phase 2: Min-Cut Barriers Deployed"}
        </motion.div>

        <div className="px-3 py-1.5 rounded-full bg-white/90 backdrop-blur-md border border-slate-200 shadow-sm text-xs text-slate-500 font-medium">
          Drag nodes to rearrange
        </div>
      </div>

      <svg ref={svgRef} className="w-full h-full block">
        <defs>
          <marker id="arrow-slate" viewBox="0 0 10 10" refX="27" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
          </marker>
          <marker id="arrow-water" viewBox="0 0 10 10" refX="27" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0284c7" />
          </marker>
          <marker id="arrow-cut" viewBox="0 0 10 10" refX="27" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#e11d48" />
          </marker>
        </defs>

        {/* Edges */}
        <g>
          {data.edges.map((e, idx) => {
            const p1 = positions[e.u];
            const p2 = positions[e.v];
            const isCut = cutSet.has(`${e.u}->${e.v}`);
            const { mx, my } = getCurvePoint(p1, p2, 0.5);

            let stroke = "#cbd5e1";
            let marker = "url(#arrow-slate)";
            if (simPhase === "flooding") {
              stroke = "#38bdf8";
              marker = "url(#arrow-water)";
            } else if (simPhase === "protected") {
              if (isCut) {
                stroke = "#e11d48";
                marker = "url(#arrow-cut)";
              } else if (data.reachable[e.u] && data.reachable[e.v]) {
                stroke = "#38bdf8";
                marker = "url(#arrow-water)";
              }
            }

            const isFlowing =
              simPhase === "flooding" ||
              (simPhase === "protected" && !isCut && data.reachable[e.u] && data.reachable[e.v]);

            return (
              <g key={`${e.u}-${e.v}-${idx}`}>
                <path
                  d={`M ${p1.x} ${p1.y} Q ${mx} ${my} ${p2.x} ${p2.y}`}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={isCut && simPhase === "protected" ? 3 : 2}
                  strokeDasharray={isCut && simPhase === "protected" ? "6 4" : undefined}
                  markerEnd={marker}
                  className="transition-colors duration-300"
                />
                {isFlowing && (
                  <path
                    d={`M ${p1.x} ${p1.y} Q ${mx} ${my} ${p2.x} ${p2.y}`}
                    fill="none"
                    stroke="#0ea5e9"
                    strokeWidth="2.5"
                    strokeDasharray="6 18"
                    strokeLinecap="round"
                    opacity="0.65"
                    className="animate-flow-dash pointer-events-none"
                  />
                )}
                <rect
                  x={mx - 14}
                  y={my - 18}
                  width="28"
                  height="18"
                  rx="6"
                  fill="#ffffff"
                  stroke={isCut && simPhase === "protected" ? "#fecdd3" : "#e2e8f0"}
                  strokeWidth="1"
                />
                <text
                  x={mx}
                  y={my - 5}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="600"
                  fontFamily="ui-monospace, monospace"
                  fill={isCut && simPhase === "protected" ? "#e11d48" : "#475569"}
                >
                  {e.cost}
                </text>
              </g>
            );
          })}
        </g>

        {/* Water Particles */}
        <g>
          {particles.map((p) => {
            const p1 = positions[p.u];
            const p2 = positions[p.v];
            if (!p1 || !p2) return null;
            const pt = getCurvePoint(p1, p2, p.t);
            return (
              <circle
                key={p.id}
                cx={pt.x}
                cy={pt.y}
                r="4.5"
                fill="#0284c7"
                opacity="0.9"
              />
            );
          })}
        </g>

        {/* Spring-Animated Min-Cut Barrier Gates */}
        <AnimatePresence>
          {simPhase === "protected" &&
            data.cutEdges.map((e, idx) => {
              const p1 = positions[e.u];
              const p2 = positions[e.v];
              const mid = getCurvePoint(p1, p2, 0.5);
              return (
                <motion.g
                  key={`barrier-${e.u}-${e.v}-${idx}`}
                  initial={{ scale: 0.92, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.92, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 380, damping: 22, delay: idx * 0.09 }}
                  style={{ originX: `${mid.x}px`, originY: `${mid.y}px` }}
                >
                  <motion.circle
                    cx={mid.x}
                    cy={mid.y}
                    r="14"
                    fill="none"
                    stroke="#f43f5e"
                    strokeWidth="2"
                    initial={{ scale: 0.9, opacity: 0.85 }}
                    animate={{ scale: 1.9, opacity: 0 }}
                    transition={{ duration: 0.65, ease: "easeOut", delay: idx * 0.09 }}
                  />
                  <rect
                    x={mid.x - 11}
                    y={mid.y - 11}
                    width="22"
                    height="22"
                    rx="6"
                    fill="#e11d48"
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <text
                    x={mid.x}
                    y={mid.y + 4}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="11"
                    fontWeight="800"
                  >
                    ✕
                  </text>
                </motion.g>
              );
            })}
        </AnimatePresence>

        {/* Nodes */}
        <g>
          {positions.map((pos, i) => {
            const isSource = i === data.source;
            const isSink = i === data.sink;

            let fill = "#ffffff";
            let stroke = "#94a3b8";
            let textFill = "#0f172a";

            if (isSource) {
              fill = "#0284c7";
              stroke = "#0369a1";
              textFill = "#ffffff";
            } else if (isSink) {
              if (simPhase === "flooding") {
                fill = "#e11d48";
                stroke = "#be123c";
                textFill = "#ffffff";
              } else {
                fill = "#10b981";
                stroke = "#059669";
                textFill = "#ffffff";
              }
            }

            return (
              <g
                key={i}
                transform={`translate(${pos.x}, ${pos.y})`}
                onMouseDown={() => setDraggedIdx(i)}
                className="cursor-grab active:cursor-grabbing"
              >
                {isSink && simPhase === "flooding" && (
                  <motion.circle
                    r="26"
                    fill="none"
                    stroke="#f43f5e"
                    strokeWidth="2"
                    initial={{ scale: 0.9, opacity: 0.8 }}
                    animate={{ scale: 1.4, opacity: 0 }}
                    transition={{ repeat: Infinity, duration: 1.1 }}
                  />
                )}
                <circle
                  r="22"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth="2.5"
                  style={{ filter: "drop-shadow(0 4px 6px rgba(15,23,42,0.08))" }}
                />
                <text
                  textAnchor="middle"
                  dy="5"
                  fill={textFill}
                  fontSize="14"
                  fontWeight="700"
                >
                  {i}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Bottom Legend */}
      <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-md border border-slate-200 shadow-sm rounded-xl px-4 py-2.5 flex items-center gap-5 text-xs font-medium text-slate-600">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-600" />
          River (Source)
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          Protected Zone (Sink)
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
          Flooded / Min-Cut Barrier
        </div>
      </div>
    </div>
  );
}
