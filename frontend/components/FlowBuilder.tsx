"use client";

// Node-based chatbot builder (n8n-style flow canvas), built on a custom
// canvas: React Flow's programmatic viewport (setViewport / fitView / zoom
// buttons) does not move the canvas in this app (v13 + Next 14 + React 18),
// while pointer pan/zoom work, so the viewport is owned here in plain state.
// The flow is a visual editor for the same widget config the form edits:
// each node maps to a group of fields, and saving writes the same
// WidgetConfig the backend already accepts. No new API, no schema change.
// Node positions are kept in localStorage so a rearranged flow stays put.

import { useCallback, useEffect, useRef, useState } from "react";
import { Bot, Flag, HelpCircle, MessageCircle, Minus, Play, Plus, Rocket } from "lucide-react";
import type { WidgetForm } from "./WidgetEmbed";

export type FlowNodeId = "start" | "welcome" | "ai" | "questions" | "fallback" | "end";

type FlowNodeData = {
  label: string;
  subtitle: string;
  color: string;
  icon: "play" | "message" | "bot" | "help" | "flag" | "rocket";
  kind: FlowNodeId;
};

const POSITIONS_KEY = "ragora_flow_positions_v1";
const NODE_W = 240;
const NODE_H = 92;

const DEFAULT_POSITIONS: Record<FlowNodeId, { x: number; y: number }> = {
  start: { x: -NODE_W / 2, y: 0 },
  welcome: { x: -NODE_W / 2, y: 150 },
  ai: { x: -NODE_W / 2, y: 300 },
  questions: { x: -NODE_W / 2, y: 450 },
  fallback: { x: -NODE_W / 2, y: 600 },
  end: { x: -NODE_W / 2, y: 750 },
};

const NODE_META: Record<FlowNodeId, { label: string; color: string; icon: FlowNodeData["icon"] }> = {
  start: { label: "Start", color: "#137333", icon: "play" },
  welcome: { label: "Welcome message", color: "#0F766E", icon: "message" },
  ai: { label: "AI Answer", color: "#232823", icon: "bot" },
  questions: { label: "Suggested questions", color: "#A16207", icon: "help" },
  fallback: { label: "Fallback", color: "#D97706", icon: "flag" },
  end: { label: "End", color: "#6f6f6a", icon: "rocket" },
};

const FLOW_ORDER: FlowNodeId[] = ["start", "welcome", "ai", "questions", "fallback", "end"];

const ROLE_LABELS: Record<string, string> = {
  customer_support: "Customer Care",
  hr_policy_assistant: "HR Policy Assistant",
  sales_assistant: "Sales Assistant",
  internal_knowledge_base: "Internal Knowledge Base",
  technical_support: "Technical Support",
};

function truncate(text: string, max = 42) {
  const t = (text || "").trim().replace(/\s+/g, " ");
  return t.length > max ? `${t.slice(0, max - 1)}…` : t || "Not set yet";
}

function readPositions(): Record<string, { x: number; y: number }> {
  try {
    const raw = localStorage.getItem(POSITIONS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, { x: number; y: number }>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function subtitles(form: WidgetForm): Record<FlowNodeId, string> {
  const questions = (form.suggested_questions || []).filter((q) => q.trim()).length;
  return {
    start: "Visitor opens the widget",
    welcome: truncate(form.welcome_message),
    ai: `${ROLE_LABELS[form.bot_role] || "AI"} · ${form.tone || "professional"}`,
    questions: questions > 0 ? `${questions} question${questions === 1 ? "" : "s"} shown as chips` : "No questions set yet",
    fallback: truncate(form.fallback_message),
    end: "Chat continues or closes",
  };
}

const NODE_ICONS = {
  play: Play,
  message: MessageCircle,
  bot: Bot,
  help: HelpCircle,
  flag: Flag,
  rocket: Rocket,
} as const;

type View = { x: number; y: number; zoom: number };

export default function FlowBuilder({
  form,
  selection,
  onSelect,
}: {
  form: WidgetForm;
  selection: string | null;
  onSelect: (id: string | null) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [positions, setPositions] = useState<Record<FlowNodeId, { x: number; y: number }>>(() => {
    const saved = readPositions();
    const next = { ...DEFAULT_POSITIONS };
    for (const id of FLOW_ORDER) if (saved[id]) next[id] = saved[id];
    return next;
  });
  const [view, setView] = useState<View>({ x: 0, y: 20, zoom: 0.7 });
  const [fitted, setFitted] = useState(false);
  const dragRef = useRef<{ id: FlowNodeId; offsetX: number; offsetY: number; moved: boolean } | null>(null);
  const panRef = useRef<{ startX: number; startY: number; viewX: number; viewY: number } | null>(null);
  const positionsRef = useRef(positions);
  const viewRef = useRef(view);
  useEffect(() => {
    positionsRef.current = positions;
  }, [positions]);
  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  // Wheel zoom with a non-passive listener so the page does not scroll while
  // zooming the canvas (React's onWheel is passive at the root).
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheelNative = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const v = viewRef.current;
      const factor = Math.exp(-e.deltaY * 0.0012);
      const zoom = Math.max(0.3, Math.min(1.5, v.zoom * factor));
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      setView({ zoom, x: mx - ((mx - v.x) / v.zoom) * zoom, y: my - ((my - v.y) / v.zoom) * zoom });
    };
    el.addEventListener("wheel", onWheelNative, { passive: false });
    return () => el.removeEventListener("wheel", onWheelNative);
  }, []);

  const subs = subtitles(form);

  const fitView = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const xs = FLOW_ORDER.map((id) => positions[id].x);
    const ys = FLOW_ORDER.map((id) => positions[id].y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs) + NODE_W;
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys) + NODE_H;
    const zoom = Math.max(0.3, Math.min(1, Math.min(w / (maxX - minX + 80), h / (maxY - minY + 80))));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    setView({ x: w / 2 - cx * zoom, y: h / 2 - cy * zoom, zoom });
  }, [positions]);

  useEffect(() => {
    if (fitted) return;
    setFitted(true);
    fitView();
  }, [fitted, fitView]);

  const savePositions = useCallback((next: Record<FlowNodeId, { x: number; y: number }>) => {
    try {
      localStorage.setItem(POSITIONS_KEY, JSON.stringify(next));
    } catch {
      // Positions are a nicety; a storage failure must never break the builder.
    }
  }, []);

  const onNodePointerDown = (e: React.PointerEvent, id: FlowNodeId) => {
    e.stopPropagation();
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const flowX = (e.clientX - rect.left - view.x) / view.zoom;
    const flowY = (e.clientY - rect.top - view.y) / view.zoom;
    dragRef.current = { id, offsetX: flowX - positions[id].x, offsetY: flowY - positions[id].y, moved: false };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    if (dragRef.current) {
      const flowX = (e.clientX - rect.left - view.x) / view.zoom;
      const flowY = (e.clientY - rect.top - view.y) / view.zoom;
      const d = dragRef.current;
      if (Math.abs(flowX - d.offsetX - positions[d.id].x) > 2 || Math.abs(flowY - d.offsetY - positions[d.id].y) > 2) d.moved = true;
      setPositions((current) => ({ ...current, [d.id]: { x: flowX - d.offsetX, y: flowY - d.offsetY } }));
      return;
    }
    if (panRef.current) {
      const p = panRef.current;
      setView((v) => ({ ...v, x: p.viewX + (e.clientX - p.startX), y: p.viewY + (e.clientY - p.startY) }));
    }
  };

  const endDrag = (select: boolean) => {
    if (!dragRef.current) return;
    const d = dragRef.current;
    dragRef.current = null;
    if (!d.moved) {
      if (select) onSelect(d.id);
    } else {
      savePositions(positionsRef.current);
    }
  };

  const onPointerUp = () => {
    endDrag(true);
    panRef.current = null;
  };

  const onPointerLeave = () => {
    // Pointer left the canvas mid-drag: end the drag without selecting.
    endDrag(false);
    panRef.current = null;
  };

  const onCanvasPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button")) return;
    panRef.current = { startX: e.clientX, startY: e.clientY, viewX: view.x, viewY: view.y };
    onSelect(null);
  };

  const zoomBy = (factor: number) => {
    const el = containerRef.current;
    if (!el) return;
    const zoom = Math.max(0.3, Math.min(1.5, view.zoom * factor));
    const mx = el.clientWidth / 2;
    const my = el.clientHeight / 2;
    setView((v) => ({ zoom, x: mx - ((mx - v.x) / v.zoom) * zoom, y: my - ((my - v.y) / v.zoom) * zoom }));
  };

  const edgePath = (a: FlowNodeId, b: FlowNodeId) => {
    const x1 = positions[a].x + NODE_W / 2;
    const y1 = positions[a].y + NODE_H;
    const x2 = positions[b].x + NODE_W / 2;
    const y2 = positions[b].y;
    const dy = Math.max(40, Math.abs(y2 - y1) / 2);
    return `M ${x1} ${y1} C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}`;
  };

  return (
    <div
      ref={containerRef}
      className="relative h-[640px] w-full touch-none select-none overflow-hidden rounded-[20px] border border-[#e6e6e3] bg-[#f7f7f5]"
      style={{
        backgroundImage: "radial-gradient(#d8d8d2 1.2px, transparent 1.2px)",
        backgroundSize: "20px 20px",
        cursor: panRef.current ? "grabbing" : "grab",
      }}
      onPointerDown={onCanvasPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerLeave}
    >
      <style>{`.flow-edge{stroke-dasharray:6 6;animation:flow-dash 1s linear infinite}@keyframes flow-dash{to{stroke-dashoffset:-12}}`}</style>
      <div
        className="absolute left-0 top-0"
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`, transformOrigin: "0 0" }}
      >
        <svg className="pointer-events-none absolute overflow-visible" width={1} height={1}>
          {FLOW_ORDER.slice(0, -1).map((id, i) => (
            <path key={`${id}-${FLOW_ORDER[i + 1]}`} d={edgePath(id, FLOW_ORDER[i + 1])} fill="none" stroke="#232823" strokeWidth={2} className="flow-edge" />
          ))}
        </svg>
        {FLOW_ORDER.map((id) => {
          const meta = NODE_META[id];
          const Icon = NODE_ICONS[meta.icon];
          const active = selection === id;
          return (
            <div
              key={id}
              className="absolute w-[240px] cursor-pointer rounded-2xl border bg-white shadow-[0_2px_10px_rgba(17,17,16,0.08)] transition-shadow"
              style={{
                left: positions[id].x,
                top: positions[id].y,
                borderColor: active ? "#232823" : "#e6e6e3",
                borderLeftWidth: 4,
                borderLeftColor: meta.color,
                boxShadow: active ? "0 8px 28px rgba(17,17,16,0.16)" : undefined,
              }}
              onPointerDown={(e) => onNodePointerDown(e, id)}
            >
              <div className="flex items-center gap-2.5 px-3.5 pt-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white" style={{ background: meta.color }}>
                  <Icon size={15} />
                </span>
                <span className="text-[13px] font-bold text-[#111110]">{meta.label}</span>
              </div>
              <p className="truncate px-3.5 pb-3 pt-1.5 text-[11px] leading-4 text-[#6f6f6a]">{subs[id]}</p>
            </div>
          );
        })}
      </div>
      <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-[12px] border border-[#e6e6e3] bg-white p-1 shadow-[0_4px_16px_rgba(17,17,16,0.12)]">
        <button type="button" onClick={() => zoomBy(1.2)} aria-label="Zoom in" className="grid h-8 w-8 place-items-center rounded-lg text-[#3a3a37] hover:bg-[#f4f4f2]">
          <Plus size={15} />
        </button>
        <button type="button" onClick={() => zoomBy(1 / 1.2)} aria-label="Zoom out" className="grid h-8 w-8 place-items-center rounded-lg text-[#3a3a37] hover:bg-[#f4f4f2]">
          <Minus size={15} />
        </button>
        <button type="button" onClick={fitView} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#3a3a37] hover:bg-[#f4f4f2]">
          Fit view
        </button>
        <span className="px-1.5 text-xs font-semibold text-[#6f6f6a]">{Math.round(view.zoom * 100)}%</span>
      </div>
      <div className="pointer-events-none absolute bottom-3 right-3 rounded-[12px] border border-[#e6e6e3] bg-white/90 px-2.5 py-1.5 text-[11px] font-medium text-[#6f6f6a] shadow-[0_4px_16px_rgba(17,17,16,0.08)]">
        Drag to pan · Scroll to zoom · Click a node to edit it
      </div>
    </div>
  );
}
