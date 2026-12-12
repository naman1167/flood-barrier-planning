import { useEffect, useState } from "react";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import { Waves, ShieldCheck, RotateCcw, AlertTriangle, CheckCircle2 } from "lucide-react";
import GraphCanvas from "./components/GraphCanvas";
import { PRESETS, parseNetworkInputs, solveFloodBarrier } from "./solver/minCut";

function AnimatedCounter({ value, active }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!active) {
      setDisplay(0);
      return;
    }
    let start = 0;
    const duration = 450;
    const startTime = performance.now();
    let raf;
    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (value - start) * eased));
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, active]);

  return <>{active ? display : "—"}</>;
}

export default function App() {
  const [nVal, setNVal] = useState(PRESETS.default.n);
  const [sourceVal, setSourceVal] = useState(PRESETS.default.source);
  const [sinkVal, setSinkVal] = useState(PRESETS.default.sink);
  const [edgesText, setEdgesText] = useState(PRESETS.default.edgesText);
  const [error, setError] = useState("");
  const [simPhase, setSimPhase] = useState("idle"); // idle | flooding | protected

  const [data, setData] = useState(() => {
    const parsed = parseNetworkInputs(
      PRESETS.default.n,
      PRESETS.default.source,
      PRESETS.default.sink,
      PRESETS.default.edgesText
    );
    return solveFloodBarrier(parsed.n, parsed.edges, parsed.source, parsed.sink);
  });

  const loadPreset = (key) => {
    const p = PRESETS[key];
    setNVal(p.n);
    setSourceVal(p.source);
    setSinkVal(p.sink);
    setEdgesText(p.edgesText);
    setError("");
    setSimPhase("idle");
    const parsed = parseNetworkInputs(p.n, p.source, p.sink, p.edgesText);
    setData(solveFloodBarrier(parsed.n, parsed.edges, parsed.source, parsed.sink));
  };

  const handleApply = () => {
    try {
      setError("");
      const parsed = parseNetworkInputs(nVal, sourceVal, sinkVal, edgesText);
      setData(solveFloodBarrier(parsed.n, parsed.edges, parsed.source, parsed.sink));
      setSimPhase("idle");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="h-screen flex flex-col bg-slate-50 text-slate-900 overflow-hidden">
      {/* Top Bar */}
      <header className="h-16 px-6 bg-white border-b border-slate-200 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-600 text-white font-bold flex items-center justify-center shadow-sm">
            AQ
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-slate-900">
              AquaGuard — Flood Barrier Simulation
            </h1>
            <p className="text-xs text-slate-500">
              Edmonds-Karp Max-Flow Min-Cut (Case Study No. 70)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {Object.entries(PRESETS).map(([key, preset]) => (
            <button
              key={key}
              onClick={() => loadPreset(key)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
            >
              {preset.name}
            </button>
          ))}
          <button
            onClick={() => setSimPhase("idle")}
            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 hover:bg-slate-100 text-slate-600 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-[370px_1fr] overflow-hidden">
        {/* Left Sidebar */}
        <aside className="bg-white border-r border-slate-200 p-5 overflow-y-auto flex flex-col gap-5">
          {/* Simulation Controls */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Simulation Controls
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => setSimPhase("flooding")}
                className="px-3 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Waves className="w-4 h-4" />
                1. Simulate Flood
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => setSimPhase("protected")}
                className="px-3 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                2. Deploy Barriers
              </motion.button>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={simPhase}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
                  simPhase === "flooding"
                    ? "bg-rose-50 border-rose-200 text-rose-700"
                    : simPhase === "protected"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                    : "bg-white border-slate-200 text-slate-600"
                }`}
              >
                {simPhase === "flooding" && <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />}
                {simPhase === "protected" && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                <span>
                  {simPhase === "idle" && "Ready — Click Simulate Flood to begin"}
                  {simPhase === "flooding" && "ALERT: Protected Zone is flooding!"}
                  {simPhase === "protected" && "SAFE: Flood blocked by Min-Cut barriers"}
                </span>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Telemetry & Solution */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Solution Telemetry
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-white border border-slate-200">
                <div className="text-[10px] font-semibold uppercase text-slate-400">
                  Min Barrier Cost
                </div>
                <div className="text-2xl font-bold text-sky-600 mt-0.5">
                  <AnimatedCounter value={data.maxFlow} active={simPhase === "protected"} />
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200">
                <div className="text-[10px] font-semibold uppercase text-slate-400">
                  Barriers Needed
                </div>
                <div className="text-2xl font-bold text-rose-600 mt-0.5">
                  <AnimatedCounter value={data.cutEdges.length} active={simPhase === "protected"} />
                </div>
              </div>
            </div>

            <AnimatePresence>
              {simPhase === "protected" && (
                <motion.ul
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-1.5 pt-1"
                >
                  {data.cutEdges.map((e, i) => (
                    <motion.li
                      key={`${e.u}-${e.v}-${i}`}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.07 }}
                      className="flex items-center justify-between px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-xs font-mono"
                    >
                      <span className="text-slate-700 font-medium">
                        Route {e.u} → {e.v}
                      </span>
                      <span className="text-rose-600 font-bold">Cost {e.cost}</span>
                    </motion.li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>

          {/* Network Parameters */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Network Parameters
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Nodes (N)</label>
                <input
                  type="number"
                  min="2"
                  max="20"
                  value={nVal}
                  onChange={(e) => setNVal(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-mono focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">River (Src)</label>
                <input
                  type="number"
                  min="0"
                  value={sourceVal}
                  onChange={(e) => setSourceVal(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-mono focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Zone (Sink)</label>
                <input
                  type="number"
                  min="0"
                  value={sinkVal}
                  onChange={(e) => setSinkVal(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-mono focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-slate-500 mb-1">
                Flood Routes (&lt;from&gt; &lt;to&gt; &lt;cost&gt;)
              </label>
              <textarea
                value={edgesText}
                onChange={(e) => setEdgesText(e.target.value)}
                rows={5}
                spellCheck={false}
                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs font-mono focus:outline-none focus:border-sky-500 resize-y"
              />
            </div>

            {error && (
              <div className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {error}
              </div>
            )}

            <button
              onClick={handleApply}
              className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Apply Network Changes
            </button>
          </div>
        </aside>

        {/* Right Canvas */}
        <section className="relative overflow-hidden">
          <GraphCanvas data={data} simPhase={simPhase} />
        </section>
      </main>
    </div>
    </MotionConfig>
  );
}
